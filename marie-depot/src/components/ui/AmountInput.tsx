import type { InputHTMLAttributes } from 'react'
import { parseGNF } from '../../utils/finance'
import { Input } from './Field'

const fmt = new Intl.NumberFormat('fr-FR')

/** Saisie d'un montant entier en GNF, affiché avec séparateurs de milliers. */
export function AmountInput({ value, onValue, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & { value: number | null; onValue: (v: number | null) => void }) {
  return (
    <div className="relative">
      <Input
        inputMode="numeric"
        autoComplete="off"
        value={value === null ? '' : fmt.format(value)}
        onChange={(e) => onValue(e.target.value.trim() === '' ? null : parseGNF(e.target.value))}
        className="pr-14 text-right tabular-nums"
        {...props}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-slate-400">GNF</span>
    </div>
  )
}
