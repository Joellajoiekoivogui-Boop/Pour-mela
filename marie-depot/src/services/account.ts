/**
 * Échanges avec le serveur liés au compte : appareils et profil.
 * (La synchronisation générale des dettes et paiements arrive en phase 5.)
 */
import type { Profile } from '../types'
import { getProfile, saveProfile } from './repository'
import { supabase } from './supabase'

const DEVICE_KEY = 'marie-depot:device-id'

export interface Device {
  id: string
  device_name: string
  platform: 'web' | 'android' | 'ios'
  last_sync_at: string | null
  created_at: string
}

export function localDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

function describeDevice(): string {
  const ua = navigator.userAgent
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Appareil'
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Navigateur'
  return `${browser} sur ${os}`
}

/** Enregistre cet appareil pour l'utilisateur connecté (idempotent). */
export async function registerDevice(ownerId: string): Promise<void> {
  if (!supabase) return
  const { error } = await supabase
    .from('devices')
    .upsert({ id: localDeviceId(), owner_id: ownerId, device_name: describeDevice(), platform: 'web' }, { onConflict: 'id' })
  if (error) throw error
}

export async function listDevices(): Promise<Device[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('devices').select('id, device_name, platform, last_sync_at, created_at').order('created_at')
  if (error) throw error
  return data as Device[]
}

const PROFILE_FIELDS = 'full_name, email, phone, business_name, business_logo, business_address, receipt_footer, thank_you_text'
type ProfileFields = Omit<Profile, 'id' | 'created_at' | 'updated_at'>

/** Récupère le profil serveur et le copie sur l'appareil s'il est plus récent. */
export async function pullProfile(): Promise<void> {
  if (!supabase) return
  const { data, error } = await supabase.from('profiles').select(`${PROFILE_FIELDS}, updated_at`).maybeSingle()
  if (error) throw error
  if (!data) return
  const local = await getProfile()
  if (data.updated_at > local.updated_at) {
    const { updated_at: _u, ...fields } = data as ProfileFields & { updated_at: string }
    await saveProfile(fields)
  }
}

export async function pushProfile(ownerId: string, fields: ProfileFields): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('profiles').update(fields).eq('id', ownerId)
  if (error) throw error
}
