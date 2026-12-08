import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useSyncErrors } from '../../hooks/useData'
import { useSyncState } from '../../hooks/useSync'
import { acceptRejectedPayment, retryOperation } from '../../services/sync'
import { syncNow } from '../../services/syncScheduler'
import type { SyncOperation } from '../../types'
import { formatGNF } from '../../utils/finance'
import { fmtDateTime } from '../../utils/labels'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Modal } from '../ui/Modal'
import { ReasonForm } from '../ui/ReasonForm'
import { SyncIndicator } from './SyncIndicator'

const ENTITY_LABELS: Record<string, string> = {
  profiles: 'Profil',
  folders: 'Dossier',
  contacts: 'Contact',
  debts: 'Dette',
  debt_items: 'Article',
  payments: 'Paiement',
  debt_events: 'Événement',
}

function describe(op: SyncOperation): string {
  const p = op.payload as Record<string, unknown>
  const label = ENTITY_LABELS[op.entity_type] ?? op.entity_type
  if (op.entity_type === 'payments') return `${label} de ${formatGNF(Number(p.amount))}`
  const name = (p.name ?? p.full_name ?? p.reference ?? p.description) as string | undefined
  return name ? `${label} « ${name} »` : label
}

/** État de la synchronisation et conflits à résoudre explicitement (§13.5). */
export function SyncCard() {
  const state = useSyncState()
  const errors = useSyncErrors() ?? []
  const [rejecting, setRejecting] = useState<SyncOperation | null>(null)

  return (
    <Card id="synchronisation" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-nuit">Synchronisation</h2>
        <SyncIndicator />
      </div>
      {state.phase === 'disabled' ? (
        <p className="text-sm text-slate-500">Mode local : les données restent sur cet appareil (IndexedDB). Connectez-vous à un compte pour les synchroniser entre vos appareils.</p>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            Automatique : au démarrage, au retour de la connexion, après chaque saisie et toutes les minutes.
            {state.lastSyncAt && <> Dernière synchronisation : {fmtDateTime(state.lastSyncAt)}.</>}
          </p>
          <Button variant="secondary" onClick={() => void syncNow()} disabled={state.phase === 'syncing'}>
            <RefreshCw size={16} className={state.phase === 'syncing' ? 'animate-spin' : undefined} /> Synchroniser maintenant
          </Button>
        </>
      )}
      {errors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-semibold text-red-700">{errors.length} opération(s) refusée(s) par le serveur</p>
          <p className="mt-1 text-xs text-red-700">Elles sont conservées sur cet appareil. Choisissez quoi faire pour chacune.</p>
          <ul className="mt-3 space-y-2">
            {errors.map((op) => (
              <li key={op.id} className="rounded-lg bg-white p-3 text-sm">
                <p className="font-medium text-nuit">{describe(op)} · {fmtDateTime(op.created_at)}</p>
                <p className="text-xs text-slate-600">Motif : {op.last_error}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="secondary" className="min-h-9 text-xs" onClick={async () => { await retryOperation(op.id); void syncNow() }}>Réessayer</Button>
                  {op.entity_type === 'payments' && (
                    <Button variant="ghost" className="min-h-9 text-xs text-alerte" onClick={() => setRejecting(op)}>Écarter ce paiement</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Modal open={rejecting !== null} title="Écarter un paiement refusé" onClose={() => setRejecting(null)}>
        {rejecting && (
          <ReasonForm
            intro={`${describe(rejecting)} n’a pas été accepté par le serveur. Il restera dans l’historique de cet appareil, annulé avec votre motif, et ne sera plus compté dans le solde.`}
            confirmLabel="Écarter ce paiement"
            onCancel={() => setRejecting(null)}
            onConfirm={async (r) => { await acceptRejectedPayment(rejecting.id, r); setRejecting(null) }}
          />
        )}
      </Modal>
    </Card>
  )
}
