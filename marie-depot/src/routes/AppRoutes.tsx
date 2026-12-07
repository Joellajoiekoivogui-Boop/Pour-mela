import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { NotFound } from '../components/ui/NotFound'
import { RequireAuth } from '../components/auth/RequireAuth'
import { AppLayout } from '../components/layout/AppLayout'
const Login = lazy(() => import('../pages/Auth').then((m) => ({ default: m.Login })))
const Register = lazy(() => import('../pages/Auth').then((m) => ({ default: m.Register })))
const ContactDetails = lazy(() => import('../pages/ContactDetails'))
const Contacts = lazy(() => import('../pages/Contacts'))
const Dashboard = lazy(() => import('../pages/Dashboard'))
const DebtDetails = lazy(() => import('../pages/DebtDetails'))
const DebtNew = lazy(() => import('../pages/DebtNew'))
const Debts = lazy(() => import('../pages/Debts'))
const FolderDetails = lazy(() => import('../pages/FolderDetails'))
const Folders = lazy(() => import('../pages/Folders'))
const Payments = lazy(() => import('../pages/Payments'))
const Reports = lazy(() => import('../pages/Reports'))
const Search = lazy(() => import('../pages/Search'))
const Settings = lazy(() => import('../pages/Settings'))
const Statistics = lazy(() => import('../pages/Statistics'))

const Loading = () => <p className="p-6 text-slate-500">Chargement…</p>

export function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route path="/inscription" element={<Register />} />
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        <Route path="dossiers" element={<Folders />} />
        <Route path="dossiers/:id" element={<FolderDetails />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="contacts/:id" element={<ContactDetails />} />
        <Route path="dettes" element={<Debts />} />
        <Route path="dettes/nouvelle" element={<DebtNew />} />
        <Route path="dettes/:id" element={<DebtDetails />} />
        <Route path="remboursements" element={<Payments />} />
        <Route path="rapports" element={<Reports />} />
        <Route path="statistiques" element={<Statistics />} />
        <Route path="parametres" element={<Settings />} />
        <Route path="recherche" element={<Search />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
