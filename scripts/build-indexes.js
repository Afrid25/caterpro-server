// Usage: node scripts/build-indexes.js
// Run it once for a new database, and again after an index is added. It never removes one.
import mongoose from 'mongoose'
import '../src/app.js'
import { connectDB } from '../src/config/db.js'

// BetterAuth owns the user collection and builds its indexes itself.
const models = Object.values(mongoose.models).filter((model) => model.schema.get('autoIndex') !== false)

try {
  await connectDB()
  for (const model of models) {
    await model.createIndexes()
    const { toCreate } = await model.diffIndexes()
    if (toCreate.length > 0) throw new Error(`${model.modelName}: ${toCreate.length} indexes are missing`)
    console.log(`${model.modelName}: ready`)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
