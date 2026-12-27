import mongoose from 'mongoose'

const usageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  // YYYY-MM-DD in Bangladesh, so a new day starts at midnight there.
  date: { type: String, required: true },
  count: { type: Number, required: true },
})

// The daily limit depends on this index: at the limit, the upsert of `takeMessage` hits it.
usageSchema.index({ user: 1, date: 1 }, { unique: true })

export const AssistantUsage = mongoose.model('AssistantUsage', usageSchema)
