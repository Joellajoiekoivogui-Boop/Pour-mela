import { describe, expect, it } from 'vitest'
import {
  computeDebtStatus,
  computeLineTotal,
  computeTotal,
  effectivePayments,
  formatGNF,
  parseGNF,
  percentPaid,
  remainingAmount,
  summarizeDebt,
  totalPaid,
  validatePaymentAmount,
} from './finance'
import type { Debt, DebtEvent, Payment } from '../types'

const baseDebt: Debt = {
  id: 'd1',
  owner_id: 'u',
  folder_id: 'f',
  contact_id: 'c',
  reference: 'MD-1',
  description: '',
  total_amount: 1_000_000,
  due_date: null,
  notes: '',
  cancelled_at: null,
  cancel_reason: '',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}

let n = 0
function pay(amount: number, kind: Payment['kind'] = 'remboursement'): Payment {
  n += 1
  return {
    id: `p${n}`,
    owner_id: 'u',
    debt_id: 'd1',
    kind,
    amount,
    payment_method: 'especes',
    reference: '',
    comment: '',
    paid_at: '2026-01-02T00:00:00.000Z',
    created_at: '2026-01-02T00:00:00.000Z',
  }
}

function reversal(paymentId: string): DebtEvent {
  return {
    id: `e-${paymentId}`,
    owner_id: 'u',
    debt_id: 'd1',
    event_type: 'payment_reversed',
    amount: 0,
    description: 'erreur de saisie',
    related_event_id: paymentId,
    created_at: '2026-01-03T00:00:00.000Z',
  }
}

describe('articles', () => {
  it('montant article = quantité × prix unitaire', () => {
    expect(computeLineTotal(3, 25_000)).toBe(75_000)
  })
  it('total = somme des articles', () => {
    expect(
      computeTotal([
        { quantity: 2, unit_price: 100_000 },
        { quantity: 1, unit_price: 50_000 },
      ]),
    ).toBe(250_000)
  })
  it('refuse les montants non entiers ou négatifs', () => {
    expect(() => computeLineTotal(1.5, 1000)).toThrow()
    expect(() => computeLineTotal(1, -5)).toThrow()
    expect(() => computeLineTotal(1, 10.5)).toThrow()
  })
})

describe('remboursements (exemple §8.2)', () => {
  const payments = [pay(200_000), pay(300_000), pay(100_000)]
  it('total remboursé = 600 000', () => {
    expect(totalPaid(payments, [])).toBe(600_000)
  })
  it('solde restant = 400 000', () => {
    expect(remainingAmount(baseDebt, payments, [])).toBe(400_000)
  })
  it('pourcentage payé = 60', () => {
    expect(percentPaid(baseDebt, payments, [])).toBe(60)
  })
})

describe('exemple §5.1 avec acompte', () => {
  it('500 000 − 100 000 − 150 000 = 250 000', () => {
    const debt = { ...baseDebt, total_amount: 500_000 }
    const payments = [pay(100_000, 'acompte'), pay(150_000)]
    expect(remainingAmount(debt, payments, [])).toBe(250_000)
  })
})

describe('annulation traçable d’un paiement', () => {
  it('un paiement annulé ne compte plus mais reste dans l’historique', () => {
    const a = pay(200_000)
    const b = pay(300_000)
    const events = [reversal(a.id)]
    expect(effectivePayments([a, b], events).map((p) => p.id)).toEqual([b.id])
    expect(totalPaid([a, b], events)).toBe(300_000)
  })
})

describe('statut automatique', () => {
  const today = new Date('2026-06-15T12:00:00')
  it('non payée', () => {
    expect(computeDebtStatus(baseDebt, [], [], today)).toBe('non_payee')
  })
  it('partiellement payée', () => {
    expect(computeDebtStatus(baseDebt, [pay(1)], [], today)).toBe('partielle')
  })
  it('payée', () => {
    expect(computeDebtStatus(baseDebt, [pay(1_000_000)], [], today)).toBe('payee')
  })
  it('en retard si échéance dépassée et solde > 0', () => {
    const debt = { ...baseDebt, due_date: '2026-06-14' }
    expect(computeDebtStatus(debt, [pay(10)], [], today)).toBe('en_retard')
  })
  it('pas en retard le jour de l’échéance', () => {
    const debt = { ...baseDebt, due_date: '2026-06-15' }
    expect(computeDebtStatus(debt, [], [], today)).toBe('non_payee')
  })
  it('payée prime sur l’échéance dépassée', () => {
    const debt = { ...baseDebt, due_date: '2026-01-01' }
    expect(computeDebtStatus(debt, [pay(1_000_000)], [], today)).toBe('payee')
  })
  it('annulée prime sur tout', () => {
    const debt = { ...baseDebt, cancelled_at: '2026-02-01T00:00:00.000Z', due_date: '2026-01-01' }
    expect(computeDebtStatus(debt, [], [], today)).toBe('annulee')
  })
})

describe('RG07 : un paiement ne dépasse pas le solde', () => {
  it('accepte un montant ≤ solde', () => {
    expect(validatePaymentAmount(400_000, 400_000)).toBeNull()
  })
  it('refuse un montant > solde', () => {
    expect(validatePaymentAmount(400_001, 400_000)).toMatch(/dépasse/)
  })
  it('refuse 0, les négatifs et les décimaux', () => {
    expect(validatePaymentAmount(0, 10)).not.toBeNull()
    expect(validatePaymentAmount(-1, 10)).not.toBeNull()
    expect(validatePaymentAmount(1.5, 10)).not.toBeNull()
  })
})

describe('résumé', () => {
  it('regroupe total, payé, solde, pourcentage, statut', () => {
    const s = summarizeDebt(baseDebt, [pay(250_000)], [], new Date('2026-01-05'))
    expect(s).toEqual({ total: 1_000_000, paid: 250_000, remaining: 750_000, percent: 25, status: 'partielle' })
  })
})

describe('format GNF', () => {
  it('formate avec séparateur de milliers et suffixe', () => {
    expect(formatGNF(1_250_000).replace(/\s/g, ' ')).toBe('1 250 000 GNF')
  })
  it('lit une saisie avec espaces', () => {
    expect(parseGNF('1 250 000')).toBe(1_250_000)
    expect(parseGNF('abc')).toBeNull()
    expect(parseGNF('12,5')).toBeNull()
  })
})
