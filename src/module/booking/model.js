import mongoose from 'mongoose'

export const EVENT_TYPES = ['Wedding', 'Corporate', 'Birthday', 'Outdoor', 'Family', 'Other']
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded']

/** Accepted by the manager and not finished yet. */
export const ACTIVE_STATUSES = ['confirmed', 'preparation', 'in_progress']
/** Not finished yet. A booking in any other state can never change again. */
export const OPEN_STATUSES = ['pending', ...ACTIVE_STATUSES]
/** Accepted by the manager, finished or not. */
export const ACCEPTED_STATUSES = [...ACTIVE_STATUSES, 'completed']
export const CLOSED_STATUSES = ['rejected', 'cancelled']
export const BOOKING_STATUSES = [...OPEN_STATUSES, 'completed', ...CLOSED_STATUSES]

/** Payment states of a completed booking that still has to be paid. */
export const UNPAID_STATUSES = ['pending', 'failed']

const { ObjectId } = mongoose.Schema.Types

// A copy of the package. Later edits of the package never reach a booking.
const snapshotSchema = new mongoose.Schema({
  name: { type: String, required: true },
  image: String,
  categoryName: String,
  menuItems: [new mongoose.Schema({
    name: String,
    description: String,
    foodCategory: String,
    image: String,
  })],
}, { _id: false })

const historySchema = new mongoose.Schema({
  status: { type: String, enum: BOOKING_STATUSES, required: true },
  at: { type: Date, required: true },
  by: { type: ObjectId, required: true },
}, { _id: false })

const issueSchema = new mongoose.Schema({
  message: { type: String, required: true },
  status: { type: String, enum: ['open', 'resolved'], default: 'open' },
  note: { type: String, default: '' },
  createdAt: { type: Date, required: true },
  resolvedAt: Date,
})

const bookingSchema = new mongoose.Schema({
  // Made by the form. The unique index below turns a double click into one booking.
  requestId: { type: String, required: true },
  customer: { type: ObjectId, required: true },
  manager: { type: ObjectId, required: true },
  package: { type: ObjectId, required: true },
  packageSnapshot: { type: snapshotSchema, required: true },
  eventType: { type: String, enum: EVENT_TYPES, required: true },
  // YYYY-MM-DD in Bangladesh. A Date could move by a day between time zones.
  eventDate: { type: String, required: true },
  location: { type: String, required: true },
  guests: { type: Number, required: true },
  specialRequirements: { type: String, default: '' },
  // Whole BDT, worked out by the server.
  pricePerPerson: { type: Number, required: true },
  total: { type: Number, required: true },
  status: { type: String, enum: BOOKING_STATUSES, default: 'pending' },
  paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
  rejectionReason: String,
  statusHistory: { type: [historySchema], required: true },
  issues: [issueSchema],
  // A label for admins. It changes neither the state nor the payment.
  isFraudulent: { type: Boolean, default: false },
  fraudNote: { type: String, default: '' },
}, { timestamps: true })

bookingSchema.index({ customer: 1, requestId: 1 }, { unique: true })
bookingSchema.index({ customer: 1, createdAt: -1 })
bookingSchema.index({ manager: 1, status: 1, eventDate: 1 })
bookingSchema.index({ package: 1 })

export const Booking = mongoose.model('Booking', bookingSchema)
