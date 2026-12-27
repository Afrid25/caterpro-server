import mongoose from 'mongoose'
import { AppError } from '../utils/AppError.js'

const DUPLICATE_KEY_CODE = 11000
const DATABASE_DOWN_ERRORS = [
  mongoose.Error.MongooseServerSelectionError,
  mongoose.mongo.MongoServerSelectionError,
  mongoose.mongo.MongoNetworkError,
  mongoose.mongo.MongoNotConnectedError,
]

function isInvalidId(error) {
  return error instanceof mongoose.Error.CastError && error.kind === 'ObjectId'
}

function isDatabaseDown(error) {
  return DATABASE_DOWN_ERRORS.some((ErrorType) => error instanceof ErrorType)
}

function isBadRequest(error) {
  return error?.status >= 400 && error.status < 500
}

function toAppError(error) {
  if (error instanceof AppError) return error
  if (isInvalidId(error)) return new AppError(400, 'INVALID_ID', 'This link or ID is not valid.')
  if (error?.code === DUPLICATE_KEY_CODE) {
    return new AppError(409, 'DUPLICATE_VALUE', 'This record already exists.')
  }
  if (error?.type === 'entity.too.large') {
    return new AppError(413, 'FILE_TOO_LARGE', 'The request is too large.')
  }
  if (isDatabaseDown(error)) {
    return new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is not available right now. Please try again soon.')
  }
  // Broken JSON or a broken address, reported by Express itself.
  if (isBadRequest(error)) {
    return new AppError(400, 'VALIDATION_ERROR', 'The request could not be read.')
  }
  return new AppError(500, 'SERVER_ERROR', 'Something went wrong. Please try again.')
}

export function notFoundHandler(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'This address does not exist.'))
}

// Express knows an error handler by its four parameters, so next must stay.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  const { status, code, message, fields } = toAppError(error)

  if (status >= 500) {
    const original = error?.cause ?? error
    console.error(`${req.method} ${req.path} -> ${status}`, original?.stack ?? original)
  }

  res.status(status).json({ success: false, error: { code, message, ...(fields && { fields }) } })
}
