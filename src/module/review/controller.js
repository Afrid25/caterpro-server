import mongoose from 'mongoose'
import { AppError } from '../../utils/AppError.js'
import { buildMeta, getSkip } from '../../utils/pagination.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { Booking } from '../booking/model.js'
import { bookingNotFound } from '../booking/service.js'
import { announceReview } from '../notification/bookingMessages.js'
import { toPublicReviews, toReview } from './mapper.js'
import { Review } from './model.js'

const LATEST_COUNT = 6
const NEWEST_FIRST = { createdAt: -1, _id: -1 }
const DUPLICATE_KEY_CODE = 11000

async function findReviewableBooking(id, customer) {
  const booking = await Booking.findOne({ _id: id, customer }).lean()
  if (!booking) throw bookingNotFound()
  if (booking.status !== 'completed' || booking.paymentStatus !== 'paid') {
    throw new AppError(409, 'NOT_REVIEWABLE', 'You can review a booking after the event is completed and paid.')
  }
  return booking
}

export async function createReview(req, res) {
  const { bookingId, rating, comment } = req.valid.body
  const booking = await findReviewableBooking(bookingId, req.user._id)

  const review = await Review.create({
    booking: booking._id,
    customer: booking.customer,
    package: booking.package,
    packageName: booking.packageSnapshot.name,
    rating,
    comment,
  }).catch((error) => {
    if (error?.code !== DUPLICATE_KEY_CODE) throw error
    throw new AppError(409, 'ALREADY_REVIEWED', 'You have already reviewed this booking.')
  })
  await announceReview(booking, review)
  sendSuccess(res, toReview(review), { status: 201 })
}

// The newest, whatever the rating.
export async function listLatestReviews(req, res) {
  const reviews = await Review.find().sort(NEWEST_FIRST).limit(LATEST_COUNT).lean()
  sendSuccess(res, await toPublicReviews(reviews))
}

/** One page of reviews of a package. The average covers all of them, not only this page. */
export async function listPackageReviews(req, res) {
  const { packageId, page, limit } = req.valid.query
  const [reviews, [summary]] = await Promise.all([
    Review.find({ package: packageId }).sort(NEWEST_FIRST).skip(getSkip({ page, limit })).limit(limit).lean(),
    Review.aggregate([
      // An aggregation does not turn text into an id.
      { $match: { package: new mongoose.Types.ObjectId(packageId) } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ])
  sendSuccess(res, await toPublicReviews(reviews), {
    meta: { ...buildMeta({ page, limit }, summary?.count ?? 0), averageRating: summary?.average ?? null },
  })
}
