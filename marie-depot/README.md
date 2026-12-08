# Marie Dépôt

Application de gestion des dettes, crédits et remboursements (montants en GNF).
État : **phases 1, 2 et 3** du cahier des charges — interface complète, calculs testés, stockage local IndexedDB, schéma Supabase (PostgreSQL + RLS) et authentification.

## Démarrer

```bash
cd marie-depot
npm install
npm run dev      # serveur de développement
npm test         # tests : calculs, services locaux, schéma SQL + RLS (PGlite)
npm run build    # vérification TypeScript + build de production dans dist/
```

## Ce qui fonctionne

| Module | État |
|---|---|
| Dossiers : créer, modifier, archiver, réactiver, statistiques | ✅ |
| Contacts : créer, modifier, archiver, rechercher, filtrer, fiche détaillée | ✅ |
| Dettes : articles multiples, acompte, échéance, référence unique, statut automatique, annulation avec motif | ✅ |
| Remboursements : paiements partiels, modes de paiement, correction traçable | ✅ |
| Tableau de bord : 8 indicateurs, 3 graphiques, alertes, activité récente | ✅ |
| Recherche globale (nom, numéro, référence, montant, date) et filtres | ✅ |
| Statistiques, Paramètres (profil, entreprise, logo, export JSON) | ✅ |
| Fonctionnement hors ligne (Web) | ✅ données dans IndexedDB |
| Authentification : inscription, connexion, mot de passe oublié, changement de mot de passe, déconnexion | ✅ si Supabase est configuré |
| Schéma PostgreSQL, contraintes, RLS (`supabase/migrations`) | ✅ testé localement, **pas encore appliqué** sur un projet |
| Appareils du compte, profil synchronisé | ✅ |
| Synchronisation | ⏳ file `sync_queue` alimentée, envoi au serveur en phase 5 |
| PDF et partage | ⏳ phase 6 (page Rapports = aperçu) |
| Android / iOS (Capacitor, SQLite) | ⏳ phase 7 |

## Supabase (phase 3)

### Mode local ou connecté

- **Sans configuration** : l'application fonctionne entièrement sur l'appareil (« mode local »), comme en phase 2.
- **Avec configuration** : la connexion est obligatoire. Chaque compte a sa propre base sur l'appareil (`marie-depot-<id>`) : deux personnes qui se connectent sur le même téléphone ne voient jamais les données l'une de l'autre.

> Les données saisies en mode local ne sont pas transférées automatiquement vers un compte. L'import sera proposé avec la synchronisation (phase 5).

### Mise en place

1. Créez (ou réactivez) un projet sur supabase.com.
2. Appliquez la migration `supabase/migrations/20261207000000_schema_initial.sql` : SQL Editor du tableau de bord, ou `supabase db push` avec la CLI Supabase.
3. Copiez `.env.example` en `.env.local` et renseignez l'URL du projet et la **clé publique** (*publishable key*, ou ancienne *anon key*).
   Ne mettez **jamais** la clé secrète / *service_role* dans le frontend.
4. Dans Authentication > URL Configuration, ajoutez l'adresse de l'application (ex. `http://localhost:5173`) aux URL de redirection, pour le lien « mot de passe oublié ».
5. `npm run dev`.

### Ce que garantit le schéma (vérifié par `supabase/tests/schema.test.ts`)

- **RLS sur toutes les tables** : un utilisateur ne lit et n'écrit que ses lignes ; un visiteur non connecté n'a aucun accès.
- **Cohérence des propriétaires** : clés étrangères composites (`id`, `owner_id`), on ne peut pas rattacher un contact ou une dette au dossier d'un autre compte.
- **Aucune suppression** par l'utilisateur (droit DELETE retiré) ; l'archivage remplace la suppression.
- **Paiements, articles et événements immuables** : ni UPDATE ni DELETE, même par un administrateur, sauf lors de la suppression complète du compte.
- **Montants** : entiers `bigint`, `line_total = quantity × unit_price`, total de la dette = somme des articles (vérifié en fin de transaction).
- **RG07 côté serveur** : un paiement ne dépasse jamais le solde (avec verrou de ligne contre deux paiements simultanés) ; aucun paiement sur une dette annulée.
- **Dette** : montant, référence et liens figés ; annulation avec motif obligatoire et définitive ; référence unique par compte.
- **Annulation d'un paiement** : événement `payment_reversed` lié au paiement, une seule fois par paiement.
- **Vue `debt_balances`** (security_invoker) : total payé, solde et statut calculés par le serveur avec les mêmes règles que `src/utils/finance.ts`.
- **Idempotence** : les identifiants sont des UUID générés par l'appareil ; renvoyer une opération (`on conflict (id) do nothing`) ne crée pas de doublon.
- **Liens de partage** : seule l'empreinte SHA-256 du jeton est stockée.

