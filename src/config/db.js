import mongoose from 'mongoose'
import { env } from './env.js'

const SERVER_SELECTION_TIMEOUT_MS = 5000
// Every Vercel instance has its own pool, and they share the connection limit of Atlas.
const MAX_POOL_SIZE = 10

let connecting = null

// Requests that arrive together share one promise. It is cleared when it settles,
// so the next request can try again after a failure.
export function connectDB() {
  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
    return Promise.resolve(mongoose.connection)
  }

  connecting ??= mongoose
    .connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      maxPoolSize: MAX_POOL_SIZE,
      // Not on every cold start of a live function: scripts/build-indexes.js does it once.
      autoIndex: process.env.NODE_ENV !== 'production',
    })
    .then(() => mongoose.connection)
    .finally(() => { connecting = null })

  return connecting
}

export function pingDB() {
  return mongoose.connection.db.admin().ping()
}
