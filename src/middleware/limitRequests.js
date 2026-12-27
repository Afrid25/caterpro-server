import mongoose from 'mongoose'
import { AppError } from '../utils/AppError.js'

const WINDOW_SECONDS = 10 * 60
const DUPLICATE_KEY_CODE = 11000

// Counted in the database, because every Vercel function has its own memory.
const requestCountSchema = new mongoose.Schema({
  // `<name>:<user id>:<number of the window>`
  _id: String,
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
})

// MongoDB deletes a row after its window.
requestCountSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const RequestCount = mongoose.model('RequestCount', requestCountSchema)

function addOne(id, expiresAt) {
  return RequestCount.findOneAndUpdate(
    { _id: id },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, returnDocument: 'after' },
  ).lean()
}

/** The first two requests of a window can collide on the insert. The second try finds the row. */
async function countRequest(id, expiresAt) {
  try {
    return await addOne(id, expiresAt)
  } catch (error) {
    if (error?.code !== DUPLICATE_KEY_CODE) throw error
    return addOne(id, expiresAt)
  }
}

/** At most `max` requests per user in 10 minutes. Routes with the same `name` share one count. Runs after verifyRole. */
export function limitRequests(name, max) {
  return async (req, res, next) => {
    const now = Date.now() / 1000
    const window = Math.floor(now / WINDOW_SECONDS)
    const endsAt = (window + 1) * WINDOW_SECONDS

    const { count } = await countRequest(`${name}:${req.user._id}:${window}`, new Date(endsAt * 1000))
    if (count > max) {
      res.set('Retry-After', String(Math.ceil(endsAt - now)))
      throw new AppError(429, 'TOO_MANY_REQUESTS', 'Too many requests. Please wait a few minutes and try again.')
    }
    next()
  }
}
