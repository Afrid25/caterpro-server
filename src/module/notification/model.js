import mongoose from 'mongoose'

const { ObjectId } = mongoose.Schema.Types

const notificationSchema = new mongoose.Schema({
  user: { type: ObjectId, required: true },
  type: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  // A path inside the client, such as /dashboard/customer/bookings/<id>.
  link: { type: String, required: true },
  isRead: { type: Boolean, default: false },
}, { timestamps: { createdAt: true, updatedAt: false } })

notificationSchema.index({ user: 1, createdAt: -1 })
notificationSchema.index({ user: 1, isRead: 1 })

export const Notification = mongoose.model('Notification', notificationSchema)
