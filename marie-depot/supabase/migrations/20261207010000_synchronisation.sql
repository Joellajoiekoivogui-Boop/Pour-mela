-- =============================================================================
-- Marie Dépôt — synchronisation hors ligne (cahier des charges §13.4 et §13.5)
--
-- * server_updated_at : horodatage posé par le SERVEUR à chaque écriture. Les
--   appareils récupèrent les changements à partir de ce curseur (jamais à partir
--   de l'horloge de l'appareil, qui peut être fausse ou en retard).
-- * apply_operations(ops) : applique un lot d'opérations venant d'un appareil.
--   - idempotent : une opération déjà appliquée (operation_id) est ignorée ;
--   - chaque opération dans son propre bloc : une erreur n'annule pas les autres ;
--   - une dette et ses articles sont appliqués ensemble (total vérifié aussitôt) ;
--   - modifications (dossiers, contacts, dettes, profil) : la plus récente gagne
--     (updated_at), une modification plus ancienne est ignorée (« stale ») ;
--   - événements financiers : insertion seulement, jamais d'écrasement.
--   La fonction s'exécute avec les droits de l'appelant : la RLS s'applique.
-- =============================================================================

-- Conserver l'horodatage fourni par l'appareil lors d'une synchronisation ;
-- sinon (modification directe), le serveur le pose lui-même.
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_at is not distinct from old.updated_at then
    new.updated_at := now();
  end if;
  return new;
end $$;

create function public.set_server_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end $$;

do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'folders', 'contacts', 'debts', 'debt_items', 'payments', 'debt_events'] loop
    execute format('alter table public.%I add column server_updated_at timestamptz not null default clock_timestamp()', t);
    execute format('create index %I on public.%I (server_updated_at)', t || '_server_updated_idx', t);
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function public.set_server_updated_at()',
      t || '_server_updated_at', t);
  end loop;
end $$;

-- Insère ou met à jour une ligne à partir d'un objet JSON (colonnes présentes uniquement).
-- Renvoie 'applied' si une ligne a été écrite, 'unchanged' sinon (déjà présente,
-- ou modification plus ancienne que celle du serveur).
create function public.sync_upsert(p_table text, p_row jsonb) returns text
language plpgsql set search_path = '' as $$
declare
  v_cols text;
  v_upd_cols text;
  v_sets text;
  v_count integer;
begin
  select
    string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position),
    string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position)
      filter (where c.column_name not in ('id', 'owner_id', 'created_at')
              and not (p_table = 'debts' and c.column_name in ('total_amount', 'reference', 'folder_id', 'contact_id'))),
    string_agg(format('%1$I = excluded.%1$I', c.column_name), ', ' order by c.ordinal_position)
      filter (where c.column_name not in ('id', 'owner_id', 'created_at')
              and not (p_table = 'debts' and c.column_name in ('total_amount', 'reference', 'folder_id', 'contact_id')))
  into v_cols, v_upd_cols, v_sets
  from information_schema.columns c
  where c.table_schema = 'public' and c.table_name = p_table
    and c.column_name <> 'server_updated_at'
    and p_row ? c.column_name;

  if v_cols is null then
    raise exception 'Opération vide pour %', p_table using errcode = '22023';
  end if;

  if p_table = 'profiles' then
    -- Le profil est créé à l'inscription : mise à jour uniquement.
    if v_upd_cols is null then
      return 'unchanged';
    end if;
    execute format(
      'update public.profiles t set (%1$s) = (select %1$s from jsonb_populate_record(null::public.profiles, $1)) '
      'where t.id = ($1->>''id'')::uuid and t.updated_at <= coalesce(($1->>''updated_at'')::timestamptz, now())',
      v_upd_cols) using p_row;
  elsif p_table in ('debt_items', 'payments', 'debt_events') or v_sets is null then
    execute format(
      'insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1) on conflict (id) do nothing',
      p_table, v_cols) using p_row;
  else
    execute format(
      'insert into public.%1$I as t (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1) '
      'on conflict (id) do update set %3$s where t.updated_at <= excluded.updated_at',
      p_table, v_cols, v_sets) using p_row;
  end if;
  get diagnostics v_count = row_count;
  return case when v_count = 0 then 'unchanged' else 'applied' end;
end $$;

-- Applique un lot d'opérations. Entrée : tableau JSON d'objets
--   { operation_id, entity_type, entity_id, operation_type, payload }
-- (pour une création de dette, payload.items contient ses articles).
-- Sortie : tableau JSON { operation_id, status, code?, message? } avec
--   status = 'applied' | 'unchanged' | 'duplicate' | 'error'.
create function public.apply_operations(ops jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_op jsonb;
  v_item jsonb;
  v_table text;
  v_payload jsonb;
  v_status text;
  v_results jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;
  if jsonb_typeof(ops) <> 'array' or jsonb_array_length(ops) > 500 then
    raise exception 'Lot invalide (500 opérations au plus).' using errcode = '22023';
  end if;

  for v_op in select value from jsonb_array_elements(ops) loop
    begin
      if exists (
        select 1 from public.sync_queue q
        where q.owner_id = v_uid and q.operation_id = (v_op->>'operation_id')::uuid
      ) then
        v_results := v_results || jsonb_build_object('operation_id', v_op->>'operation_id', 'status', 'duplicate');
        continue;
      end if;

      v_table := v_op->>'entity_type';
      if v_table is null or v_table not in ('profiles', 'folders', 'contacts', 'debts', 'debt_items', 'payments', 'debt_events') then
        raise exception 'Type d''entité inconnu : %', v_table using errcode = '22023';
      end if;
      v_payload := v_op->'payload';
      if (v_payload->>(case when v_table = 'profiles' then 'id' else 'owner_id' end))::uuid is distinct from v_uid then
        raise exception 'Cette opération appartient à un autre compte.' using errcode = '42501';
      end if;

      v_status := public.sync_upsert(v_table, v_payload - 'items');
      if v_table = 'debts' then
        for v_item in select value from jsonb_array_elements(coalesce(v_payload->'items', '[]'::jsonb)) loop
          perform public.sync_upsert('debt_items', v_item);
        end loop;
        -- Vérifie tout de suite que le total correspond aux articles (sinon : erreur de cette opération seulement).
        set constraints all immediate;
        set constraints all deferred;
      end if;

      insert into public.sync_queue (operation_id, owner_id, entity_type, entity_id, operation_type, payload, status, synced_at)
      values (
        (v_op->>'operation_id')::uuid, v_uid, v_table, (v_op->>'entity_id')::uuid,
        coalesce(v_op->>'operation_type', 'insert'), v_payload - 'business_logo', 'synced', now()
      );
      v_results := v_results || jsonb_build_object('operation_id', v_op->>'operation_id', 'status', v_status);
    exception when others then
      v_results := v_results || jsonb_build_object(
        'operation_id', v_op->>'operation_id', 'status', 'error', 'code', sqlstate, 'message', sqlerrm);
    end;
  end loop;

  return v_results;
end $$;

-- Fonctions exécutées avec les droits de l'utilisateur : la RLS s'applique.
revoke execute on function public.sync_upsert(text, jsonb) from public, anon;
revoke execute on function public.apply_operations(jsonb) from public, anon;
grant execute on function public.sync_upsert(text, jsonb) to authenticated;
grant execute on function public.apply_operations(jsonb) to authenticated;
