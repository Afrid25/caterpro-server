import { byId } from '../../utils/byId.js'
import { User } from '../user/model.js'

/** The review as part of its own booking. */
export function toReview({ _id, rating, comment, createdAt }) {
  return { id: _id.toString(), rating, comment, createdAt }
}

/** Reviews for everyone. Only the name and the photo of the customer, never the email. */
export async function toPublicReviews(reviews) {
  const ids = reviews.map(({ customer }) => customer)
  const customers = byId(await User.find({ _id: { $in: ids } }, 'name image').lean())
  return reviews.map((review) => {
    const customer = customers.get(review.customer.toString())
    return {
      ...toReview(review),
      customerName: customer?.name ?? 'CaterPro customer',
      customerImage: customer?.image ?? null,
      packageName: review.packageName,
    }
  })
}
