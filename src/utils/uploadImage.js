import { UPLOAD_AUTHORIZATION, UPLOAD_URL } from '../config/cloudinary.js'
import { AppError } from './AppError.js'

const FOLDER = 'caterpro'
// Larger photos are made smaller before they are saved. Smaller ones keep their size.
const STORED_SIZE = 'c_limit,h_1600,w_1600'
const UPLOAD_TIMEOUT_MS = 20_000

// The first bytes of a file show its real type. The name and Content-Type can lie.
const SIGNATURES = [
  { type: 'image/jpeg', matches: (file) => file.subarray(0, 3).toString('hex') === 'ffd8ff' },
  { type: 'image/png', matches: (file) => file.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' },
  {
    type: 'image/webp',
    matches: (file) => file.toString('latin1', 0, 4) === 'RIFF' && file.toString('latin1', 8, 12) === 'WEBP',
  },
]

function toUploadError(cause) {
  const error = new AppError(503, 'SERVICE_UNAVAILABLE', 'The photo could not be saved right now. Please try again soon.')
  error.cause = cause
  return error
}

async function sendToCloudinary(file, type) {
  const form = new FormData()
  form.set('file', new Blob([file], { type }), 'photo')
  form.set('folder', FOLDER)
  form.set('transformation', STORED_SIZE)

  const response = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: { Authorization: UPLOAD_AUTHORIZATION },
    body: form,
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
  })
  const answer = await response.json()
  if (!response.ok || !answer?.secure_url) {
    throw new Error(`Cloudinary answered ${response.status}: ${answer?.error?.message ?? 'no message'}`)
  }
  return answer.secure_url
}

/** Checks the real type of the file, saves it on Cloudinary and gives its address. */
export async function uploadImage(file) {
  const signature = Buffer.isBuffer(file) && SIGNATURES.find(({ matches }) => matches(file))
  if (!signature) {
    throw new AppError(400, 'INVALID_IMAGE', 'This file is not a JPEG, PNG or WebP photo.')
  }
  return sendToCloudinary(file, signature.type).catch((cause) => { throw toUploadError(cause) })
}
