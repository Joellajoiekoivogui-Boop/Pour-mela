/** Comparaison insensible à la casse, aux accents et aux espaces (utile pour les numéros). */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function matchesText(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = normalize(query)
  if (!q) return true
  const qDigits = q.replace(/\s/g, '')
  return fields.some((f) => {
    if (!f) return false
    const n = normalize(f)
    return n.includes(q) || (/^\+?\d+$/.test(qDigits) && n.replace(/\s/g, '').includes(qDigits))
  })
}
