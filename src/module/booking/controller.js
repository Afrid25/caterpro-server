import { sendSuccess } from '../../utils/sendSuccess.js'
import { toBooking } from './mapper.js'
import { createBooking } from './service.js'

export async function requestBooking(req, res) {
  const { booking, isNew } = await createBooking(req.user._id, req.valid.body)
  sendSuccess(res, await toBooking(booking), { status: isNew ? 201 : 200 })
}
