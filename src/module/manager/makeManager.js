import mongoose from 'mongoose'
import { AppError } from '../../utils/AppError.js'
import { hasOpenBookings } from '../booking/openBookings.js'
import { User } from '../user/model.js'
import { ManagerProfile } from './model.js'

/** A customer who could not cancel or pay a booking afterwards keeps their role. */
export async function requireFreeCustomer(user) {
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'No user was found.')
  if (user.role !== 'customer') {
    throw new AppError(409, 'NOT_A_CUSTOMER', 'This user is not a customer, so the role cannot be changed.')
  }
  if (await hasOpenBookings(user._id)) {
    throw new AppError(409, 'HAS_OPEN_BOOKINGS', 'This customer still has open or unpaid bookings.')
  }
}

function stateChanged() {
  return new AppError(409, 'STATE_CHANGED', 'This was changed in the meantime. Reload and try again.')
}

/**
 * The only way to become a manager. The profile and the role change together or not at all.
 * `onlyPending` is for approving an application. Without it a missing profile is created.
 */
export async function makeManager(user, profileData = {}, { onlyPending = false } = {}) {
  await requireFreeCustomer(user)

  return mongoose.connection.withSession((session) => session.withTransaction(async () => {
    const profile = await ManagerProfile.findOneAndUpdate(
      { user: user._id, ...(onlyPending && { status: 'pending' }) },
      { $set: { ...profileData, status: 'approved' }, $unset: { rejectionReason: 1 } },
      { upsert: !onlyPending, returnDocument: 'after', session },
    ).lean()
    if (!profile) throw stateChanged()

    const changed = await User.updateOne({ _id: user._id, role: 'customer' }, { $set: { role: 'manager' } }, { session })
    if (changed.matchedCount === 0) throw stateChanged()

    return profile
  }))
}
