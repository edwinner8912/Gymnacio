// "40" → "40 kg", "42.5" → "42,5 kg"
export const fmtKg = (kg) =>
  kg == null ? '—' : `${Number(kg).toLocaleString('es', { maximumFractionDigits: 2 })} kg`

// "2026-12-08" → "8 dic" (y "ayer" / "hoy")
export function shortDate(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.round((today - date) / 86400000)
  if (diff === 0) return 'hoy'
  if (diff === 1) return 'ayer'
  return date.toLocaleDateString('es', { day: 'numeric', month: 'short' }).replace('.', '')
}
