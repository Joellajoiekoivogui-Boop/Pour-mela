import { describe, expect, it } from 'vitest'
import type { DebtStatus, Payment } from '../types'
import { computeTotals, countByStatus, monthlySeries, outstandingByFolder, upcomingDue } from './stats'

function row(status: DebtStatus, total: number, paid: number, extra: Partial<{ folder_id: string; due_date: string | null; created_at: string }> = {}) {
  return {
    debt: { folder_id: 'f1', due_date: null, created_at: '2026-12-01T10:00:00.000Z', total_amount: total, ...extra },
    summary: { total, paid, remaining: Math.max(0, total - paid), percent: 0, status },
  }
}

const rows = [
  row('partielle', 1000, 400),
  row('payee', 500, 500, { folder_id: 'f2' }),
  row('en_retard', 300, 0),
  row('annulee', 9999, 0),
]

describe('totaux du tableau de bord', () => {
  it('exclut les dettes annulées des montants', () => {
    expect(computeTotals(rows)).toEqual({ debts: 4, credited: 1800, collected: 900, outstanding: 900, late: 1, paid: 1 })
  })
  it('compte par statut', () => {
    expect(countByStatus(rows)).toEqual({ non_payee: 0, partielle: 1, payee: 1, en_retard: 1, annulee: 1 })
  })
  it('reste à récupérer par dossier', () => {
    expect(Object.fromEntries(outstandingByFolder(rows))).toEqual({ f1: 900, f2: 0 })
  })
})

describe('échéances proches', () => {
  it('garde les dettes non soldées dues dans les 7 jours', () => {
    const today = new Date('2026-12-06T09:00:00')
    const list = [
      row('non_payee', 10, 0, { due_date: '2026-12-10' }),
      row('non_payee', 10, 0, { due_date: '2026-12-20' }),
      row('payee', 10, 10, { due_date: '2026-12-07' }),
      row('partielle', 10, 5, { due_date: '2026-12-06' }),
    ]
    expect(upcomingDue(list, today).map((r) => r.debt.due_date)).toEqual(['2026-12-06', '2026-12-10'])
  })
})

describe('série mensuelle', () => {
  it('cumule crédits et encaissements par mois, hors paiements annulés', () => {
    const payments = [
      { id: 'a', amount: 100, paid_at: '2026-12-02T10:00:00.000Z' },
      { id: 'b', amount: 50, paid_at: '2026-11-15T10:00:00.000Z' },
      { id: 'c', amount: 70, paid_at: '2026-12-03T10:00:00.000Z' },
    ] as Payment[]
    const reversals = [{ event_type: 'payment_reversed', related_event_id: 'c' }] as never
    const s = monthlySeries([row('partielle', 1000, 100)], payments, reversals, new Date('2026-12-06T12:00:00'), 3)
    expect(s.map((p) => [p.month, p.credited, p.collected])).toEqual([
      ['2026-10', 0, 0],
      ['2026-11', 0, 50],
      ['2026-12', 1000, 100],
    ])
  })
})
