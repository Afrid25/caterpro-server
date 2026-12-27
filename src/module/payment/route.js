import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { checkout, getPayment, verify } from './controller.js'
import { checkoutSchema, paymentParamsSchema, verifySchema } from './validation.js'

const customerOnly = verifyRole('customer')

export const paymentRouter = Router()

paymentRouter.use(verifyToken)

paymentRouter.post('/checkout', customerOnly, validate({ body: checkoutSchema }), checkout)
paymentRouter.post('/verify', customerOnly, validate({ body: verifySchema }), verify)

paymentRouter.get('/:id', verifyRole(), validate({ params: paymentParamsSchema }), getPayment)
