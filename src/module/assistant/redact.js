// Google may keep what the free tier receives. These never leave the server.
const PRIVATE = [
  /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu,
  // Phone, card and account numbers: 11 digits or more, also in groups or in Bangla.
  /\+?[0-9০-৯](?:[\s-]?[0-9০-৯]){10,}/g,
  /\b(?:cs|pi|ch|re|cus)_\w+/g,
  /\bCP-\d{8}-\w+/gi,
]
const MIN_NAME_LENGTH = 3
const HIDDEN = '[removed]'

/** The text without emails, phone and card numbers, payment ids and the name of the account. */
export function redact(text, accountName = '') {
  const clean = PRIVATE.reduce((rest, pattern) => rest.replace(pattern, HIDDEN), text)
  const name = accountName.trim()
  return name.length < MIN_NAME_LENGTH ? clean : clean.replaceAll(name, HIDDEN)
}
