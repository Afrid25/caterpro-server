import { connectDB } from '../config/db.js'
import { AppError } from '../utils/AppError.js'

export async function databaseMiddleware(req, res, next) {
  try {
    await connectDB()
  } catch (error) {
    const unavailable = new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is not available right now. Please try again soon.')
    unavailable.cause = error
    throw unavailable
  }

  next()
}
