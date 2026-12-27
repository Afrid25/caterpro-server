import { sendSuccess } from '../../utils/sendSuccess.js'
import { startCheckout } from './checkout.js'

export async function checkout(req, res) {
  sendSuccess(res, await startCheckout(req.valid.body.bookingId, req.user._id))
}
