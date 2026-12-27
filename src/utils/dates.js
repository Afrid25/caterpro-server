const dhakaFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Dhaka',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

// Built from parts, because the order of a formatted date depends on the locale.
export function getDhakaDate(date = new Date()) {
  const parts = Object.fromEntries(
    dhakaFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}
