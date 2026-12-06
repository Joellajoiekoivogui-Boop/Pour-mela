# Marie Dépôt

Application de gestion des dettes, crédits et remboursements (montants en GNF).
Ce dossier contient les **phases 1 et 2** du cahier des charges : projet React + TypeScript + Vite + Tailwind CSS, interface complète et navigable, logique financière centralisée et testée, stockage local IndexedDB.

## Démarrer

```bash
cd marie-depot
npm install
npm run dev      # serveur de développement
npm test         # tests unitaires (Vitest)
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
| Authentification | ⏳ écrans prêts, Supabase Auth en phase 3 |
| Synchronisation | ⏳ file `sync_queue` alimentée, envoi au serveur en phase 5 |
| PDF et partage | ⏳ phase 6 (page Rapports = aperçu) |
| Android / iOS (Capacitor, SQLite) | ⏳ phase 7 |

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
  routes/           routes (pages chargées à la demande)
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
8. Propriétaire local fixe (`local-owner`) en attendant l'authentification.
