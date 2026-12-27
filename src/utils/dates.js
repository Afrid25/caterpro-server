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

/** The last `count` months in Bangladesh as YYYY-MM, oldest first. The current month is the last one. */
export function getDhakaMonths(count, date = new Date()) {
  const [year, month] = getDhakaDate(date).split('-').map(Number)
  return Array.from({ length: count }, (_, index) => (
    new Date(Date.UTC(year, month - count + index, 1)).toISOString().slice(0, 7)
  ))
}

/** The moment a YYYY-MM month starts in Bangladesh, which has no daylight saving time. */
export function getDhakaMonthStart(month) {
  return new Date(`${month}-01T00:00:00+06:00`)
}

const monthFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short' })

/** A stored YYYY-MM-DD as `12 Feb 2027`, the same way as the client shows it. */
export function formatEventDate(eventDate) {
  const [year, , day] = eventDate.split('-')
  return `${Number(day)} ${monthFormatter.format(new Date(`${eventDate}T00:00:00Z`))} ${year}`
}
