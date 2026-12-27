// Usage: node scripts/make-admin.js <email>
import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { User } from '../src/module/user/model.js'

async function makeAdmin(email) {
  if (!email) throw new Error('Give the email of a registered user: node scripts/make-admin.js <email>')

  await connectDB()
  const result = await User.updateOne({ email }, { $set: { role: 'admin' } })
  if (result.matchedCount === 0) throw new Error('No user has this email. Register first, then run this again.')
}

try {
  // BetterAuth saves every email in lower case.
  await makeAdmin(process.argv[2]?.trim().toLowerCase())
  console.log('Done. This user is now an admin.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
