import { Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { ContactForm } from '../components/contacts/ContactForm'
import { ContactList } from '../components/contacts/ContactList'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Input, Select } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { useContacts, useDebtRows, useFolders } from '../hooks/useData'
import { CONTACT_TYPES } from '../types'
import { CONTACT_TYPE_LABELS } from '../utils/labels'
import { matchesText } from '../utils/search'

export default function Contacts() {
  const contacts = useContacts()
  const folders = useFolders() ?? []
  const rows = useDebtRows() ?? []
  const [creating, setCreating] = useState(false)
  const [q, setQ] = useState('')
  const [folder, setFolder] = useState('')
  const [type, setType] = useState('')
  const [archived, setArchived] = useState(false)

  const list = (contacts ?? []).filter(
    (c) =>
      c.is_archived === archived &&
      (!folder || c.folder_id === folder) &&
      (!type || c.contact_type === type) &&
      matchesText(q, c.full_name, c.phone),
  )

  return (
    <>
      <PageHeader title="Contacts" subtitle="Clients, fournisseurs, personnel" actions={<Button onClick={() => setCreating(true)}><Plus size={18} /> Nouveau contact</Button>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-4">
        <Input type="search" placeholder="Nom ou téléphone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un contact" />
        <Select value={folder} onChange={(e) => setFolder(e.target.value)} aria-label="Filtrer par dossier">
          <option value="">Tous les dossiers</option>
          {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filtrer par type">
          <option value="">Tous les types</option>
          {CONTACT_TYPES.map((t) => <option key={t} value={t}>{CONTACT_TYPE_LABELS[t]}</option>)}
        </Select>
        <Select value={archived ? '1' : ''} onChange={(e) => setArchived(e.target.value === '1')} aria-label="Contacts actifs ou archivés">
          <option value="">Contacts actifs</option>
          <option value="1">Contacts archivés</option>
        </Select>
      </div>
      {contacts && list.length === 0 ? (
        <EmptyState icon={Users} title="Aucun contact" text={q || folder || type ? 'Aucun résultat pour ces filtres.' : 'Ajoutez vos clients pour suivre leurs dettes.'} />
      ) : (
        <ContactList contacts={list} rows={rows} />
      )}
      <Modal open={creating} title="Nouveau contact" onClose={() => setCreating(false)}>
        <ContactForm onDone={() => setCreating(false)} />
      </Modal>
    </>
  )
}
