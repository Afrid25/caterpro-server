import { env } from '../config/env.js'
import { AppError } from './AppError.js'

const IMGBB_URL = 'https://api.imgbb.com/1/upload'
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

// The key goes in the form, not in the address, so it cannot appear in a log.
async function sendToImgbb(file, type) {
  const form = new FormData()
  form.set('key', env.IMGBB_API_KEY)
  form.set('image', new Blob([file], { type }), 'photo')

  const response = await fetch(IMGBB_URL, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
  })
  const answer = await response.json()
  if (!response.ok || !answer?.data?.url) {
    throw new Error(`ImgBB answered ${response.status}: ${answer?.error?.message ?? 'no message'}`)
  }
  return answer.data.url
}

/** Checks the real type of the file, saves it on ImgBB and gives its address. */
export async function uploadImage(file) {
  const signature = Buffer.isBuffer(file) && SIGNATURES.find(({ matches }) => matches(file))
  if (!signature) {
    throw new AppError(400, 'INVALID_IMAGE', 'This file is not a JPEG, PNG or WebP photo.')
  }
  return sendToImgbb(file, signature.type).catch((cause) => { throw toUploadError(cause) })
}
