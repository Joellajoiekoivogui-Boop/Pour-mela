import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { ContactType, PaymentMethod } from '../types'

export const CONTACT_TYPE_LABELS: Record<ContactType, string> = {
  client: 'Client',
  fournisseur: 'Fournisseur',
  personnel: 'Personnel',
  autre: 'Autre',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  especes: 'Espèces',
  orange_money: 'Orange Money',
  mobile_money: 'Mobile Money',
  virement: 'Virement bancaire',
  autre: 'Autre',
}

export const FOLDER_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#14213D', '#0EA5E9', '#EC4899']

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return format(parseISO(iso), 'd MMM yyyy', { locale: fr })
}

export function fmtDateTime(iso: string): string {
  return format(parseISO(iso), 'd MMM yyyy à HH:mm', { locale: fr })
}
