import { Archive, ArchiveRestore, ArrowLeft, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ContactForm } from '../components/contacts/ContactForm'
import { ContactList } from '../components/contacts/ContactList'
import { DebtSummaryCards } from '../components/dashboard/DebtSummaryCards'
import { DebtList } from '../components/debts/DebtList'
import { FolderForm } from '../components/folders/FolderForm'
import { FolderIcon } from '../components/folders/FolderIcon'
import { NotFound } from '../components/ui/NotFound'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useContacts, useDebtRows, useFolder } from '../hooks/useData'
import { archiveFolder } from '../services/repository'
import { fmtDate } from '../utils/labels'

export default function FolderDetails() {
  const { id } = useParams()
  const folder = useFolder(id)
  const contacts = (useContacts() ?? []).filter((c) => c.folder_id === id)
  const rows = (useDebtRows() ?? []).filter((r) => r.debt.folder_id === id)
  const [editing, setEditing] = useState(false)
  const [addingContact, setAddingContact] = useState(false)
  const [tab, setTab] = useState<'dettes' | 'contacts'>('dettes')

  if (folder === undefined) return <p className="text-slate-500">Chargement…</p>
  if (folder === null) return <NotFound />

  return (
    <>
      <Link to="/dossiers" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-nuit"><ArrowLeft size={16} /> Mes dossiers</Link>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="grid size-14 place-items-center rounded-xl text-white" style={{ background: folder.color }}>
          <FolderIcon name={folder.icon} size={28} />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-nuit">{folder.name} {folder.is_archived && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 align-middle text-xs font-semibold text-slate-600">Archivé</span>}</h1>
          <p className="text-sm text-slate-500">{folder.description || 'Aucune description'} · créé le {fmtDate(folder.created_at)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={16} /> Modifier</Button>
          <Button variant="secondary" onClick={() => archiveFolder(folder.id, !folder.is_archived)}>
            {folder.is_archived ? <><ArchiveRestore size={16} /> Réactiver</> : <><Archive size={16} /> Archiver</>}
          </Button>
        </div>
      </div>

      <DebtSummaryCards rows={rows} />

      <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg bg-white p-1 shadow-sm" role="tablist">
          {(['dettes', 'contacts'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-9 rounded-md px-4 text-sm font-semibold ${tab === t ? 'bg-primaire text-white' : 'text-slate-600'}`}>
              {t === 'dettes' ? `Dettes (${rows.length})` : `Contacts (${contacts.length})`}
            </button>
          ))}
        </div>
        {!folder.is_archived && (tab === 'dettes' ? (
          <Link to={`/dettes/nouvelle?dossier=${folder.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primaire px-4 text-sm font-semibold text-white"><Plus size={18} /> Nouvelle dette</Link>
        ) : (
          <Button onClick={() => setAddingContact(true)}><Plus size={18} /> Ajouter un contact</Button>
        ))}
      </div>

      {tab === 'dettes' ? (
        rows.length ? <DebtList rows={rows} /> : <p className="py-8 text-center text-sm text-slate-500">Aucune dette dans ce dossier.</p>
      ) : contacts.length ? (
        <ContactList contacts={contacts} rows={rows} />
      ) : (
        <p className="py-8 text-center text-sm text-slate-500">Aucun contact dans ce dossier.</p>
      )}

      <Modal open={editing} title="Modifier le dossier" onClose={() => setEditing(false)}>
        <FolderForm folder={folder} onDone={() => setEditing(false)} />
      </Modal>
      <Modal open={addingContact} title="Nouveau contact" onClose={() => setAddingContact(false)}>
        <ContactForm defaultFolderId={folder.id} onDone={() => setAddingContact(false)} />
      </Modal>
    </>
  )
}
