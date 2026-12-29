-- Catalogue de liqueurs : tables, règles de sécurité (RLS) et stockage des photos.
-- À exécuter une seule fois dans un projet Supabase vide.

create schema if not exists prive;

-- ─── Administrateurs ────────────────────────────────────────────────────
-- Un compte Supabase ne donne AUCUN droit : il faut figurer dans cette table.
create table public.administrateurs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now()
);

create function prive.est_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.administrateurs where user_id = (select auth.uid())) $$;

revoke all on function prive.est_admin() from public;
grant usage on schema prive to anon, authenticated;
grant execute on function prive.est_admin() to anon, authenticated;

-- ─── Catégories ─────────────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(btrim(nom)) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 300),
  ordre integer not null default 0,
  cree_le timestamptz not null default now()
);

-- ─── Produits ───────────────────────────────────────────────────────────
create table public.produits (
  id uuid primary key default gen_random_uuid(),
  categorie_id uuid not null references public.categories (id) on delete restrict,
  nom text not null check (char_length(btrim(nom)) between 2 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  accroche text not null default '' check (char_length(accroche) <= 160),
  description text not null default '' check (char_length(description) <= 3000),
  prix numeric(12, 2) check (prix >= 0),
  degre numeric(4, 1) check (degre >= 0 and degre <= 100),
  volume_cl numeric(6, 1) check (volume_cl > 0),
  origine text not null default '' check (char_length(origine) <= 100),
  ingredients text not null default '' check (char_length(ingredients) <= 500),
  aromes text not null default '' check (char_length(aromes) <= 500),
  -- Chemins dans le compartiment « produits » ; la première est la principale.
  photos text[] not null default '{}' check (cardinality(photos) <= 6),
  visible boolean not null default true,
  mis_en_avant boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index produits_categorie_idx on public.produits (categorie_id);
create index produits_visible_idx on public.produits (cree_le desc) where visible;

create function prive.horodater() returns trigger
language plpgsql set search_path = ''
as $$ begin new.modifie_le := now(); return new; end $$;

create trigger produits_horodatage before update on public.produits
for each row execute function prive.horodater();

-- ─── Paramètres du site (une seule ligne) ───────────────────────────────
create table public.parametres (
  id boolean primary key default true check (id),
  nom text not null default 'Le Cabinet des Liqueurs' check (char_length(btrim(nom)) between 2 and 60),
  slogan text not null default '' check (char_length(slogan) <= 200),
  devise text not null default 'GNF' check (devise ~ '^[A-Z]{3}$'),
  age_minimum integer not null default 18 check (age_minimum between 18 and 25),
  demonstration boolean not null default true,
  telephone text not null default '' check (char_length(telephone) <= 40),
  whatsapp text not null default '' check (char_length(whatsapp) <= 40),
  email text not null default '' check (char_length(email) <= 200),
  adresse text not null default '' check (char_length(adresse) <= 300),
  horaires text not null default '' check (char_length(horaires) <= 300),
  presentation text not null default '' check (char_length(presentation) <= 3000),
  vision text not null default '' check (char_length(vision) <= 3000),
  engagements text not null default '' check (char_length(engagements) <= 3000),
  raison_sociale text not null default '' check (char_length(raison_sociale) <= 300),
  immatriculation text not null default '' check (char_length(immatriculation) <= 300),
  responsable text not null default '' check (char_length(responsable) <= 200),
  hebergeur text not null default '' check (char_length(hebergeur) <= 500),
  licence text not null default '' check (char_length(licence) <= 300),
  modifie_le timestamptz not null default now()
);
insert into public.parametres default values;

create trigger parametres_horodatage before update on public.parametres
for each row execute function prive.horodater();

-- ─── Messages du formulaire de contact ──────────────────────────────────
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(btrim(nom)) between 2 and 100),
  email text not null default '' check (char_length(email) <= 200),
  telephone text not null default '' check (char_length(telephone) <= 40),
  message text not null check (char_length(btrim(message)) between 10 and 3000),
  lu boolean not null default false,
  cree_le timestamptz not null default now(),
  check (email <> '' or telephone <> '')
);
create index messages_date_idx on public.messages (cree_le desc);

