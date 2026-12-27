import mongoose from 'mongoose'

const { ObjectId } = mongoose.Schema.Types

const reviewSchema = new mongoose.Schema({
  // The unique index allows one review for each booking, also when two requests arrive together.
  booking: { type: ObjectId, required: true, unique: true },
  customer: { type: ObjectId, required: true },
  package: { type: ObjectId, required: true },
  // From the booking, so a later rename does not change an old review.
  packageName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
}, { timestamps: true })

reviewSchema.index({ package: 1, createdAt: -1 })
reviewSchema.index({ createdAt: -1 })

export const Review = mongoose.model('Review', reviewSchema)
