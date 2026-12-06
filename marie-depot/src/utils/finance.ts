/**
 * Calculs financiers centralisés de Marie Dépôt.
 * Fonctions pures, sans accès à la base : c'est la seule source de vérité
 * pour les soldes et les statuts (RG08, RG09). Montants entiers en GNF.
 */
import type { Debt, DebtEvent, DebtStatus, Payment } from '../types'

function assertAmount(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} doit être un entier positif (reçu : ${value})`)
  }
}

/** Montant de l'article = Quantité × Prix unitaire. */
export function computeLineTotal(quantity: number, unitPrice: number): number {
  assertAmount(quantity, 'La quantité')
  assertAmount(unitPrice, 'Le prix unitaire')
  const total = quantity * unitPrice
  assertAmount(total, 'Le montant de l’article')
  return total
}

/** Montant total de la dette = Somme des montants des articles. */
export function computeTotal(items: { quantity: number; unit_price: number }[]): number {
  return items.reduce((sum, i) => sum + computeLineTotal(i.quantity, i.unit_price), 0)
}

/** Paiements encore valides : ceux qui n'ont pas été annulés par un événement traçable. */
export function effectivePayments(payments: Payment[], events: DebtEvent[]): Payment[] {
  const reversed = new Set(
    events.filter((e) => e.event_type === 'payment_reversed').map((e) => e.related_event_id),
  )
  return payments.filter((p) => !reversed.has(p.id))
}

/** Total remboursé = Somme des remboursements validés (acompte compris). */
export function totalPaid(payments: Payment[], events: DebtEvent[]): number {
  return effectivePayments(payments, events).reduce((sum, p) => sum + p.amount, 0)
}

/** Solde restant = Montant initial − Total remboursé (jamais négatif). */
export function remainingAmount(debt: Debt, payments: Payment[], events: DebtEvent[]): number {
  return Math.max(0, debt.total_amount - totalPaid(payments, events))
}

/** Pourcentage payé, arrondi à l'entier inférieur (100 seulement si soldé). */
export function percentPaid(debt: Debt, payments: Payment[], events: DebtEvent[]): number {
  if (debt.total_amount === 0) return 100
  const pct = Math.floor((totalPaid(payments, events) * 100) / debt.total_amount)
  return Math.min(100, pct)
}

function localISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Statut calculé (§7.4). Priorité : annulée > payée > en retard > partielle > non payée.
 * Une dette est en retard le lendemain de son échéance si un solde reste dû.
 */
export function computeDebtStatus(
  debt: Debt,
  payments: Payment[],
  events: DebtEvent[],
  today: Date = new Date(),
): DebtStatus {
  if (debt.cancelled_at) return 'annulee'
  const paid = totalPaid(payments, events)
  if (paid >= debt.total_amount) return 'payee'
  if (debt.due_date && debt.due_date < localISODate(today)) return 'en_retard'
  if (paid > 0) return 'partielle'
  return 'non_payee'
}

export interface DebtSummary {
  total: number
  paid: number
  remaining: number
  percent: number
  status: DebtStatus
}

export function summarizeDebt(
  debt: Debt,
  payments: Payment[],
  events: DebtEvent[],
  today: Date = new Date(),
): DebtSummary {
  return {
    total: debt.total_amount,
    paid: totalPaid(payments, events),
    remaining: remainingAmount(debt, payments, events),
    percent: percentPaid(debt, payments, events),
    status: computeDebtStatus(debt, payments, events, today),
  }
}

/** RG07 : renvoie un message d'erreur, ou null si le montant est acceptable. */
export function validatePaymentAmount(amount: number, remaining: number): string | null {
  if (!Number.isSafeInteger(amount)) return 'Le montant doit être un nombre entier de GNF.'
  if (amount <= 0) return 'Le montant doit être supérieur à 0.'
  if (amount > remaining) return `Le montant dépasse le solde restant (${formatGNF(remaining)}).`
  return null
}

const gnf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

export function formatGNF(amount: number): string {
  return `${gnf.format(amount)} GNF`
}

/** Lit une saisie utilisateur (« 1 250 000 ») ; null si ce n'est pas un entier valide. */
export function parseGNF(input: string): number | null {
  const cleaned = input.replace(/[\s  .]/g, '')
  if (!/^\d+$/.test(cleaned)) return null
  const value = Number(cleaned)
  return Number.isSafeInteger(value) ? value : null
}

export const STATUS_LABELS: Record<DebtStatus, string> = {
  non_payee: 'Non payée',
  partielle: 'Partiellement payée',
  payee: 'Payée',
  en_retard: 'En retard',
  annulee: 'Annulée',
}