Les tests tournent sur PostgreSQL embarqué (PGlite) avec une imitation du schéma `auth` de Supabase (`supabase/tests/auth-stub.sql`). Ils ne remplacent pas un essai sur un vrai projet : à faire après l'étape 2 ci-dessus.

### Écarts avec le §7 du cahier des charges

Colonnes ajoutées : `payments.kind`, `debts.cancelled_at` / `cancel_reason`, `contacts.is_archived`, `debt_items.owner_id` (nécessaire à la RLS) et, dans `profiles`, `business_address`, `receipt_footer`, `thank_you_text` (personnalisation des documents, §11.4).

## Déploiement (Vercel)

1. Sur Vercel : *Add New → Project*, importer le dépôt, **Root Directory = `marie-depot`** (le reste est lu dans `vercel.json`).
2. Variables d'environnement (facultatives) : `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Sans elles, l'application fonctionne en mode local (données dans le navigateur, sans compte). Ne jamais y mettre la clé `service_role` / secrète.
3. Démo avec données d'exemple : ajouter `VITE_DEMO=1` (bandeau « Démonstration », jeu de données créé au premier lancement s'il n'existe aucun dossier).

## Architecture

```
src/
  types/            types métier (noms de champs = tables PostgreSQL du §7)
  utils/finance.ts  SEULE source des calculs : total, payé, solde, %, statut, RG07
  utils/stats.ts    agrégats du tableau de bord
  database/local/   base IndexedDB (Dexie)
  services/         accès aux données : validation (zod) + écriture + file de synchro
  hooks/            requêtes réactives (l'interface suit la base en temps réel)
  components/       ui/, layout/, dashboard/, folders/, contacts/, debts/, payments/
  pages/            une page par écran du §9.3
  routes/           routes (pages chargées à la demande, protégées par RequireAuth)
supabase/
  migrations/       schéma PostgreSQL, contraintes, déclencheurs, RLS
  tests/            tests du schéma (PGlite)
```

Les composants n'accèdent jamais directement à la base : ils passent par `src/services`. C'est ce qui permettra de brancher SQLite (mobile) et Supabase sans toucher à l'interface.

## Choix d'implémentation à valider

Ces points ne sont pas tranchés par le cahier des charges ; je les ai choisis et ils peuvent être changés :

1. **Acompte** : enregistré comme un paiement de type `acompte` (événement immuable), et non comme un champ de la dette. Le tableau `payments` reçoit donc une colonne `kind` absente du §7.
2. **Correction d'un paiement** : le paiement n'est jamais modifié ni supprimé ; un événement `payment_reversed` dans `debt_events` (avec motif et `related_event_id`) le neutralise. Il reste visible, barré.
3. **Annulation d'une dette** : colonnes `cancelled_at` et `cancel_reason` ajoutées à `debts` (absentes du §7). Une dette annulée est exclue des montants du tableau de bord.
4. **Montants et articles non modifiables** après création : seules la description, l'échéance et le commentaire le sont. Pour corriger un montant : annuler la dette avec un motif et en créer une nouvelle.
5. **Statut « En retard »** : à partir du lendemain de l'échéance, si un solde reste dû. Priorité : annulée > payée > en retard > partielle > non payée.
6. **Référence** : format `MD-AAAAMMJJ-XXXX` (4 caractères aléatoires), unicité vérifiée en local. L'unicité entre appareils devra être garantie côté serveur (contrainte unique) en phase 3/5.
7. **Contacts archivés** au lieu de supprimés (colonne `is_archived` ajoutée).
8. En mode local, propriétaire fixe `local-owner` ; une fois connecté, l'identifiant Supabase de l'utilisateur.
