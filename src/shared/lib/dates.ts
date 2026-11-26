// Formats a date like "Nov 27 · 3:05 PM".
export function when(date: string) {
  const parsed = new Date(date)
  if (Number.isNaN(+parsed)) return ''
  return (
    parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' · ' +
    parsed.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  )
}
