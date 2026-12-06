import { CloudOff, CloudUpload } from 'lucide-react'
import { usePendingSync } from '../../hooks/useData'
import { useOnline } from '../../hooks/useOnline'
import { cn } from '../../utils/cn'

/**
 * Indicateur de connexion et de file d'attente (§13.6).
 * Tant que Supabase n'est pas branché (phase 3/5), les opérations restent « en attente ».
 */
export function SyncIndicator({ compact = false }: { compact?: boolean }) {
  const online = useOnline()
  const pending = usePendingSync() ?? 0
  const label = !online ? 'Hors connexion' : pending > 0 ? `${pending} en attente de synchronisation` : 'Connecté'
  const Icon = online ? CloudUpload : CloudOff
  return (
    <span
      title={label}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        !online ? 'bg-amber-50 text-amber-700' : pending > 0 ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700',
      )}
    >
      <Icon size={14} aria-hidden />
      {compact ? (online ? (pending > 0 ? pending : 'OK') : 'Hors ligne') : label}
    </span>
  )
}
