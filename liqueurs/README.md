# Catalogue de liqueurs

Site de présentation d'un catalogue de liqueurs, administrable depuis `/admin`.
Next.js (App Router), TypeScript, Tailwind CSS, Supabase, Lucide.

Il ne permet ni commande ni paiement : c'est un catalogue, avec des prix indicatifs.

## Essayer tout de suite

```bash
npm install
npm run dev        # http://localhost:3000
```

Sans Supabase, le site affiche un **catalogue de démonstration** (produits et prix
fictifs, visuels en images de synthèse). L'administration et l'envoi du formulaire
de contact restent fermés, et le site le dit.

## Activer l'administration (Supabase)

1. Créer un projet sur supabase.com.
2. **SQL Editor** : exécuter `supabase/migrations/20261229000000_schema.sql`,
   puis, pour partir du contenu de démonstration, `supabase/seed.sql`.
3. **Authentication > Users > Add user** : créer le compte de l'administrateur,
   avec un mot de passe solide.
4. Exécuter `supabase/creer-admin.sql` après y avoir mis l'adresse de ce compte.
5. **Authentication > Sign In / Providers** : désactiver les inscriptions publiques.
   Un compte inscrit n'aurait de toute façon aucun droit, mais il n'a rien à faire là.
6. Copier `.env.example` en `.env.local` et y mettre l'URL et la clé publiable
   (**Project Settings > API Keys**). La clé secrète n'est jamais nécessaire.
7. Relancer, puis se connecter sur `/admin`.

Les noms des menus de Supabase peuvent évoluer.

## Mettre en ligne (Vercel)

Créer un projet Vercel sur ce dépôt avec **Root Directory = `liqueurs`**, et y ajouter
`NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` avant la construction.
Avec un nom de domaine, ajouter `NEXT_PUBLIC_SITE_URL`.

## Avant d'ouvrir au public

L'accueil de l'administration rappelle ce qui manque :

- téléphone, WhatsApp, adresse, mentions légales (Paramètres) ;
- vrais produits, vraies photos, vrais prix, puis décocher le bandeau de démonstration ;
- **faire vérifier la réglementation locale** : âge légal, licence, publicité pour
  l'alcool, avertissements obligatoires. L'âge minimum se règle dans Paramètres (18 au moins).

## Architecture

| Dossier | Rôle |
| --- | --- |
| `src/app/(site)/(majeurs)` | Accueil, catalogue, fiches, maison, contact : derrière la vérification d'âge |
| `src/app/(site)/…` | Mentions légales et confidentialité : ouvertes à tous |
| `src/app/admin` | Connexion, produits, catégories, messages, paramètres |
| `src/lib/donnees.ts` | Lecture du catalogue (Supabase, ou démonstration s'il n'est pas configuré) |
| `src/lib/validation.ts` | Validation des formulaires, côté serveur |
| `supabase/` | Schéma, règles de sécurité, données de départ |

- **Pages publiques statiques**, régénérées dès qu'une modification est enregistrée dans
  l'administration, et au plus tard toutes les 5 minutes si la base est modifiée autrement.
- **Sécurité à deux niveaux** : chaque page et action d'administration vérifie les droits,
  et la base refuse elle-même (RLS) toute écriture d'un compte absent de `administrateurs`.
- **Photos** réduites dans le navigateur (1600 px, WebP) puis stockées dans Supabase Storage.
- **Vérification d'âge** par date de naissance, comparée sur l'appareil et jamais transmise.
  Elle est déclarative : elle ne prouve pas l'identité. Le contenu masqué reste présent dans
  le code de la page, ce qui permet son référencement.
- **Messages** consultables dans l'administration, limités à 5 par heure et par expéditeur.
  Aucun e-mail d'alerte n'est envoyé.

## Vérifications

```bash
npm run lint && npm run typecheck && npm test
```

Test de bout en bout, contre un Supabase **local** (il crée et supprime des données) :

```bash
npm install --no-save playwright
npm run build && npx next start -p 3100
E2E_ADMIN=email:motdepasse E2E_AUTRE=email:motdepasse npm run test:e2e
```
