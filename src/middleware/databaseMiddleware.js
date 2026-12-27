import { connectDB } from '../config/db.js'

export async function databaseMiddleware(req, res, next) {
  try {
    await connectDB()
  } catch (error) {
    console.error('Database connection failed', error)
    return res.status(503).json({
      success: false,
      error: { code: 'SERVICE_UNAVAILABLE', message: 'The service is not available right now. Please try again soon.' },
    })
  }

  next()
}
