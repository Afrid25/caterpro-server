import { User } from '../user/model.js'
import { Notification } from './model.js'

/**
 * Runs the messages of a change that is already saved. `send` starts them and gives one or a list.
 * Await it before the answer: Vercel can stop work that is still running afterwards. One that fails
 * is logged. It never stops the others and never reaches the caller.
 */
export async function announce(name, send) {
  try {
    const results = await Promise.allSettled([await send()].flat())
    results.filter(({ status }) => status === 'rejected').forEach(({ reason }) => {
      console.error(`A message for "${name}" failed`, reason)
    })
  } catch (error) {
    console.error(`The messages for "${name}" failed`, error)
  }
}

/** Saves a notification for one person: `{ user, type, title, message, link }`. */
export function notify(notification) {
  return Notification.create(notification)
}

/** The same notification for every active admin. */
export async function notifyAdmins(notification) {
  const admins = await User.distinct('_id', { role: 'admin', isActive: { $ne: false } })
  await Notification.insertMany(admins.map((user) => ({ ...notification, user })))
}
