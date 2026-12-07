-- =============================================================================
-- Marie Dépôt — schéma initial (cahier des charges §7 et §8)
-- Montants : bigint, en GNF entiers (RG14). Identifiants : UUID générés par le
-- client (hors ligne), ce qui rend la synchronisation idempotente (RG12).
-- Sécurité : RLS sur toutes les tables ; aucune suppression par l'utilisateur ;
-- paiements, articles et événements immuables (RG10, RG13).
-- =============================================================================

-- ----------------------------------------------------------------- Utilitaires

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Interdit toute modification ; la suppression n'est permise que lorsque le
-- propriétaire a été supprimé (suppression du compte par l'administration).
create function public.forbid_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from auth.users u where u.id = old.owner_id) then
    return old;
  end if;
  raise exception 'Les enregistrements de % sont immuables : utilisez une opération de correction.', tg_table_name
    using errcode = 'check_violation';
end $$;

-- -------------------------------------------------------------------- Profils

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  business_name text not null default '',
  business_logo text not null default '',
  business_address text not null default '',
  receipt_footer text not null default '',
  thank_you_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------- Dossiers

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  description text not null default '',
  color text not null default '#2563EB' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  icon text not null default 'folder',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index folders_owner_idx on public.folders (owner_id);

-- ------------------------------------------------------------------- Contacts

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  folder_id uuid not null,
  full_name text not null check (length(btrim(full_name)) > 0),
  phone text not null default '' check (phone ~ '^[+0-9 ]*$'),
  address text not null default '',
  photo_url text not null default '',
  contact_type text not null default 'client' check (contact_type in ('client', 'fournisseur', 'personnel', 'autre')),
  notes text not null default '',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  -- Le dossier doit appartenir au même propriétaire (RG03).
  foreign key (folder_id, owner_id) references public.folders (id, owner_id) on delete cascade
);
create index contacts_owner_idx on public.contacts (owner_id);
create index contacts_folder_idx on public.contacts (folder_id);
create index contacts_name_idx on public.contacts (owner_id, full_name);
create index contacts_phone_idx on public.contacts (owner_id, phone);

-- --------------------------------------------------------------------- Dettes

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  folder_id uuid not null,
  contact_id uuid not null,
  reference text not null check (length(btrim(reference)) > 0),
  description text not null default '',
  total_amount bigint not null check (total_amount >= 0),
  due_date date,
  notes text not null default '',
  cancelled_at timestamptz,
  cancel_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (owner_id, reference),
  check (cancelled_at is null or length(btrim(cancel_reason)) > 0),
  foreign key (folder_id, owner_id) references public.folders (id, owner_id) on delete cascade,
  foreign key (contact_id, owner_id) references public.contacts (id, owner_id) on delete cascade
);
create index debts_owner_idx on public.debts (owner_id);
create index debts_folder_idx on public.debts (folder_id);
create index debts_contact_idx on public.debts (contact_id);
create index debts_due_idx on public.debts (owner_id, due_date) where cancelled_at is null;

-- Seules les informations non financières changent ; l'annulation est définitive.
create function public.guard_debt_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.total_amount <> old.total_amount or new.owner_id <> old.owner_id
     or new.folder_id <> old.folder_id or new.contact_id <> old.contact_id
     or new.reference <> old.reference or new.created_at <> old.created_at then
    raise exception 'Le montant, la référence et les liens d''une dette ne sont pas modifiables.'
      using errcode = 'check_violation';
  end if;
  if old.cancelled_at is not null
     and (new.cancelled_at is distinct from old.cancelled_at or new.cancel_reason <> old.cancel_reason) then
    raise exception 'Une dette annulée ne peut pas être réactivée.' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger debts_guard before update on public.debts
  for each row execute function public.guard_debt_update();

-- -------------------------------------------------------------------- Articles

create table public.debt_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  debt_id uuid not null,
  description text not null check (length(btrim(description)) > 0),
  quantity bigint not null check (quantity > 0),
  unit_price bigint not null check (unit_price >= 0),
  line_total bigint not null check (line_total = quantity * unit_price),
  created_at timestamptz not null default now(),
  foreign key (debt_id, owner_id) references public.debts (id, owner_id) on delete cascade
);
create index debt_items_debt_idx on public.debt_items (debt_id);

create trigger debt_items_immutable before update or delete on public.debt_items
  for each row execute function public.forbid_change();

-- Vérifié en fin de transaction : total de la dette = somme des articles (§7.2).
create function public.check_debt_total() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_debt uuid;
  v_total bigint;
  v_sum bigint;
