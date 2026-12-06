import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DebtStatus } from '../../types'
import { formatGNF, STATUS_LABELS } from '../../utils/finance'
import type { MonthPoint } from '../../utils/stats'

const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })
const money = (v: unknown) => formatGNF(Number(v))

export const STATUS_COLORS: Record<DebtStatus, string> = {
  non_payee: '#64748B',
  partielle: '#2563EB',
  payee: '#10B981',
  en_retard: '#EF4444',
  annulee: '#CBD5E1',
}

export function MonthlyChart({ data }: { data: MonthPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tickFormatter={(v) => compact.format(Number(v))} tick={{ fontSize: 12 }} width={48} />
        <Tooltip formatter={money} />
        <Legend />
        <Area type="monotone" dataKey="credited" name="Crédits accordés" stroke="#2563EB" fill="#2563EB" fillOpacity={0.12} strokeWidth={2} />
        <Area type="monotone" dataKey="collected" name="Encaissements" stroke="#10B981" fill="#10B981" fillOpacity={0.15} strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function StatusPie({ counts }: { counts: Record<DebtStatus, number> }) {
  const data = (Object.keys(counts) as DebtStatus[]).filter((k) => counts[k] > 0).map((k) => ({ key: k, name: STATUS_LABELS[k], value: counts[k] }))
  if (data.length === 0) return <p className="py-16 text-center text-sm text-slate-500">Aucune dette pour l’instant.</p>
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
          {data.map((d) => <Cell key={d.key} fill={STATUS_COLORS[d.key]} />)}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function FolderBars({ data }: { data: { name: string; value: number; color: string }[] }) {
  if (data.length === 0) return <p className="py-16 text-center text-sm text-slate-500">Aucun dossier pour l’instant.</p>
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
        <YAxis tickFormatter={(v) => compact.format(Number(v))} tick={{ fontSize: 12 }} width={48} />
        <Tooltip formatter={money} />
        <Bar dataKey="value" name="Reste à récupérer" radius={[6, 6, 0, 0]}>
          {data.map((d) => <Cell key={d.name} fill={d.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
