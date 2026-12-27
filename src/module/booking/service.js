import { AppError } from '../../utils/AppError.js'
import { getDhakaDate } from '../../utils/dates.js'
import { Category } from '../category/model.js'
import { Package } from '../package/model.js'
import { publicPackageFilter } from '../package/queries.js'
import { Booking } from './model.js'

const DUPLICATE_KEY_CODE = 11000
// Why these limits: docs, payment rules. Online payment has to work for every booking.
const MIN_TOTAL = 100
const MAX_TOTAL = 9_999_999

function getGuestsError({ guests, minGuests, total }) {
  if (guests < minGuests) return `This package starts from ${minGuests} guests.`
  if (total > MAX_TOTAL) {
    return 'Online payment allows at most ৳9,999,999 for one booking. Reduce the guests or choose another package.'
  }
  if (total < MIN_TOTAL) return `The total must be at least ৳${MIN_TOTAL}. Add more guests.`
  return ''
}

function checkRequest({ eventDate, ...amounts }) {
  const guestsError = getGuestsError(amounts)
  const fields = {
    // Both are YYYY-MM-DD, so comparing the text compares the days.
    ...(eventDate <= getDhakaDate() && { eventDate: 'Choose a date after today.' }),
    ...(guestsError && { guests: guestsError }),
  }
  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields)
  }
}

async function findBookablePackage(id) {
  const item = await Package.findOne({ ...await publicPackageFilter(), _id: id }).lean()
  if (!item) throw new AppError(404, 'NOT_FOUND', 'This package does not exist.')
  if (!item.isAvailable) {
    throw new AppError(409, 'PACKAGE_UNAVAILABLE', 'This package is currently unavailable. Please choose another one.')
  }
  return item
}

async function toSnapshot({ name, images, category, menuItems }) {
  const found = await Category.findById(category, 'name').lean()
  return { name, image: images[0], categoryName: found?.name, menuItems }
}

export function bookingNotFound() {
  return new AppError(404, 'NOT_FOUND', 'This booking does not exist.')
}

/** Saves a request. `isNew` is false when this `requestId` was already saved, such as by a double click. */
export async function createBooking(customerId, { packageId, ...details }) {
  const sameRequest = { customer: customerId, requestId: details.requestId }
  const earlier = await Booking.findOne(sameRequest).lean()
  if (earlier) return { booking: earlier, isNew: false }

  const item = await findBookablePackage(packageId)
  const { pricePerPerson, minGuests } = item
  const total = pricePerPerson * details.guests
  checkRequest({ ...details, minGuests, total })

  try {
    const booking = await Booking.create({
      ...details,
      customer: customerId,
      manager: item.manager,
      package: item._id,
      packageSnapshot: await toSnapshot(item),
      pricePerPerson,
      total,
      statusHistory: [{ status: 'pending', at: new Date(), by: customerId }],
    })
    return { booking: booking.toObject(), isNew: true }
  } catch (error) {
    if (error?.code !== DUPLICATE_KEY_CODE) throw error
    return { booking: await Booking.findOne(sameRequest).lean(), isNew: false }
  }
}
