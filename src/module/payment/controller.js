import { sendSuccess } from '../../utils/sendSuccess.js'
import { startCheckout } from './checkout.js'
import { toPayment } from './mapper.js'
import { verifyPayment } from './recheck.js'

export async function checkout(req, res) {
  sendSuccess(res, await startCheckout(req.valid.body.bookingId, req.user._id))
}

export async function verify(req, res) {
  const payment = await toPayment(await verifyPayment(req.valid.body.sessionId, req.user._id))
  sendSuccess(res, { status: payment.status, bookingId: payment.bookingId, payment })
}
