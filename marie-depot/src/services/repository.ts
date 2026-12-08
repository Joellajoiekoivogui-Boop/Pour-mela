/**
 * Services d'accès aux données (couche commune entre l'interface et la base locale).
 * Chaque écriture est faite dans une transaction qui ajoute aussi une opération
 * dans sync_queue : c'est cette file que la synchronisation (phase 5) transmettra
 * à Supabase, de façon idempotente grâce à operation_id.
 *
 * Règle : aucune opération financière n'est supprimée. Paiements = événements immuables ;
 * les corrections passent par debt_events (payment_reversed, debt_cancelled).
 */
import { z } from 'zod'
import { currentOwnerId, db, LOCAL_OWNER_ID, nextSeq } from '../database/local/db'
import { notifyLocalChange } from './syncSignal'
import type {
  Contact,
  ContactType,
  Debt,
  DebtEvent,
  DebtEventType,
  DebtItem,
  Folder,
  Payment,
  PaymentMethod,
  Profile,
  SyncOperation,
} from '../types'
import { CONTACT_TYPES, PAYMENT_METHODS } from '../types'
import { computeLineTotal, formatGNF, summarizeDebt, validatePaymentAmount, type DebtSummary } from '../utils/finance'

export { LOCAL_OWNER_ID }

const now = () => new Date().toISOString()
const uuid = () => crypto.randomUUID()

const amount = z.number().int('Montant entier requis').nonnegative('Montant positif requis')
const requiredText = (label: string) => z.string().trim().min(1, `${label} est obligatoire.`)

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data)
  if (!r.success) throw new Error(r.error.issues.map((i) => i.message).join(' '))
  return r.data
}

function queueOp(entity_type: string, entity_id: string, operation_type: SyncOperation['operation_type'], payload: unknown) {
  notifyLocalChange()
  return db.sync_queue.add({
    id: uuid(),
    operation_id: uuid(),
    seq: nextSeq(),
    owner_id: currentOwnerId(),
    entity_type,
    entity_id,
    operation_type,
    payload,
    status: 'pending',
    retry_count: 0,
    created_at: now(),
    synced_at: null,
  })
}

function makeEvent(debt_id: string, event_type: DebtEventType, amountValue: number, description: string, related: string | null = null): DebtEvent {
  return {
    id: uuid(),
    owner_id: currentOwnerId(),
    debt_id,
    event_type,
    amount: amountValue,
    description,
    related_event_id: related,
    created_at: now(),
  }
}

async function addEvent(ev: DebtEvent) {
  await db.debt_events.add(ev)
  await queueOp('debt_events', ev.id, 'insert', ev)
}

/* ------------------------------------------------------------------ Profil */

const defaultProfile = (): Profile => ({
  id: currentOwnerId(),
  full_name: '',
  email: '',
  phone: '',
  business_name: '',
  business_logo: '',
  business_address: '',
  receipt_footer: '',
  thank_you_text: 'Merci pour votre confiance.',
  created_at: '1970-01-01T00:00:00.000Z',
  updated_at: '1970-01-01T00:00:00.000Z',
})
const NEVER_SAVED = '1970-01-01T00:00:00.000Z'

export async function getProfile(): Promise<Profile> {
  return (await db.profile.get(currentOwnerId())) ?? defaultProfile()
}

export async function saveProfile(patch: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>): Promise<Profile> {
  if (patch.email) parse(z.email('Adresse e-mail invalide.'), patch.email)
  return db.transaction('rw', db.profile, db.sync_queue, async () => {
    const current = await getProfile()
    const t = now()
    const next: Profile = {
      ...current,
      ...patch,
      created_at: current.created_at === NEVER_SAVED ? t : current.created_at,
      updated_at: t,
    }
    await db.profile.put(next)
    await queueOp('profiles', next.id, 'update', next)
    return next
  })
}

/* ---------------------------------------------------------------- Dossiers */

