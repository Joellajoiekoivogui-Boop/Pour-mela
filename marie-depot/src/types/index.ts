/**
 * Types métier de Marie Dépôt.
 * Les noms de champs suivent la structure PostgreSQL du cahier des charges (§7)
 * pour faciliter la synchronisation avec Supabase (phase 3/5).
 * Tous les montants sont des entiers en GNF (RG14).
 */

export type ISODate = string // "2026-12-06"
export type ISODateTime = string // "2026-12-06T10:00:00.000Z"

export interface Profile {
  id: string
  full_name: string
  email: string
  phone: string
  business_name: string
  business_logo: string // data URL en local, URL Storage plus tard
  business_address: string
  receipt_footer: string
  thank_you_text: string
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface Folder {
  id: string
  owner_id: string
  name: string
  description: string
  color: string
  icon: string
  is_archived: boolean
  created_at: ISODateTime
  updated_at: ISODateTime
}

export const CONTACT_TYPES = ['client', 'fournisseur', 'personnel', 'autre'] as const
export type ContactType = (typeof CONTACT_TYPES)[number]

export interface Contact {
  id: string
  owner_id: string
  folder_id: string
  full_name: string
  phone: string
  address: string
  photo_url: string
  contact_type: ContactType
  notes: string
  is_archived: boolean
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface Debt {
  id: string
  owner_id: string
  folder_id: string
  contact_id: string
  reference: string
  description: string
  /** Somme des articles, figée à la création. */
  total_amount: number
  due_date: ISODate | null
  notes: string
  /** Renseigné si la dette est annulée (avec justification). */
  cancelled_at: ISODateTime | null
  cancel_reason: string
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface DebtItem {
  id: string
  debt_id: string
  description: string
  quantity: number
  unit_price: number
  line_total: number
  created_at: ISODateTime
}

export const PAYMENT_METHODS = ['especes', 'orange_money', 'mobile_money', 'virement', 'autre'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export type PaymentKind = 'acompte' | 'remboursement'

/** Un paiement est un événement immuable : il n'est jamais modifié ni supprimé. */
export interface Payment {
  id: string
  owner_id: string
  debt_id: string
  kind: PaymentKind
  amount: number
  payment_method: PaymentMethod
  reference: string
  comment: string
  paid_at: ISODateTime
  created_at: ISODateTime
}

export type DebtEventType =
  | 'debt_created'
  | 'payment_added'
  | 'payment_reversed'
  | 'debt_updated'
  | 'debt_cancelled'

export interface DebtEvent {
  id: string
  owner_id: string
  debt_id: string
  event_type: DebtEventType
  amount: number
  description: string
  /** Pour une annulation de paiement : id du paiement annulé. */
  related_event_id: string | null
  created_at: ISODateTime
}

export type DebtStatus = 'non_payee' | 'partielle' | 'payee' | 'en_retard' | 'annulee'

/**
 * pending : à envoyer ; synced : accepté par le serveur ; error : refusé (conflit à résoudre) ;
 * rejected : refus accepté par l'utilisateur (conservé localement, jamais renvoyé).
 */
export type SyncStatus = 'pending' | 'synced' | 'error' | 'rejected'

export interface SyncOperation {
  id: string
  /** Identifiant d'idempotence envoyé au serveur. */
  operation_id: string
  /** Ordre strict de création (plusieurs opérations peuvent avoir la même milliseconde). */
  seq: number
  owner_id: string
  entity_type: string
  entity_id: string
  operation_type: 'insert' | 'update'
  payload: unknown
  status: SyncStatus
  retry_count: number
  created_at: ISODateTime
  synced_at: ISODateTime | null
  /** Motif du dernier refus du serveur. */
  last_error?: string
}
