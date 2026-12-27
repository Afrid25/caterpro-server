import mongoose from 'mongoose'
import { z } from 'zod'
import { IMAGE_URL_START } from '../config/cloudinary.js'

const PHONE_PATTERN = /^(?:\+?88)?01[3-9]\d{8}$/
const MAX_URL_LENGTH = 300
const MAX_SEARCH_LENGTH = 60

/** Trimmed text with a lower and upper limit. */
export function textField(label, min, max) {
  return z
    .string(`Enter the ${label}.`)
    .trim()
    .min(min, min > 1 ? `Use at least ${min} characters for the ${label}.` : `Enter the ${label}.`)
    .max(max, `Use at most ${max} characters for the ${label}.`)
}

export const phoneField = z
  .string('Enter a phone number.')
  .trim()
  .regex(PHONE_PATTERN, 'Enter a Bangladeshi mobile number, such as 01712345678.')

// Only addresses that our own upload endpoint can give.
export const imageField = z
  .url('Upload a photo first.')
  .max(MAX_URL_LENGTH, 'Upload a photo first.')
  .refine((value) => value.startsWith(IMAGE_URL_START), 'Upload a photo first.')

export const idField = z.string().refine((value) => mongoose.isObjectIdOrHexString(value))

export const searchField = z
  .string()
  .trim()
  .max(MAX_SEARCH_LENGTH, `Search with at most ${MAX_SEARCH_LENGTH} characters.`)
  .default('')

export function hasAnyField(values) {
  return Object.keys(values).length > 0
}
