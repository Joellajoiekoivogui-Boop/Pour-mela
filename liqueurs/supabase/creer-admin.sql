-- Donne les droits d'administration à un compte existant.
-- 1. Supabase > Authentication > Users > Add user (e-mail + mot de passe solide).
-- 2. Remplacer l'adresse ci-dessous, puis exécuter dans SQL Editor.
insert into public.administrateurs (user_id)
select id from auth.users where email = 'adresse@exemple.com'
on conflict do nothing
returning user_id; -- Aucune ligne renvoyée : l'adresse est fausse, ou le compte est déjà administrateur.
