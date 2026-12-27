import 'dotenv/config'

const REQUIRED_NAMES = ['CLIENT_URL', 'MONGODB_URI', 'CLOUDINARY_URL', 'STRIPE_SECRET_KEY']
const DEFAULT_PORT = 5000

const missingNames = REQUIRED_NAMES.filter((name) => !process.env[name]?.trim())

if (missingNames.length > 0) {
  // Names only. A value must never reach a log.
  throw new Error(`Missing environment variables: ${missingNames.join(', ')}`)
}

// Only the origin. Browsers send it without a slash at the end, and so do the tokens,
// so CORS and the token checks need the same text.
function readOrigin(name) {
  const url = process.env[name].trim()
  if (!/^https?:\/\//.test(url) || !URL.canParse(url)) {
    throw new Error(`${name} must be a full address that starts with http:// or https://`)
  }
  return new URL(url).origin
}

export const env = Object.freeze({
  PORT: process.env.PORT || DEFAULT_PORT,
  CLIENT_URL: readOrigin('CLIENT_URL'),
  MONGODB_URI: process.env.MONGODB_URI,
  CLOUDINARY_URL: process.env.CLOUDINARY_URL,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  // Not required: without them everything works, only the emails are not sent.
  EMAIL_USER: process.env.EMAIL_USER?.trim(),
  // Google shows the password in groups. The spaces are not part of it.
  EMAIL_APP_PASSWORD: process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, ''),
  // Not required either: without them only the assistant is off.
  GEMINI_API_KEY: process.env.GEMINI_API_KEY?.trim(),
  GEMINI_MODEL: process.env.GEMINI_MODEL?.trim(),
})