-- Seule porte d'entrée publique : une fonction qui valide et limite le débit.
create function public.envoyer_message(p_nom text, p_email text, p_telephone text, p_message text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('envoyer_message'));
  if (select count(*) from public.messages where cree_le > now() - interval '1 hour') >= 60
     or (select count(*) from public.messages
         where cree_le > now() - interval '1 hour'
           and ((p_email <> '' and email = lower(btrim(p_email)))
             or (p_telephone <> '' and telephone = btrim(p_telephone)))) >= 5 then
    raise exception 'trop_de_messages' using errcode = 'P0001';
  end if;
  insert into public.messages (nom, email, telephone, message)
  values (btrim(p_nom), lower(btrim(coalesce(p_email, ''))), btrim(coalesce(p_telephone, '')), btrim(p_message));
end $$;
revoke all on function public.envoyer_message(text, text, text, text) from public;
grant execute on function public.envoyer_message(text, text, text, text) to anon, authenticated;

-- ─── Droits d'accès aux tables ──────────────────────────────────────────
revoke all on public.administrateurs, public.categories, public.produits, public.parametres, public.messages
  from anon, authenticated;
grant select on public.categories, public.produits, public.parametres to anon, authenticated;
grant insert, update, delete on public.categories, public.produits to authenticated;
grant update on public.parametres to authenticated;
grant select, update, delete on public.messages to authenticated;
grant select on public.administrateurs to authenticated;

-- ─── RLS ────────────────────────────────────────────────────────────────
alter table public.administrateurs enable row level security;
alter table public.categories enable row level security;
alter table public.produits enable row level security;
alter table public.parametres enable row level security;
alter table public.messages enable row level security;

create policy "lire son propre statut" on public.administrateurs
  for select to authenticated using (user_id = (select auth.uid()));

create policy "categories lisibles par tous" on public.categories for select to anon, authenticated using (true);
create policy "categories ajout admin" on public.categories for insert to authenticated with check ((select prive.est_admin()));
create policy "categories modif admin" on public.categories for update to authenticated
  using ((select prive.est_admin())) with check ((select prive.est_admin()));
create policy "categories suppression admin" on public.categories for delete to authenticated using ((select prive.est_admin()));

create policy "produits visibles lisibles par tous" on public.produits
  for select to anon, authenticated using (visible or (select prive.est_admin()));
create policy "produits ajout admin" on public.produits for insert to authenticated with check ((select prive.est_admin()));
create policy "produits modif admin" on public.produits for update to authenticated
  using ((select prive.est_admin())) with check ((select prive.est_admin()));
create policy "produits suppression admin" on public.produits for delete to authenticated using ((select prive.est_admin()));

create policy "parametres lisibles par tous" on public.parametres for select to anon, authenticated using (true);
create policy "parametres modif admin" on public.parametres for update to authenticated
  using ((select prive.est_admin())) with check ((select prive.est_admin()));

create policy "messages lecture admin" on public.messages for select to authenticated using ((select prive.est_admin()));
create policy "messages modif admin" on public.messages for update to authenticated
  using ((select prive.est_admin())) with check ((select prive.est_admin()));
create policy "messages suppression admin" on public.messages for delete to authenticated using ((select prive.est_admin()));

-- ─── Photos (Supabase Storage) ──────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produits', 'produits', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

-- Le compartiment est public : les photos s'affichent sans politique de lecture.
-- La lecture ci-dessous ne sert qu'à l'administration (lister, supprimer).
create policy "photos lecture admin" on storage.objects for select to authenticated
  using (bucket_id = 'produits' and (select prive.est_admin()));
create policy "photos ajout admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'produits' and (select prive.est_admin()));
create policy "photos suppression admin" on storage.objects for delete to authenticated
  using (bucket_id = 'produits' and (select prive.est_admin()));