const folderInput = z.object({
  name: requiredText('Le nom du dossier'),
  description: z.string().trim(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Couleur invalide.'),
  icon: z.string().min(1),
})
export type FolderInput = z.infer<typeof folderInput>

export async function createFolder(input: FolderInput): Promise<Folder> {
  const data = parse(folderInput, input)
  const t = now()
  const folder: Folder = { id: uuid(), owner_id: currentOwnerId(), ...data, is_archived: false, created_at: t, updated_at: t }
  await db.transaction('rw', db.folders, db.sync_queue, async () => {
    await db.folders.add(folder)
    await queueOp('folders', folder.id, 'insert', folder)
  })
  return folder
}

export async function updateFolder(id: string, patch: Partial<FolderInput>): Promise<void> {
  const data = parse(folderInput.partial(), patch)
  await db.transaction('rw', db.folders, db.sync_queue, async () => {
    const f = await db.folders.get(id)
    if (!f) throw new Error('Dossier introuvable.')
    const next = { ...f, ...data, updated_at: now() }
    await db.folders.put(next)
    await queueOp('folders', id, 'update', next)
  })
}

/** Archive ou réactive. Ne touche jamais aux contacts ni aux dettes (RG13). */
export async function archiveFolder(id: string, archived: boolean): Promise<void> {
  await db.transaction('rw', db.folders, db.sync_queue, async () => {
    const f = await db.folders.get(id)
    if (!f) throw new Error('Dossier introuvable.')
    const next = { ...f, is_archived: archived, updated_at: now() }
    await db.folders.put(next)
    await queueOp('folders', id, 'update', next)
  })
}

/* ---------------------------------------------------------------- Contacts */

const contactInput = z.object({
  folder_id: requiredText('Le dossier'),
  full_name: requiredText('Le nom'),
  phone: z.string().trim().regex(/^[+\d\s]*$/, 'Numéro de téléphone invalide.'),
  address: z.string().trim(),
  contact_type: z.enum(CONTACT_TYPES),
  notes: z.string().trim(),
})
export type ContactInput = z.infer<typeof contactInput> & { contact_type: ContactType }

export async function createContact(input: ContactInput): Promise<Contact> {
  const data = parse(contactInput, input)
  const t = now()
  const contact: Contact = {
    id: uuid(),
    owner_id: currentOwnerId(),
    ...data,
    photo_url: '',
    is_archived: false,
    created_at: t,
    updated_at: t,
  }
  await db.transaction('rw', db.contacts, db.folders, db.sync_queue, async () => {
    if (!(await db.folders.get(data.folder_id))) throw new Error('Dossier introuvable.')
    await db.contacts.add(contact)
    await queueOp('contacts', contact.id, 'insert', contact)
  })
  return contact
}

export async function updateContact(id: string, patch: Partial<ContactInput> & { is_archived?: boolean }): Promise<void> {
  const { is_archived, ...rest } = patch
  const data = parse(contactInput.partial(), rest)
  await db.transaction('rw', db.contacts, db.sync_queue, async () => {
    const c = await db.contacts.get(id)
    if (!c) throw new Error('Contact introuvable.')
    const next: Contact = { ...c, ...data, ...(is_archived === undefined ? {} : { is_archived }), updated_at: now() }
    await db.contacts.put(next)
    await queueOp('contacts', id, 'update', next)
  })
}

/* ------------------------------------------------------------------ Dettes */

const debtInput = z.object({
  folder_id: requiredText('Le dossier'),
  contact_id: requiredText('Le contact'),
  description: z.string().trim(),
  due_date: z.iso.date('Date d’échéance invalide.').nullable(),
  notes: z.string().trim(),
  items: z
    .array(
      z.object({
        description: requiredText('Le nom de l’article'),
        quantity: z.number().int('Quantité entière requise').positive('Quantité supérieure à 0 requise'),
        unit_price: amount,
      }),
    )
    .min(1, 'Ajoutez au moins un article.'),
  down_payment: amount,
  down_payment_method: z.enum(PAYMENT_METHODS).optional(),
})
export type DebtInput = z.input<typeof debtInput>

function generateReference(date = new Date()): string {
  const d = date.toISOString().slice(0, 10).replace(/-/g, '')
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => alphabet[b % alphabet.length]).join('')
  return `MD-${d}-${rand}`
}

