import { AppError } from '../../utils/AppError.js'
import { getDhakaDate } from '../../utils/dates.js'
import { AssistantUsage } from './model.js'

export const DAILY_LIMIT = 20
const DAY_MS = 24 * 60 * 60 * 1000
const DUPLICATE_KEY_CODE = 11000

function toUsage(date, used) {
  const dayStart = new Date(`${date}T00:00:00+06:00`)
  return { used, limit: DAILY_LIMIT, resetsAt: new Date(dayStart.getTime() + DAY_MS) }
}

export async function getUsage(user) {
  const date = getDhakaDate()
  const row = await AssistantUsage.findOne({ user, date }).lean()
  return toUsage(date, row?.count ?? 0)
}

async function countOne(user, date) {
  try {
    return await AssistantUsage.findOneAndUpdate(
      { user, date, count: { $lt: DAILY_LIMIT } },
      { $inc: { count: 1 } },
      { upsert: true, returnDocument: 'after' },
    ).lean()
  } catch (error) {
    if (error?.code !== DUPLICATE_KEY_CODE) throw error
    return null
  }
}

/** Counts one message before it is answered. The check and the count are one atomic step. */
export async function takeMessage(user) {
  const date = getDhakaDate()
  // The first two messages of a day can collide on the insert, so one miss is not the limit yet.
  const row = await countOne(user, date) ?? await countOne(user, date)
  if (!row) {
    throw new AppError(
      429,
      'DAILY_LIMIT',
      `You have used your ${DAILY_LIMIT} messages for today. You can write again after midnight.`,
    )
  }
  return { date, usage: toUsage(date, row.count) }
}

/** For a message that got no answer. `date` is the day it was counted on. */
export async function giveMessageBack(user, date) {
  await AssistantUsage.updateOne({ user, date, count: { $gt: 0 } }, { $inc: { count: -1 } })
}
