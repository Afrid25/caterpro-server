const BANGLA_ZERO = '০'.charCodeAt(0)

const MULTIPLIERS = [
  [/^(?:k|thousand|ha[jz]ar|হাজার)/i, 1_000],
  [/^(?:lakhs?|lacs?|lak|লাখ|লক্ষ)/i, 100_000],
  [/^(?:crores?|koti|কোটি)/i, 10_000_000],
]
const UNIT = String.raw`(?:k(?![a-z])|thousand|ha[jz]ar|হাজার|lakhs?|lacs?|lak(?![a-z])|লাখ|লক্ষ|crores?|koti|কোটি)`
const NUMBER = String.raw`\d+(?:,\d+)*(?:\.\d+)?`

const CURRENCY_BEFORE = /(?:৳|\b(?:bdt|tk|taka)\b\.?|টাকা)\s*$/i
const CURRENCY_AFTER = /^\s*(?:\/-|৳|(?:bdt|tk|taka)(?![a-z])|টাকা)/i

/** Bangla digits as 0 to 9, so one pattern reads both. */
export function toLatinDigits(text) {
  return text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - BANGLA_ZERO))
}

/** Every number in a text: `40,000 BDT`, `৳40000`, `40k`, `৪০ হাজার`. Give it Latin digits. */
export function readAmounts(text) {
  return [...text.matchAll(new RegExp(`(${NUMBER})(?:\\s*(${UNIT}))?`, 'gi'))].map((match) => {
    const [whole, digits, unit = ''] = match
    const factor = MULTIPLIERS.find(([pattern]) => pattern.test(unit))?.[1] ?? 1
    const before = text.slice(0, match.index)
    const after = text.slice(match.index + whole.length)
    return {
      value: Math.round(Number(digits.replaceAll(',', '')) * factor),
      hasUnit: factor > 1,
      hasCurrency: CURRENCY_BEFORE.test(before) || CURRENCY_AFTER.test(after),
      before,
      after,
    }
  })
}
