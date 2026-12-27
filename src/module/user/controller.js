import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { uploadImage } from '../../utils/uploadImage.js'
import { User } from './model.js'

export function toUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    phone: user.phone ?? null,
    address: user.address ?? null,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  }
}

export function getMe(req, res) {
  sendSuccess(res, toUser(req.user))
}

export async function updateMe(req, res) {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: req.valid.body },
    { returnDocument: 'after' },
  ).lean()
  if (!user) throw new AppError(404, 'NOT_FOUND', 'This user does not exist.')

  sendSuccess(res, toUser(user))
}

export async function uploadMyImage(req, res) {
  sendSuccess(res, { url: await uploadImage(req.body) }, { status: 201 })
}
