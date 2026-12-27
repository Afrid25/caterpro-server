import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import {
  accept,
  cancel,
  getBooking,
  listAllBookings,
  listManagedBookings,
  listMyBookings,
  reject,
  requestBooking,
} from './controller.js'
import {
  allBookingsSchema,
  bookingParamsSchema,
  createBookingSchema,
  managedBookingsSchema,
  myBookingsSchema,
  rejectBookingSchema,
} from './validation.js'

const customerOnly = verifyRole('customer')
const managerOnly = verifyRole('manager')
const adminOnly = verifyRole('admin')

export const bookingRouter = Router()

bookingRouter.use(verifyToken)

bookingRouter.post('/', customerOnly, validate({ body: createBookingSchema }), requestBooking)

// The fixed paths stay above /:id, or Express would read `mine` as an id.
bookingRouter.get('/mine', customerOnly, validate({ query: myBookingsSchema }), listMyBookings)
bookingRouter.get('/managed', managerOnly, validate({ query: managedBookingsSchema }), listManagedBookings)
bookingRouter.get('/all', adminOnly, validate({ query: allBookingsSchema }), listAllBookings)

bookingRouter.get('/:id', verifyRole(), validate({ params: bookingParamsSchema }), getBooking)
bookingRouter.patch('/:id/cancel', customerOnly, validate({ params: bookingParamsSchema }), cancel)
bookingRouter.patch('/:id/accept', managerOnly, validate({ params: bookingParamsSchema }), accept)
bookingRouter.patch(
  '/:id/reject',
  managerOnly,
  validate({ params: bookingParamsSchema, body: rejectBookingSchema }),
  reject,
)
