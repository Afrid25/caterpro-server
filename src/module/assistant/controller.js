import { sendSuccess } from '../../utils/sendSuccess.js'
import { answerMessage } from './service.js'
import { getUsage } from './usage.js'

export async function readUsage(req, res) {
  sendSuccess(res, await getUsage(req.user._id))
}

export async function sendMessage(req, res) {
  sendSuccess(res, await answerMessage(req.user, req.valid.body))
}
