import { Link } from 'react-router'

export function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-lg font-semibold text-nuit">Élément introuvable</p>
      <p className="mt-1 text-sm text-slate-500">Il n’existe pas sur cet appareil.</p>
      <Link to="/" className="mt-3 inline-block font-semibold text-primaire">Retour au tableau de bord</Link>
    </div>
  )
}
