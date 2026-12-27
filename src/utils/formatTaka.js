const takaFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** Whole BDT, the same way as the client shows it. */
export function formatTaka(amount) {
  return `৳${takaFormatter.format(amount)}`
}
