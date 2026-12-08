import mongoose from 'mongoose';

const askedQuestionEntrySchema = new mongoose.Schema(
  {
    normalizedText: { type: String, required: true },
    hash: { type: String, required: true },
    category: { type: String, default: '' },
    topic: { type: String, default: '' },
    score: { type: Number, default: null },
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const topicScoreSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true },
    avgScore: { type: Number, required: true },
    attempts: { type: Number, default: 1 },
  },
  { _id: false }
);

const userMemorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    askedQuestions: {
      type: [askedQuestionEntrySchema],
      default: [],
    },
    weakTopics: {
      type: [topicScoreSchema],
      default: [],
    },
    strongTopics: {
      type: [topicScoreSchema],
      default: [],
    },
    rolesPracticed: {
      type: [String],
      default: [],
    },
    feedbackThemes: {
      type: [String],
      default: [],
    },
    memorySummary: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export const UserMemory = mongoose.model('UserMemory', userMemorySchema);
