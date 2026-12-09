import mongoose from 'mongoose';

export const JOB_STATUSES = Object.freeze([
  'applied',
  'interviewed',
  'offer_received',
  'accepted',
  'rejected',
  'not_interested',
]);

export const WORK_MODES = Object.freeze(['remote', 'onsite', 'hybrid']);

const jobApplicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    position: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'onsite',
    },
    status: {
      type: String,
      enum: JOB_STATUSES,
      default: 'applied',
    },
    dateApplied: {
      type: Date,
      default: Date.now,
    },
    salary: {
      type: String,
      default: '',
      trim: true,
      maxlength: 60,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

jobApplicationSchema.index({ userId: 1, dateApplied: -1, createdAt: -1 });

export const JobApplication = mongoose.model('JobApplication', jobApplicationSchema);
