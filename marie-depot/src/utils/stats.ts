/**
 * Agrégats du tableau de bord et des statistiques, calculés à partir des résumés de dettes
 * produits par finance.ts (aucun calcul de solde n'est refait ici).
 */
import { addDays, format, parseISO, subMonths } from 'date-fns'
import type { DebtEvent, DebtStatus, Payment } from '../types'
import type { DebtSummary } from './finance'
import { effectivePayments } from './finance'

interface Row {
  debt: { folder_id: string; due_date: string | null; created_at: string; total_amount: number }
  summary: DebtSummary
}

export interface DashboardTotals {
  debts: number
  credited: number
  collected: number
  outstanding: number
  late: number
  paid: number
}

/** Les dettes annulées ne comptent ni dans les crédits accordés, ni dans le reste à récupérer. */
export function computeTotals(rows: Row[]): DashboardTotals {
  const active = rows.filter((r) => r.summary.status !== 'annulee')
  return {
    debts: rows.length,
    credited: active.reduce((s, r) => s + r.summary.total, 0),
    collected: active.reduce((s, r) => s + r.summary.paid, 0),
    outstanding: active.reduce((s, r) => s + r.summary.remaining, 0),
    late: rows.filter((r) => r.summary.status === 'en_retard').length,
    paid: rows.filter((r) => r.summary.status === 'payee').length,
  }
}

export function countByStatus(rows: Row[]): Record<DebtStatus, number> {
  const out: Record<DebtStatus, number> = { non_payee: 0, partielle: 0, payee: 0, en_retard: 0, annulee: 0 }
  for (const r of rows) out[r.summary.status] += 1
  return out
}

/** Reste à récupérer par dossier (dettes non annulées). */
export function outstandingByFolder(rows: Row[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const r of rows) {
    if (r.summary.status === 'annulee') continue
    m.set(r.debt.folder_id, (m.get(r.debt.folder_id) ?? 0) + r.summary.remaining)
  }
  return m
}

/** Dettes non soldées dont l'échéance tombe dans les `days` prochains jours (aujourd'hui inclus). */
export function upcomingDue<T extends Row>(rows: T[], today: Date, days = 7): T[] {
  const from = format(today, 'yyyy-MM-dd')
  const to = format(addDays(today, days), 'yyyy-MM-dd')
  return rows
    .filter((r) => r.debt.due_date && r.summary.remaining > 0 && !['annulee', 'payee'].includes(r.summary.status))
    .filter((r) => r.debt.due_date! >= from && r.debt.due_date! <= to)
    .sort((a, b) => a.debt.due_date!.localeCompare(b.debt.due_date!))
}

export interface MonthPoint {
  month: string // "2026-12"
  label: string // "déc."
  credited: number
  collected: number
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

/** Crédits accordés et encaissements des `months` derniers mois (paiements annulés exclus). */
export function monthlySeries(rows: Row[], payments: Payment[], reversals: DebtEvent[], today: Date, months = 6): MonthPoint[] {
  const points: MonthPoint[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = subMonths(today, i)
    points.push({ month: format(d, 'yyyy-MM'), label: MONTHS[d.getMonth()], credited: 0, collected: 0 })
  }
  const index = new Map(points.map((p, i) => [p.month, i]))
  for (const r of rows) {
    if (r.summary.status === 'annulee') continue
    const i = index.get(format(parseISO(r.debt.created_at), 'yyyy-MM'))
    if (i !== undefined) points[i].credited += r.debt.total_amount
  }
  for (const p of effectivePayments(payments, reversals)) {
    const i = index.get(format(parseISO(p.paid_at), 'yyyy-MM'))
    if (i !== undefined) points[i].collected += p.amount
  }
  return points
}
