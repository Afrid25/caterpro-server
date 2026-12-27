import { Router } from 'express'
import { limitRequests } from '../../middleware/limitRequests.js'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { checkout, getPayment, getSummary, listPayments, verify } from './controller.js'
import {
  allPaymentsSchema,
  checkoutSchema,
  ownPaymentsSchema,
  paymentParamsSchema,
  verifySchema,
} from './validation.js'

const customerOnly = verifyRole('customer')
const managerOnly = verifyRole('manager')
const adminOnly = verifyRole('admin')
// Both ask Stripe, so they share one count.
const limitPayments = limitRequests('payment', 30)

export const paymentRouter = Router()

paymentRouter.use(verifyToken)

paymentRouter.post('/checkout', customerOnly, limitPayments, validate({ body: checkoutSchema }), checkout)
paymentRouter.post('/verify', customerOnly, limitPayments, validate({ body: verifySchema }), verify)

// The fixed paths stay above /:id, or Express would read `mine` as an id.
paymentRouter.get('/mine', customerOnly, validate({ query: ownPaymentsSchema }), listPayments)
paymentRouter.get('/managed', managerOnly, validate({ query: ownPaymentsSchema }), listPayments)
paymentRouter.get('/all', adminOnly, validate({ query: allPaymentsSchema }), listPayments)
paymentRouter.get('/summary', verifyRole('manager', 'admin'), getSummary)
paymentRouter.get('/:id', verifyRole(), validate({ params: paymentParamsSchema }), getPayment)
