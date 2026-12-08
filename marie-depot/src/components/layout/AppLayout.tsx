import { Menu, X } from 'lucide-react'
import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../../hooks/useAuth'
import { useProfile } from '../../hooks/useData'
import { cn } from '../../utils/cn'
import { GlobalSearch } from './GlobalSearch'
import { NAV_ITEMS } from './navigation'
import { SyncIndicator } from './SyncIndicator'

function Brand() {
  const profile = useProfile()
  return (
    <div className="flex items-center gap-3 px-2">
      {profile?.business_logo ? (
        <img src={profile.business_logo} alt="" className="size-10 rounded-lg bg-white object-contain" />
      ) : (
        <div className="grid size-10 place-items-center rounded-lg bg-emeraude text-lg font-black text-nuit">M</div>
      )}
      <div className="min-w-0">
        <p className="truncate font-bold text-white">Marie Dépôt</p>
        <p className="truncate text-xs text-slate-300">{profile?.business_name || 'Gestion des dettes'}</p>
      </div>
    </div>
  )
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="mt-6 space-y-1" aria-label="Navigation principale">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition',
              isActive ? 'bg-primaire text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white',
            )
          }
        >
          <Icon size={18} aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function ModeLabel() {
  const { status, user } = useAuth()
  return (
    <p className="mt-auto truncate px-2 text-xs text-slate-400" title={user?.email}>
      Version 0.2 · {status === 'signedIn' ? user?.email : 'mode local'}
    </p>
  )
}

export function AppLayout() {
  const [drawer, setDrawer] = useState(false)
  return (
    <div className="flex min-h-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-nuit p-4 lg:flex">
        <Brand />
        <SideNav />
        <ModeLabel />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-nuit/60" onClick={() => setDrawer(false)} aria-hidden />
          <aside className="relative h-full w-72 bg-nuit p-4">
            <div className="flex items-start justify-between">
              <Brand />
              <button type="button" onClick={() => setDrawer(false)} aria-label="Fermer le menu" className="rounded-lg p-2 text-white hover:bg-white/10">
                <X size={20} />
              </button>
            </div>
            <SideNav onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Ouvrir le menu" className="rounded-lg p-2 text-nuit hover:bg-slate-100 lg:hidden">
            <Menu size={22} />
          </button>
          <GlobalSearch />
          <div className="ml-auto">
            <span className="hidden sm:inline"><SyncIndicator /></span>
            <span className="sm:hidden"><SyncIndicator compact /></span>
          </div>
        </header>
        {import.meta.env.VITE_DEMO === '1' && (
          <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
            Démonstration : données d’exemple, enregistrées uniquement dans votre navigateur. Vous pouvez tout modifier.
          </p>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 lg:pb-10">
          <Suspense fallback={<p className="text-slate-500">Chargement…</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navigation rapide">
        {NAV_ITEMS.filter((i) => i.mobile).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => cn('flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', isActive ? 'text-primaire' : 'text-slate-500')}
          >
            <Icon size={20} aria-hidden />
            {label.replace('Tableau de bord', 'Accueil').replace('Mes dossiers', 'Dossiers')}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
