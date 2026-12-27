import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { Notification } from './model.js'

const LATEST_COUNT = 20

function toNotification({ _id, type, title, message, link, isRead, createdAt }) {
  return { id: _id.toString(), type, title, message, link, isRead, createdAt }
}

export async function listNotifications(req, res) {
  const user = req.user._id
  const [latest, unreadCount] = await Promise.all([
    Notification.find({ user }).sort({ createdAt: -1, _id: -1 }).limit(LATEST_COUNT).lean(),
    Notification.countDocuments({ user, isRead: false }),
  ])
  sendSuccess(res, latest.map(toNotification), { meta: { unreadCount } })
}

export async function readAllNotifications(req, res) {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } })
  sendSuccess(res, { unreadCount: 0 })
}

// The reader is part of the filter, so a notification of someone else looks like a missing one.
export async function readNotification(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.valid.params.id, user: req.user._id },
    { $set: { isRead: true } },
    { returnDocument: 'after' },
  ).lean()
  if (!notification) throw new AppError(404, 'NOT_FOUND', 'This notification does not exist.')
  sendSuccess(res, toNotification(notification))
}
