import type { LucideIcon } from 'lucide-react'
import { cn } from '../../utils/cn'

export function StatCard({ label, value, icon: Icon, tone = 'primaire' }: { label: string; value: string; icon: LucideIcon; tone?: 'primaire' | 'emeraude' | 'alerte' | 'orange' | 'nuit' }) {
  const tones = {
    primaire: 'bg-blue-50 text-primaire',
    emeraude: 'bg-emerald-50 text-emerald-600',
    alerte: 'bg-red-50 text-alerte',
    orange: 'bg-amber-50 text-amber-600',
    nuit: 'bg-slate-100 text-nuit',
  }
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className={cn('rounded-lg p-2.5', tones[tone])}>
        <Icon size={22} aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="text-xs leading-tight font-medium text-slate-500">{label}</p>
        <p className="text-base leading-snug font-bold break-words text-nuit tabular-nums sm:text-lg">{value}</p>
      </div>
    </div>
  )
}
