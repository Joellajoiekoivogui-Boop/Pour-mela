import { useState, type FormEvent } from 'react'
import { createFolder, updateFolder } from '../../services/repository'
import type { Folder } from '../../types'
import { cn } from '../../utils/cn'
import { FOLDER_COLORS } from '../../utils/labels'
import { Button } from '../ui/Button'
import { Field, FormError, Input, Textarea } from '../ui/Field'
import { FOLDER_ICONS, FolderIcon } from './FolderIcon'

export function FolderForm({ folder, onDone }: { folder?: Folder; onDone: () => void }) {
  const [name, setName] = useState(folder?.name ?? '')
  const [description, setDescription] = useState(folder?.description ?? '')
  const [color, setColor] = useState(folder?.color ?? FOLDER_COLORS[0])
  const [icon, setIcon] = useState(folder?.icon ?? 'folder')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const data = { name, description, color, icon }
      if (folder) await updateFolder(folder.id, data)
      else await createFolder(data)
      onDone()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Nom du dossier">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Boutique" required autoFocus />}</Field>
      <Field label="Description (facultatif)">{(id) => <Textarea id={id} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-slate-700">Couleur</legend>
        <div className="flex flex-wrap gap-2">
          {FOLDER_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Couleur ${c}`}
              aria-pressed={color === c}
              className={cn('size-9 rounded-full border-2', color === c ? 'border-nuit ring-2 ring-offset-2 ring-nuit' : 'border-white')}
              style={{ background: c }}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-slate-700">Icône</legend>
        <div className="flex flex-wrap gap-2">
          {Object.keys(FOLDER_ICONS).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setIcon(k)}
              aria-label={`Icône ${k}`}
              aria-pressed={icon === k}
              className={cn('grid size-11 place-items-center rounded-lg border', icon === k ? 'border-primaire bg-blue-50 text-primaire' : 'border-slate-200 text-slate-500')}
            >
              <FolderIcon name={k} size={20} />
            </button>
          ))}
        </div>
      </fieldset>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>Annuler</Button>
        <Button type="submit" disabled={busy}>{folder ? 'Enregistrer' : 'Créer le dossier'}</Button>
      </div>
    </form>
  )
}
