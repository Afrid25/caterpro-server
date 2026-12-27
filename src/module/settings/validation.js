import { z } from 'zod'
import { hasAnyField, phoneField } from '../../utils/fields.js'

const MAX_EMAIL_LENGTH = 254
const MAX_ADDRESS_LENGTH = 200
const MAX_LINK_LENGTH = 200
const MAX_FOOTER_LENGTH = 160
const MAX_ABOUT_LENGTH = 600

// "<" before a letter, "/", "!" or "?" starts a tag. "5 < 10" is still fine.
const HTML_TAG_PATTERN = /<[a-z/!?]/i

/** An empty text clears the field. Anything else must pass `schema`. */
function clearable(schema) {
  return z.string('Enter a text.').trim().pipe(z.union([z.literal(''), schema], {
    error: (issue) => issue.errors?.at(-1)?.[0]?.message,
  }))
}

function plainText(max) {
  return clearable(z
    .string()
    .max(max, `Use at most ${max} characters.`)
    .refine((value) => !HTML_TAG_PATTERN.test(value), 'Use plain text, without HTML tags.'))
}

/** The host must be followed by a slash, so "x.com.example.com" and "x.com@example.com" are refused. */
function socialLink(site, host, subdomains) {
  const pattern = new RegExp(`^https://(?:(?:${subdomains})\\.)?${host.replace('.', '\\.')}/[^\\s<>"'\\\\]+$`, 'i')
  return clearable(z
    .string()
    .max(MAX_LINK_LENGTH, `Use at most ${MAX_LINK_LENGTH} characters.`)
    .regex(pattern, `Enter the full link of your ${site} page. It starts with https://${host}/`))
}

export const updateSettingsSchema = z.strictObject({
  phone: clearable(phoneField),
  email: clearable(z
    .email('Enter a valid email address.')
    .max(MAX_EMAIL_LENGTH, `Use at most ${MAX_EMAIL_LENGTH} characters.`)),
  address: plainText(MAX_ADDRESS_LENGTH),
  facebook: socialLink('Facebook', 'facebook.com', 'www|m'),
  instagram: socialLink('Instagram', 'instagram.com', 'www'),
  x: socialLink('X', 'x.com', 'www'),
  footerText: plainText(MAX_FOOTER_LENGTH),
  aboutIntro: plainText(MAX_ABOUT_LENGTH),
}).partial().refine(hasAnyField, 'Change at least one field.')
