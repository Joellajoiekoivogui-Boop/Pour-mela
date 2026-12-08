import { AlertTriangle, CloudCheck, CloudOff, CloudUpload, HardDrive, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { usePendingSync, useSyncErrorCount } from '../../hooks/useData'
import { useOnline } from '../../hooks/useOnline'
import { useSyncState } from '../../hooks/useSync'
import { cn } from '../../utils/cn'

/**
 * Indicateur de synchronisation (§13.6) : Connecté / Hors connexion / Synchronisation en cours /
 * Synchronisé / Synchronisation en attente / Erreur de synchronisation. En mode local : « Sur cet appareil ».
 */
export function SyncIndicator({ compact = false }: { compact?: boolean }) {
  const online = useOnline()
  const { phase } = useSyncState()
  const pending = usePendingSync() ?? 0
  const errors = useSyncErrorCount() ?? 0

  let tone = 'bg-emerald-50 text-emerald-700'
  let Icon = CloudCheck
  let label: string
  let short: string
  if (phase === 'disabled') {
    tone = 'bg-slate-100 text-slate-600'
    Icon = HardDrive
    label = online ? 'Données sur cet appareil' : 'Hors connexion'
    short = 'Local'
  } else if (!online || phase === 'offline') {
    tone = 'bg-amber-50 text-amber-700'
    Icon = CloudOff
    label = pending ? `Hors connexion · ${pending} en attente` : 'Hors connexion'
    short = 'Hors ligne'
  } else if (errors > 0 || phase === 'error') {
    tone = 'bg-red-50 text-red-700'
    Icon = AlertTriangle
    label = errors ? `Erreur de synchronisation · ${errors} à vérifier` : 'Erreur de synchronisation'
    short = errors ? String(errors) : '!'
  } else if (phase === 'syncing') {
    tone = 'bg-blue-50 text-blue-700'
    Icon = RefreshCw
    label = 'Synchronisation en cours'
    short = '…'
  } else if (pending > 0) {
    tone = 'bg-blue-50 text-blue-700'
    Icon = CloudUpload
    label = `Synchronisation en attente · ${pending}`
    short = String(pending)
  } else {
    label = 'Synchronisé'
    short = 'OK'
  }

  return (
    <Link to="/parametres#synchronisation" title={label} className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', tone)}>
      <Icon size={14} aria-hidden className={phase === 'syncing' ? 'animate-spin' : undefined} />
      <span>{compact ? short : label}</span>
    </Link>
  )
}
