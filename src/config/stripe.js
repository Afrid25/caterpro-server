import Stripe from 'stripe'
import { AppError } from '../utils/AppError.js'
import { env } from './env.js'

const TIMEOUT_MS = 10_000
const TEST_KEY = /^(sk|rk)_test_\w+$/
const ANY_KEY = /\b[a-z]{2}_(test|live)_[^\s'"]+/g

function readTestKey(value) {
  const key = value.trim()
  // The name only. A value must never reach a log.
  if (!TEST_KEY.test(key)) {
    throw new Error('STRIPE_SECRET_KEY must be a Stripe test key that starts with rk_test_ or sk_test_')
  }
  return key
}

export const stripe = new Stripe(readTestKey(env.STRIPE_SECRET_KEY), {
  timeout: TIMEOUT_MS,
  maxNetworkRetries: 1,
})

/** Stripe read the request and said no. A 409 only means that the same request is still running. */
export function isRefusedByStripe(error) {
  return error instanceof Stripe.errors.StripeInvalidRequestError && error.statusCode === 400
}

/** Any other failure says nothing about the payment, so the caller must change nothing. */
export function toStripeUnavailable(error) {
  if (error instanceof Stripe.errors.StripeError) {
    // Permission errors name the missing permission here, and may quote a part of the key.
    console.error(`Stripe ${error.type}: ${error.message.replace(ANY_KEY, '[key]')}`)
  }
  const unavailable = new AppError(503, 'PAYMENT_UNAVAILABLE', 'We could not reach the payment service. Please try again soon.')
  // A Stripe error holds the request, so only other errors are passed on to the log.
  if (!(error instanceof Stripe.errors.StripeError)) unavailable.cause = error
  return unavailable
}
