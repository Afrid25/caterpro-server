import { sendSuccess } from '../../utils/sendSuccess.js'
import { SETTINGS_ID, SiteSettings } from './model.js'

/** Only what a visitor may see. Who changed the record stays in the database. */
function toSettings({ phone, email, address, facebook, instagram, x, footerText, aboutIntro }) {
  return { phone, email, address, facebook, instagram, x, footerText, aboutIntro }
}

/** A field that was never saved is missing. The website then shows its own default. */
export async function getSettings(req, res) {
  const settings = await SiteSettings.findById(SETTINGS_ID).lean()
  sendSuccess(res, toSettings(settings ?? {}))
}

export async function updateSettings(req, res) {
  const settings = await SiteSettings.findByIdAndUpdate(
    SETTINGS_ID,
    { $set: { ...req.valid.body, updatedBy: req.user._id } },
    { upsert: true, returnDocument: 'after' },
  ).lean()
  sendSuccess(res, toSettings(settings))
}
