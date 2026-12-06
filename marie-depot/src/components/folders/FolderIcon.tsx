import { Briefcase, Folder, Package, Store, Truck, User, Users, UtensilsCrossed, type LucideProps } from 'lucide-react'

export const FOLDER_ICONS = {
  folder: Folder,
  store: Store,
  package: Package,
  restaurant: UtensilsCrossed,
  truck: Truck,
  users: Users,
  user: User,
  briefcase: Briefcase,
}

export function FolderIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = FOLDER_ICONS[name as keyof typeof FOLDER_ICONS] ?? Folder
  return <Icon aria-hidden {...props} />
}
