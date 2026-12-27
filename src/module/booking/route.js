import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import {
  getBooking,
  listAllBookings,
  listManagedBookings,
  listMyBookings,
  requestBooking,
} from './controller.js'
import {
  allBookingsSchema,
  bookingParamsSchema,
  createBookingSchema,
  managedBookingsSchema,
  myBookingsSchema,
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
