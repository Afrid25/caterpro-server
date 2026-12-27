import { sendSuccess } from '../../utils/sendSuccess.js'
import { readerFilter } from '../booking/queries.js'
import { startCheckout } from './checkout.js'
import { toPayment } from './mapper.js'
import { Payment } from './model.js'
import { refreshPending, verifyPayment } from './recheck.js'
import { refreshRefund } from './refund.js'
import { paymentNotFound } from './service.js'

export async function checkout(req, res) {
  sendSuccess(res, await startCheckout(req.valid.body.bookingId, req.user._id))
}

export async function verify(req, res) {
  const payment = await toPayment(await verifyPayment(req.valid.body.sessionId, req.user._id))
  sendSuccess(res, { status: payment.status, bookingId: payment.bookingId, payment })
}

// The reader is part of the filter, so a payment of someone else looks like a missing one.
export async function getPayment(req, res) {
  const payment = await Payment.findOne({ ...readerFilter(req.user), _id: req.valid.params.id }).lean()
  if (!payment) throw paymentNotFound()

  const fresh = await refreshPending(payment)
  sendSuccess(res, await toPayment(req.user.role === 'admin' ? await refreshRefund(fresh) : fresh))
}
