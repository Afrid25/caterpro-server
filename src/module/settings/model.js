import mongoose from 'mongoose'

export const SETTINGS_ID = 'site'

// One record only, so its id is fixed. An empty text hides the line on the site.
// No defaults: a field that was never saved stays missing, and the site shows its own value.
const siteSettingsSchema = new mongoose.Schema({
  _id: { type: String, enum: [SETTINGS_ID], default: SETTINGS_ID },
  phone: String,
  email: String,
  address: String,
  facebook: String,
  instagram: String,
  x: String,
  footerText: String,
  aboutIntro: String,
  // The admin of the last change. `updatedAt` holds the time. Empty after the seed script.
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true })

export const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema)
