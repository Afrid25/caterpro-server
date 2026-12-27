// Usage: node scripts/seed-settings.js <path to src/config/site.js of the client>
// Fills the site settings once from the values of the client. A saved record is never changed.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { SETTINGS_ID, SiteSettings } from '../src/module/settings/model.js'
import { updateSettingsSchema } from '../src/module/settings/validation.js'

async function readDefaults(path) {
  if (!path) throw new Error('Usage: node scripts/seed-settings.js <path to site.js of the client>')
  const { siteConfig } = await import(pathToFileURL(resolve(path)).href)
  return updateSettingsSchema.parse(siteConfig.settings)
}

try {
  const defaults = await readDefaults(process.argv[2])
  await connectDB()
  const { upsertedCount } = await SiteSettings.updateOne(
    { _id: SETTINGS_ID },
    { $setOnInsert: defaults },
    { upsert: true },
  )
  console.log(upsertedCount === 1 ? 'Site settings: added' : 'Site settings: already there, not changed')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
