import { sendSuccess } from '../../utils/sendSuccess.js'

function toUser(user) {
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
