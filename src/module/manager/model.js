import mongoose from 'mongoose'

export const PROFILE_STATUSES = ['pending', 'approved', 'rejected']

// One business profile per user. isActive is not copied here: it lives only on the user.
const managerProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  status: { type: String, enum: PROFILE_STATUSES, default: 'pending', index: true },
  businessName: { type: String, required: true },
  description: { type: String, default: '' },
  contactNumber: { type: String, required: true },
  address: { type: String, default: '' },
  image: String,
  rejectionReason: String,
}, { timestamps: true })

export const ManagerProfile = mongoose.model('ManagerProfile', managerProfileSchema)
