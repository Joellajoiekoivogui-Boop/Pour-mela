/** Signal « une donnée locale a changé » : la synchronisation s'abonne pour envoyer rapidement. */
type Listener = () => void
const listeners = new Set<Listener>()

export function onLocalChange(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function notifyLocalChange(): void {
  for (const fn of listeners) fn()
}