begin
  -- IF (et non CASE) : PL/pgSQL ne compile que la branche exécutée.
  if tg_table_name = 'debts' then
    v_debt := new.id;
  else
    v_debt := new.debt_id;
  end if;
  select d.total_amount into v_total from public.debts d where d.id = v_debt;
  if v_total is null then
    return null;
  end if;
  select coalesce(sum(i.line_total), 0) into v_sum from public.debt_items i where i.debt_id = v_debt;
  if v_sum <> v_total then
    raise exception 'Le total de la dette (%) ne correspond pas à la somme des articles (%).', v_total, v_sum
      using errcode = 'check_violation';
  end if;
  return null;
end $$;

create constraint trigger debts_total_matches_items after insert on public.debts
  deferrable initially deferred for each row execute function public.check_debt_total();
create constraint trigger debt_items_total_matches after insert on public.debt_items
  deferrable initially deferred for each row execute function public.check_debt_total();

-- ------------------------------------------------------------- Remboursements

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  debt_id uuid not null,
  kind text not null default 'remboursement' check (kind in ('acompte', 'remboursement')),
  amount bigint not null check (amount > 0),
  payment_method text not null default 'especes'
    check (payment_method in ('especes', 'orange_money', 'mobile_money', 'virement', 'autre')),
  reference text not null default '',
  comment text not null default '',
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (debt_id, owner_id) references public.debts (id, owner_id) on delete cascade
);
create index payments_debt_idx on public.payments (debt_id);
create index payments_owner_paid_idx on public.payments (owner_id, paid_at desc);

create trigger payments_immutable before update or delete on public.payments
  for each row execute function public.forbid_change();

-- ------------------------------------------------------ Événements financiers

create table public.debt_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  debt_id uuid not null,
  event_type text not null
    check (event_type in ('debt_created', 'payment_added', 'payment_reversed', 'debt_updated', 'debt_cancelled')),
  amount bigint not null default 0,
  description text not null default '',
  related_event_id uuid,
  created_at timestamptz not null default now(),
  foreign key (debt_id, owner_id) references public.debts (id, owner_id) on delete cascade,
  check (event_type <> 'payment_reversed' or (related_event_id is not null and length(btrim(description)) > 0))
);
create index debt_events_debt_idx on public.debt_events (debt_id, created_at);
-- Un paiement ne peut être annulé qu'une fois.
create unique index debt_events_single_reversal on public.debt_events (related_event_id)
  where event_type = 'payment_reversed';

create trigger debt_events_immutable before update or delete on public.debt_events
  for each row execute function public.forbid_change();

create function public.check_reversal() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.event_type = 'payment_reversed' and not exists (
    select 1 from public.payments p where p.id = new.related_event_id and p.debt_id = new.debt_id
  ) then
    raise exception 'Le paiement à annuler est introuvable pour cette dette.' using errcode = 'foreign_key_violation';
  end if;
  return new;
end $$;

create trigger debt_events_check_reversal before insert on public.debt_events
  for each row execute function public.check_reversal();

-- RG07 : un paiement ne dépasse jamais le solde ; aucune encaisse sur une dette annulée.
create function public.check_payment() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_debt public.debts;
  v_paid bigint;
begin
  -- Verrou de ligne : deux paiements simultanés ne peuvent pas dépasser le solde ensemble.
  select * into v_debt from public.debts d where d.id = new.debt_id for update;
  if v_debt.cancelled_at is not null then
    raise exception 'Impossible d''encaisser sur une dette annulée.' using errcode = 'check_violation';
  end if;
  select coalesce(sum(p.amount), 0) into v_paid
  from public.payments p
  where p.debt_id = new.debt_id
    and not exists (
      select 1 from public.debt_events e
      where e.event_type = 'payment_reversed' and e.related_event_id = p.id
    );
  if v_paid + new.amount > v_debt.total_amount then
    raise exception 'Le paiement (%) dépasse le solde restant (%).', new.amount, v_debt.total_amount - v_paid
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger payments_check before insert on public.payments
  for each row execute function public.check_payment();

-- ------------------------------------------------------------ Soldes calculés

create view public.debt_balances with (security_invoker = true) as
with paid as (
  select p.debt_id, sum(p.amount) as amount
  from public.payments p
  where not exists (
    select 1 from public.debt_events e
    where e.event_type = 'payment_reversed' and e.related_event_id = p.id
  )
  group by p.debt_id
)
select
  d.id as debt_id,
  d.owner_id,
  d.folder_id,
  d.contact_id,
  d.total_amount,
  coalesce(paid.amount, 0)::bigint as paid_amount,
  greatest(d.total_amount - coalesce(paid.amount, 0), 0)::bigint as remaining_amount,
  case
    when d.cancelled_at is not null then 'annulee'
    when coalesce(paid.amount, 0) >= d.total_amount then 'payee'
    when d.due_date is not null and d.due_date < current_date then 'en_retard'
    when coalesce(paid.amount, 0) > 0 then 'partielle'
    else 'non_payee'
  end as status
