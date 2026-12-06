import { useState } from 'react'
import { PaymentHistory } from '../components/payments/PaymentHistory'
import { Card } from '../components/ui/Card'
import { Input, Select } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { useDebtRows, usePayments, useReversals } from '../hooks/useData'
import { PAYMENT_METHODS } from '../types'
import { effectivePayments, formatGNF } from '../utils/finance'
import { PAYMENT_METHOD_LABELS } from '../utils/labels'

export default function Payments() {
  const payments = usePayments() ?? []
  const reversals = useReversals() ?? []
  const rows = useDebtRows() ?? []
  const [method, setMethod] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const list = payments.filter((p) => {
    const day = p.paid_at.slice(0, 10)
    return (!method || p.payment_method === method) && (!from || day >= from) && (!to || day <= to)
  })
  const total = effectivePayments(list, reversals).reduce((s, p) => s + p.amount, 0)

  return (
    <>
      <PageHeader title="Remboursements" subtitle={`${list.length} paiement(s) · ${formatGNF(total)} encaissés (hors paiements annulés)`} />
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <Select value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Mode de paiement">
          <option value="">Tous les modes</option>
          {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>)}
        </Select>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Du" title="Du" />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Au" title="Au" />
      </div>
      <Card className="p-0"><PaymentHistory payments={list} reversals={reversals} rows={rows} /></Card>
      <p className="mt-3 text-xs text-slate-500">Pour enregistrer un paiement, ouvrez la dette concernée.</p>
    </>
  )
}
