import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import {
  accept,
  cancel,
  downloadPdf,
  flagFraud,
  getBooking,
  listAllBookings,
  listManagedBookings,
  listMonthEvents,
  listMyBookings,
  progress,
  reject,
  reportIssue,
  requestBooking,
  resolve,
} from './controller.js'
import {
  allBookingsSchema,
  bookingParamsSchema,
  calendarSchema,
  createBookingSchema,
  fraudSchema,
  issueParamsSchema,
  issueSchema,
  managedBookingsSchema,
  myBookingsSchema,
  progressSchema,
  rejectBookingSchema,
  resolveIssueSchema,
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
bookingRouter.get('/calendar', managerOnly, validate({ query: calendarSchema }), listMonthEvents)
bookingRouter.get('/all', adminOnly, validate({ query: allBookingsSchema }), listAllBookings)

bookingRouter.get('/:id', verifyRole(), validate({ params: bookingParamsSchema }), getBooking)
bookingRouter.get('/:id/pdf', verifyRole(), validate({ params: bookingParamsSchema }), downloadPdf)
bookingRouter.patch('/:id/cancel', customerOnly, validate({ params: bookingParamsSchema }), cancel)
bookingRouter.patch('/:id/accept', managerOnly, validate({ params: bookingParamsSchema }), accept)
bookingRouter.patch(
  '/:id/reject',
  managerOnly,
  validate({ params: bookingParamsSchema, body: rejectBookingSchema }),
  reject,
)
bookingRouter.patch(
  '/:id/progress',
  managerOnly,
  validate({ params: bookingParamsSchema, body: progressSchema }),
  progress,
)

bookingRouter.post(
  '/:id/issues',
  customerOnly,
  validate({ params: bookingParamsSchema, body: issueSchema }),
  reportIssue,
)
bookingRouter.patch(
  '/:id/issues/:issueId/resolve',
  adminOnly,
  validate({ params: issueParamsSchema, body: resolveIssueSchema }),
  resolve,
)
bookingRouter.patch(
  '/:id/fraud',
  adminOnly,
  validate({ params: bookingParamsSchema, body: fraudSchema }),
  flagFraud,
)
