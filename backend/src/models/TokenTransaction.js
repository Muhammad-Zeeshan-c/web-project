import mongoose from 'mongoose';

const tokenTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['signup_bonus', 'analysis', 'interview', 'cover_letter', 'refund'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    refId: {
      type: String,
      default: null,
    },
    note: {
      type: String,
      default: '',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

tokenTransactionSchema.index({ userId: 1, createdAt: -1 });

export const TokenTransaction = mongoose.model('TokenTransaction', tokenTransactionSchema);
