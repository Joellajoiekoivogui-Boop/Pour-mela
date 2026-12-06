import { BarChart3, FileText, FolderOpen, HandCoins, LayoutDashboard, ReceiptText, Settings, Users, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  mobile?: boolean
}

/** Menu latéral (§9.2). `mobile` = présent dans la barre du bas sur téléphone. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, mobile: true },
  { to: '/dossiers', label: 'Mes dossiers', icon: FolderOpen, mobile: true },
  { to: '/contacts', label: 'Contacts', icon: Users, mobile: true },
  { to: '/dettes', label: 'Dettes', icon: ReceiptText, mobile: true },
  { to: '/remboursements', label: 'Remboursements', icon: HandCoins },
  { to: '/rapports', label: 'Rapports', icon: FileText },
  { to: '/statistiques', label: 'Statistiques', icon: BarChart3 },
  { to: '/parametres', label: 'Paramètres', icon: Settings },
]
