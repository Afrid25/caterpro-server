import { env } from './env.js'

// Cloudinary gives one address that holds everything: cloudinary://<key>:<secret>@<cloud name>
function readCloudinaryUrl(value) {
  const url = URL.parse(value)
  if (url?.protocol !== 'cloudinary:' || !url.username || !url.password || !url.hostname) {
    // The name only. The value holds the secret.
    throw new Error('CLOUDINARY_URL is not valid. Copy it again from the Cloudinary dashboard.')
  }
  return { cloudName: url.hostname, credentials: `${url.username}:${url.password}` }
}

const { cloudName, credentials } = readCloudinaryUrl(env.CLOUDINARY_URL)

export const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`
export const UPLOAD_AUTHORIZATION = `Basic ${Buffer.from(credentials).toString('base64')}`

/** Every photo we save has an address that starts with this. */
export const IMAGE_URL_START = `https://res.cloudinary.com/${cloudName}/image/upload/`
