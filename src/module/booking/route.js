import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { requestBooking } from './controller.js'
import { createBookingSchema } from './validation.js'

export const bookingRouter = Router()

bookingRouter.use(verifyToken)

bookingRouter.post('/', verifyRole('customer'), validate({ body: createBookingSchema }), requestBooking)