export async function createDebt(input: DebtInput): Promise<Debt> {
  const data = parse(debtInput, input)
  const t = now()
  const debtId = uuid()
  const items: DebtItem[] = data.items.map((i) => ({
    id: uuid(),
    debt_id: debtId,
    description: i.description,
    quantity: i.quantity,
    unit_price: i.unit_price,
    line_total: computeLineTotal(i.quantity, i.unit_price),
    created_at: t,
  }))
  const total = items.reduce((s, i) => s + i.line_total, 0)
  if (data.down_payment > total) {
    throw new Error(`L’acompte dépasse le montant total (${formatGNF(total)}).`)
  }

  return db.transaction('rw', [db.debts, db.debt_items, db.payments, db.debt_events, db.contacts, db.sync_queue], async () => {
    const contact = await db.contacts.get(data.contact_id)
    if (!contact) throw new Error('Contact introuvable.')
    if (contact.folder_id !== data.folder_id) throw new Error('Le contact n’appartient pas à ce dossier.')

    let reference = generateReference()
    while (await db.debts.where('reference').equals(reference).count()) reference = generateReference()

    const debt: Debt = {
      id: debtId,
      owner_id: currentOwnerId(),
      folder_id: data.folder_id,
      contact_id: data.contact_id,
      reference,
      description: data.description,
      total_amount: total,
      due_date: data.due_date,
      notes: data.notes,
      cancelled_at: null,
      cancel_reason: '',
      created_at: t,
      updated_at: t,
    }
    await db.debts.add(debt)
    await queueOp('debts', debt.id, 'insert', debt)
    for (const item of items) {
      await db.debt_items.add(item)
      await queueOp('debt_items', item.id, 'insert', item)
    }
    await addEvent(makeEvent(debt.id, 'debt_created', total, `Dette ${reference} créée`))

    if (data.down_payment > 0) {
      const p: Payment = {
        id: uuid(),
        owner_id: currentOwnerId(),
        debt_id: debt.id,
        kind: 'acompte',
        amount: data.down_payment,
        payment_method: data.down_payment_method ?? 'especes',
        reference: '',
        comment: 'Acompte initial',
        paid_at: t,
        created_at: t,
      }
      await db.payments.add(p)
      await queueOp('payments', p.id, 'insert', p)
      await addEvent(makeEvent(debt.id, 'payment_added', p.amount, 'Acompte initial', p.id))
    }
    return debt
  })
}

/** Seules les informations non financières sont modifiables (§7.6). */
export async function updateDebtInfo(id: string, patch: { description?: string; due_date?: string | null; notes?: string }): Promise<void> {
  const data = parse(debtInput.pick({ description: true, due_date: true, notes: true }).partial(), patch)
  await db.transaction('rw', db.debts, db.debt_events, db.sync_queue, async () => {
    const d = await db.debts.get(id)
    if (!d) throw new Error('Dette introuvable.')
    const next = { ...d, ...data, updated_at: now() }
    await db.debts.put(next)
    await queueOp('debts', id, 'update', next)
    await addEvent(makeEvent(id, 'debt_updated', 0, 'Informations de la dette modifiées'))
  })
}

export async function cancelDebt(id: string, reason: string): Promise<void> {
  const why = parse(requiredText('Le motif d’annulation'), reason)
  await db.transaction('rw', db.debts, db.debt_events, db.sync_queue, async () => {
    const d = await db.debts.get(id)
    if (!d) throw new Error('Dette introuvable.')
    if (d.cancelled_at) throw new Error('Cette dette est déjà annulée.')
    const t = now()
    const next = { ...d, cancelled_at: t, cancel_reason: why, updated_at: t }
    await db.debts.put(next)
    await queueOp('debts', id, 'update', next)
    await addEvent(makeEvent(id, 'debt_cancelled', 0, `Dette annulée : ${why}`))
  })
}

/* ---------------------------------------------------------- Remboursements */

const paymentInput = z.object({
  debt_id: requiredText('La dette'),
  amount,
  payment_method: z.enum(PAYMENT_METHODS),
  reference: z.string().trim(),
  comment: z.string().trim(),
  paid_at: z.iso.datetime().optional(),
})
export type PaymentInput = z.input<typeof paymentInput> & { payment_method: PaymentMethod }

