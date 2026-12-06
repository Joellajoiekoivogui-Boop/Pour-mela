import { Archive, FolderOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { FolderForm } from '../components/folders/FolderForm'
import { FolderIcon } from '../components/folders/FolderIcon'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { useContacts, useDebtRows, useFolders } from '../hooks/useData'
import { formatGNF } from '../utils/finance'
import { outstandingByFolder } from '../utils/stats'

export default function Folders() {
  const folders = useFolders()
  const contacts = useContacts() ?? []
  const rows = useDebtRows() ?? []
  const [creating, setCreating] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const outstanding = outstandingByFolder(rows)
  const visible = folders?.filter((f) => f.is_archived === showArchived) ?? []
  const archivedCount = folders?.filter((f) => f.is_archived).length ?? 0

  return (
    <>
      <PageHeader
        title="Mes dossiers"
        subtitle="Organisez vos activités : boutique, dépôt, fournisseurs…"
        actions={<Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau dossier</Button>}
      />
      {archivedCount > 0 && (
        <div className="mb-4 flex gap-2" role="tablist">
          <Button variant={showArchived ? 'secondary' : 'primary'} className="min-h-9" onClick={() => setShowArchived(false)}>Actifs</Button>
          <Button variant={showArchived ? 'primary' : 'secondary'} className="min-h-9" onClick={() => setShowArchived(true)}><Archive size={16} /> Archivés ({archivedCount})</Button>
        </div>
      )}
      {folders && visible.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={showArchived ? 'Aucun dossier archivé' : 'Aucun dossier'}
          text="Un dossier regroupe des contacts et leurs dettes. Exemple : « Boutique » ou « Fournisseurs »."
          action={!showArchived && <Button onClick={() => setCreating(true)}><Plus size={18} /> Créer mon premier dossier</Button>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((f) => {
            const nContacts = contacts.filter((c) => c.folder_id === f.id).length
            const nDebts = rows.filter((r) => r.debt.folder_id === f.id).length
            return (
              <li key={f.id}>
                <Link to={`/dossiers/${f.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-primaire">
                  <div className="flex items-center gap-3">
                    <div className="grid size-11 place-items-center rounded-lg text-white" style={{ background: f.color }}>
                      <FolderIcon name={f.icon} size={22} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-nuit">{f.name}</p>
                      <p className="text-xs text-slate-500">{nContacts} contact(s) · {nDebts} dette(s)</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">Reste à récupérer</p>
                  <p className="text-lg font-bold text-nuit tabular-nums">{formatGNF(outstanding.get(f.id) ?? 0)}</p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <Modal open={creating} title="Nouveau dossier" onClose={() => setCreating(false)}>
        <FolderForm onDone={() => setCreating(false)} />
      </Modal>
    </>
  )
}
