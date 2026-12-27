import 'dotenv/config'

const REQUIRED_NAMES = ['CLIENT_URL', 'MONGODB_URI', 'CLOUDINARY_URL']
const DEFAULT_PORT = 5000

const missingNames = REQUIRED_NAMES.filter((name) => !process.env[name]?.trim())

if (missingNames.length > 0) {
  // Names only. A value must never reach a log.
  throw new Error(`Missing environment variables: ${missingNames.join(', ')}`)
}

export const env = Object.freeze({
  PORT: process.env.PORT || DEFAULT_PORT,
  CLIENT_URL: process.env.CLIENT_URL,
  MONGODB_URI: process.env.MONGODB_URI,
  CLOUDINARY_URL: process.env.CLOUDINARY_URL,
})