export async function addPayment(input: PaymentInput): Promise<Payment> {
  const data = parse(paymentInput, input)
  return db.transaction('rw', [db.debts, db.payments, db.debt_events, db.sync_queue], async () => {
    const debt = await db.debts.get(data.debt_id)
    if (!debt) throw new Error('Dette introuvable.')
    if (debt.cancelled_at) throw new Error('Impossible d’encaisser sur une dette annulée.')
    const payments = await db.payments.where({ debt_id: debt.id }).toArray()
    const events = await db.debt_events.where({ debt_id: debt.id }).toArray()
    const { remaining } = summarizeDebt(debt, payments, events)
    const error = validatePaymentAmount(data.amount, remaining)
    if (error) throw new Error(error)

    const t = now()
    const p: Payment = {
      id: uuid(),
      owner_id: currentOwnerId(),
      debt_id: debt.id,
      kind: 'remboursement',
      amount: data.amount,
      payment_method: data.payment_method,
      reference: data.reference,
      comment: data.comment,
      paid_at: data.paid_at ?? t,
      created_at: t,
    }
    await db.payments.add(p)
    await queueOp('payments', p.id, 'insert', p)
    await addEvent(makeEvent(debt.id, 'payment_added', p.amount, 'Remboursement enregistré', p.id))
    return p
  })
}

/** Annulation traçable : le paiement reste, un événement le neutralise (§8.4). */
export async function reversePayment(paymentId: string, reason: string): Promise<void> {
  const why = parse(requiredText('Le motif de correction'), reason)
  await db.transaction('rw', db.payments, db.debt_events, db.sync_queue, async () => {
    const p = await db.payments.get(paymentId)
    if (!p) throw new Error('Paiement introuvable.')
    const already = await db.debt_events
      .where({ debt_id: p.debt_id })
      .filter((e) => e.event_type === 'payment_reversed' && e.related_event_id === p.id)
      .count()
    if (already) throw new Error('Ce paiement est déjà annulé.')
    await addEvent(makeEvent(p.debt_id, 'payment_reversed', -p.amount, `Paiement annulé : ${why}`, p.id))
  })
}

/* ---------------------------------------------------------------- Lecture */

export interface DebtDetails {
  debt: Debt
  items: DebtItem[]
  payments: Payment[]
  events: DebtEvent[]
  summary: DebtSummary
}

export async function getDebtDetails(id: string): Promise<DebtDetails | undefined> {
  const debt = await db.debts.get(id)
  if (!debt) return undefined
  const [items, payments, events] = await Promise.all([
    db.debt_items.where({ debt_id: id }).toArray(),
    db.payments.where({ debt_id: id }).sortBy('paid_at'),
    db.debt_events.where({ debt_id: id }).sortBy('created_at'),
  ])
  return { debt, items, payments, events, summary: summarizeDebt(debt, payments, events) }
}

export interface DebtRow {
  debt: Debt
  summary: DebtSummary
  contact?: Contact
  folder?: Folder
}

/** Charge toutes les dettes avec leur résumé, en une passe (adapté au volume d'un commerce). */
export async function listDebtRows(): Promise<DebtRow[]> {
  const [debts, payments, events, contacts, folders] = await Promise.all([
    db.debts.orderBy('created_at').reverse().toArray(),
    db.payments.toArray(),
    db.debt_events.where('event_type').equals('payment_reversed').toArray(),
    db.contacts.toArray(),
    db.folders.toArray(),
  ])
  const byDebt = <T extends { debt_id: string }>(list: T[]) => {
    const m = new Map<string, T[]>()
    for (const x of list) m.set(x.debt_id, [...(m.get(x.debt_id) ?? []), x])
    return m
  }
  const pMap = byDebt(payments)
  const eMap = byDebt(events)
  const cMap = new Map(contacts.map((c) => [c.id, c]))
  const fMap = new Map(folders.map((f) => [f.id, f]))
  const today = new Date()
  return debts.map((debt) => ({
    debt,
    summary: summarizeDebt(debt, pMap.get(debt.id) ?? [], eMap.get(debt.id) ?? [], today),
    contact: cMap.get(debt.contact_id),
    folder: fMap.get(debt.folder_id),
  }))
}

export async function pendingSyncCount(): Promise<number> {
  return db.sync_queue.where('status').equals('pending').count()
}

export async function syncErrorCount(): Promise<number> {
  return db.sync_queue.where('status').equals('error').count()
}

/** Export complet des données locales (Paramètres > Exporter). */
export async function exportAll() {
  const [profile, folders, contacts, debts, debt_items, payments, debt_events] = await Promise.all([
    db.profile.toArray(),
    db.folders.toArray(),
    db.contacts.toArray(),
    db.debts.toArray(),
    db.debt_items.toArray(),
    db.payments.toArray(),
    db.debt_events.toArray(),
  ])
  return { exported_at: now(), app: 'marie-depot', version: 1, profile, folders, contacts, debts, debt_items, payments, debt_events }
}