from public.debts d
left join paid on paid.debt_id = d.id;

-- ------------------------------------------------------------ Liens de partage

create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  resource_type text not null check (resource_type in ('debt', 'contact', 'folder')),
  resource_id uuid not null,
  -- Seule l'empreinte SHA-256 (hexadécimale) du jeton est stockée, jamais le jeton.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index share_links_owner_idx on public.share_links (owner_id);

-- ------------------------------------------------------------------- Appareils

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  device_name text not null default '',
  platform text not null check (platform in ('web', 'android', 'ios')),
  last_sync_at timestamptz,
  created_at timestamptz not null default now()
);
create index devices_owner_idx on public.devices (owner_id);

-- --------------------------------------- Journal des opérations synchronisées

-- Trace côté serveur des opérations reçues ; operation_id garantit qu'une
-- opération rejouée par un appareil n'est appliquée qu'une fois.
create table public.sync_queue (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  operation_type text not null check (operation_type in ('insert', 'update')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'synced' check (status in ('pending', 'synced', 'error')),
  retry_count integer not null default 0 check (retry_count >= 0),
  created_at timestamptz not null default now(),
  synced_at timestamptz,
  unique (owner_id, operation_id)
);

-- ------------------------------------------------------------- Horodatage auto

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger folders_updated_at before update on public.folders for each row execute function public.set_updated_at();
create trigger contacts_updated_at before update on public.contacts for each row execute function public.set_updated_at();
create trigger debts_updated_at before update on public.debts for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------- Droits

-- Aucun accès pour les visiteurs non connectés ; aucune suppression pour les utilisateurs.
revoke all on all tables in schema public from anon;
revoke delete, truncate on all tables in schema public from authenticated;
revoke update on public.debt_items, public.payments, public.debt_events, public.sync_queue from authenticated;
revoke execute on all functions in schema public from anon, authenticated;

-- ---------------------------------------------------- Row Level Security (RLS)

alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.contacts enable row level security;
alter table public.debts enable row level security;
alter table public.debt_items enable row level security;
alter table public.payments enable row level security;
alter table public.debt_events enable row level security;
alter table public.share_links enable row level security;
alter table public.devices enable row level security;
alter table public.sync_queue enable row level security;

create policy "profil : lecture" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profil : modification" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Tables modifiables (informations non financières) : lecture, création, modification.
create policy "dossiers : lecture" on public.folders for select to authenticated using (owner_id = (select auth.uid()));
create policy "dossiers : création" on public.folders for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "dossiers : modification" on public.folders for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "contacts : lecture" on public.contacts for select to authenticated using (owner_id = (select auth.uid()));
create policy "contacts : création" on public.contacts for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "contacts : modification" on public.contacts for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "dettes : lecture" on public.debts for select to authenticated using (owner_id = (select auth.uid()));
create policy "dettes : création" on public.debts for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "dettes : modification" on public.debts for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "liens : lecture" on public.share_links for select to authenticated using (owner_id = (select auth.uid()));
create policy "liens : création" on public.share_links for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "liens : révocation" on public.share_links for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "appareils : lecture" on public.devices for select to authenticated using (owner_id = (select auth.uid()));
create policy "appareils : création" on public.devices for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "appareils : modification" on public.devices for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Tables d'événements (immuables) : lecture et création uniquement.
create policy "articles : lecture" on public.debt_items for select to authenticated using (owner_id = (select auth.uid()));
create policy "articles : création" on public.debt_items for insert to authenticated with check (owner_id = (select auth.uid()));

create policy "paiements : lecture" on public.payments for select to authenticated using (owner_id = (select auth.uid()));
create policy "paiements : création" on public.payments for insert to authenticated with check (owner_id = (select auth.uid()));

create policy "événements : lecture" on public.debt_events for select to authenticated using (owner_id = (select auth.uid()));
create policy "événements : création" on public.debt_events for insert to authenticated with check (owner_id = (select auth.uid()));

create policy "synchro : lecture" on public.sync_queue for select to authenticated using (owner_id = (select auth.uid()));
create policy "synchro : création" on public.sync_queue for insert to authenticated with check (owner_id = (select auth.uid()));
