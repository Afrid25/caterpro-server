import { createRemoteJWKSet, errors, jwtVerify } from 'jose'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

// Everything else, such as an unreachable key address, is a 503. The token may be fine then.
const TOKEN_ERRORS = [
  errors.JWTClaimValidationFailed,
  errors.JWTExpired,
  errors.JWTInvalid,
  errors.JWSInvalid,
  errors.JWSSignatureVerificationFailed,
  errors.JOSEAlgNotAllowed,
  errors.JOSENotSupported,
  errors.JWKSNoMatchingKey,
]

// Module scope, so the keys stay cached between requests.
const jwks = createRemoteJWKSet(new URL(`${env.CLIENT_URL}/api/auth/jwks`))

function invalidToken() {
  return new AppError(401, 'INVALID_TOKEN', 'Your session is not valid. Please log in again.')
}

function toTokenError(error) {
  if (TOKEN_ERRORS.some((ErrorType) => error instanceof ErrorType)) return invalidToken()

  const unavailable = new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is not available right now. Please try again soon.')
  unavailable.cause = error
  return unavailable
}

async function readUserId(token) {
  const { payload } = await jwtVerify(token, jwks, {
    issuer: env.CLIENT_URL,
    audience: env.CLIENT_URL,
    algorithms: ['EdDSA'],
    requiredClaims: ['sub', 'exp'],
  }).catch((error) => { throw toTokenError(error) })

  if (!mongoose.isObjectIdOrHexString(payload.sub)) throw invalidToken()
  return payload.sub
}

export async function verifyToken(req, res, next) {
  // Every private answer passes here, also a refused one. No browser or proxy may keep it.
  res.set('Cache-Control', 'private, no-store')

  const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1]
  if (!token) throw new AppError(401, 'NO_TOKEN', 'Please log in first.')

  // Only the id. Role and status always come from the database.
  req.auth = { userId: await readUserId(token) }
  next()
}
