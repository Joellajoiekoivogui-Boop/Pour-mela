/**
 * Données de démonstration (mode démo uniquement : VITE_DEMO=1).
 * Noms et montants inventés, pour montrer l'application remplie.
 */
import { subDays } from 'date-fns'
import { db } from '../database/local/db'
import { addPayment, createContact, createDebt, createFolder, reversePayment, saveProfile } from '../services/repository'

const iso = (daysAgo: number) => subDays(new Date(), daysAgo).toISOString()
const day = (offset: number) => {
  const d = subDays(new Date(), -offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Remplit la base si elle est vide. Renvoie true si des données ont été ajoutées. */
export async function seedDemoData(): Promise<boolean> {
  if ((await db.folders.count()) > 0) return false

  await saveProfile({ full_name: 'Marie Camara', business_name: 'Dépôt Marie — Madina', business_address: 'Marché de Madina, Conakry\nTél. 620 00 00 00', thank_you_text: 'Merci pour votre confiance.' })

  const boutique = await createFolder({ name: 'Boutique Madina', description: 'Vente au détail', color: '#2563EB', icon: 'store' })
  const depot = await createFolder({ name: 'Dépôt Kaloum', description: 'Vente en gros', color: '#10B981', icon: 'package' })
  const fournisseurs = await createFolder({ name: 'Fournisseurs', description: 'Achats à crédit', color: '#F59E0B', icon: 'truck' })

  const c = async (folder_id: string, full_name: string, phone: string, contact_type: 'client' | 'fournisseur' = 'client') =>
    createContact({ folder_id, full_name, phone, address: '', contact_type, notes: '' })

  const mamadou = await c(boutique.id, 'Mamadou Diallo', '620 11 22 33')
  const fatoumata = await c(boutique.id, 'Fatoumata Bah', '621 45 67 89')
  const ibrahima = await c(depot.id, 'Ibrahima Sylla', '622 98 76 54')
  const aissatou = await c(depot.id, 'Aïssatou Barry', '623 10 20 30')
  const sow = await c(fournisseurs.id, 'Établissements Sow', '624 55 44 33', 'fournisseur')

  type Item = { description: string; quantity: number; unit_price: number }
  async function debt(folder: string, contact: string, daysAgo: number, items: Item[], opts: { down?: number; due?: number | null; payments?: [number, number][]; description?: string } = {}) {
    const d = await createDebt({
      folder_id: folder, contact_id: contact, description: opts.description ?? '', notes: '',
      due_date: opts.due === undefined || opts.due === null ? null : day(opts.due),
      items, down_payment: opts.down ?? 0,
    })
    // Démo : antidate la dette et ses premiers événements pour remplir les graphiques.
    await db.debts.update(d.id, { created_at: iso(daysAgo), updated_at: iso(daysAgo) })
    await db.debt_events.where({ debt_id: d.id }).modify({ created_at: iso(daysAgo) })
    await db.payments.where({ debt_id: d.id }).modify({ paid_at: iso(daysAgo), created_at: iso(daysAgo) })
    for (const [amount, ago] of opts.payments ?? []) {
      await addPayment({ debt_id: d.id, amount, payment_method: ago % 2 ? 'orange_money' : 'especes', reference: '', comment: '', paid_at: iso(ago) })
    }
    return d
  }

  await debt(boutique.id, mamadou.id, 150, [{ description: 'Sac de riz 50 kg', quantity: 4, unit_price: 350_000 }, { description: 'Huile 20 L', quantity: 2, unit_price: 300_000 }], { down: 500_000, due: -60, payments: [[400_000, 120], [300_000, 90]] })
  await debt(boutique.id, mamadou.id, 20, [{ description: 'Sucre 50 kg', quantity: 2, unit_price: 425_000 }], { due: 10, payments: [[200_000, 5]] })
  await debt(boutique.id, fatoumata.id, 75, [{ description: 'Tissu wax (pièce)', quantity: 6, unit_price: 150_000 }], { due: -15, payments: [[300_000, 40]] })
  await debt(boutique.id, fatoumata.id, 3, [{ description: 'Savon (carton)', quantity: 3, unit_price: 120_000 }], { due: 4 })
  await debt(depot.id, ibrahima.id, 110, [{ description: 'Ciment (sac)', quantity: 40, unit_price: 85_000 }, { description: 'Fer à béton 12 mm', quantity: 20, unit_price: 65_000 }], { down: 1_000_000, due: -30, payments: [[1_500_000, 80], [2_000_000, 50]] })
  const tole = await debt(depot.id, aissatou.id, 45, [{ description: 'Tôle ondulée', quantity: 30, unit_price: 95_000 }], { down: 850_000, due: 6, payments: [[600_000, 25]] })
  await debt(depot.id, aissatou.id, 12, [{ description: 'Peinture 20 L', quantity: 5, unit_price: 210_000 }], { due: 20 })
  await debt(fournisseurs.id, sow.id, 60, [{ description: 'Livraison de riz (tonne)', quantity: 2, unit_price: 6_500_000 }], { down: 3_000_000, due: -5, payments: [[4_000_000, 30]] })

  // Une correction traçable, pour montrer l'historique.
  const p = await addPayment({ debt_id: tole.id, amount: 100_000, payment_method: 'especes', reference: '', comment: 'Saisie en double', paid_at: iso(2) })
  await reversePayment(p.id, 'Saisie en double')

  // Démo hors ligne : rien à envoyer à un serveur.
  await db.sync_queue.clear()
  return true
}
