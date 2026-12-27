import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { announceApplication } from '../notification/partnerMessages.js'
import { ManagerProfile } from './model.js'

const DUPLICATE_KEY_CODE = 11000

export function toProfile(profile) {
  return {
    userId: profile.user.toString(),
    status: profile.status,
    businessName: profile.businessName,
    description: profile.description ?? '',
    contactNumber: profile.contactNumber,
    address: profile.address ?? '',
    image: profile.image ?? null,
    rejectionReason: profile.rejectionReason ?? null,
  }
}

// Only a rejected profile matches the filter. A pending or approved one makes MongoDB try to insert
// a second profile, and the unique index on user refuses it. So two requests at once cannot both win.
export async function applyAsPartner(req, res) {
  const profile = await ManagerProfile.findOneAndUpdate(
    { user: req.user._id, status: 'rejected' },
    { $set: { ...req.valid.body, status: 'pending' }, $unset: { rejectionReason: 1 } },
    { upsert: true, returnDocument: 'after' },
  ).lean().catch((error) => {
    if (error?.code !== DUPLICATE_KEY_CODE) throw error
    throw new AppError(409, 'ALREADY_APPLIED', 'You have already applied. We are reviewing your application.')
  })

  await announceApplication(profile)
  sendSuccess(res, toProfile(profile), { status: 201 })
}

export async function getMyApplication(req, res) {
  const profile = await ManagerProfile.findOne({ user: req.user._id }).lean()
  sendSuccess(res, profile && toProfile(profile))
}

export async function getMyProfile(req, res) {
  const profile = await ManagerProfile.findOne({ user: req.user._id }).lean()
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'This business profile does not exist.')

  sendSuccess(res, toProfile(profile))
}

export async function updateMyProfile(req, res) {
  const profile = await ManagerProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: req.valid.body },
    { returnDocument: 'after' },
  ).lean()
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'This business profile does not exist.')

  sendSuccess(res, toProfile(profile))
}
