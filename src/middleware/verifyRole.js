import { User } from '../module/user/model.js'
import { AppError } from '../utils/AppError.js'

async function findCaller(req) {
  const user = await User.findById(req.auth.userId).lean()
  if (!user) throw new AppError(401, 'INVALID_TOKEN', 'Your session is not valid. Please log in again.')
  return user
}

// No active check, so a deactivated user can still see why they are blocked.
export async function loadUser(req, res, next) {
  req.user = await findCaller(req)
  next()
}

// Runs after verifyToken. No roles means any active user.
export function verifyRole(...roles) {
  return async (req, res, next) => {
    const user = await findCaller(req)

    if (user.isActive === false) {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is not active. Please contact CaterPro.')
    }
    if (roles.length > 0 && !roles.includes(user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this.')
    }

    req.user = user
    next()
  }
}
