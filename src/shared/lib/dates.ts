export function when(date: string) {
  const d = new Date(date)
  if (Number.isNaN(+d)) return ''
  return (
    d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' · ' +
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  )
}
