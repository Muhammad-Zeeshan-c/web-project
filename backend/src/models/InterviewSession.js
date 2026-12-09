import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    no: { type: Number, required: true },
    text: { type: String, required: true },
    category: { type: String, required: true },
    topic: { type: String, default: '' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    timeLimitSeconds: { type: Number, min: 30, max: 300, default: 90 },
    isFollowUp: { type: Boolean, default: false },
    rubric: { type: [String], default: [] },
    idealAnswerHint: { type: String, default: '' },
    answerMode: { type: String, enum: ['text', 'voice', null], default: null },
    answerText: { type: String, default: '' },
    skipped: { type: Boolean, default: false },
    answeredAt: { type: Date, default: null },
    score: { type: Number, min: 0, max: 10, default: null },
    dimensionScores: {
      clarity: { type: Number, min: 0, max: 10, default: 0 },
      correctness: { type: Number, min: 0, max: 10, default: 0 },
      completeness: { type: Number, min: 0, max: 10, default: 0 },
      relevance: { type: Number, min: 0, max: 10, default: 0 },
      communication: { type: Number, min: 0, max: 10, default: 0 },
    },
    feedback: { type: String, default: '' },
    strengths: { type: [String], default: [] },
    improvements: { type: [String], default: [] },
    idealAnswer: { type: String, default: '' },
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    analysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResumeAnalysis',
      default: null,
    },
    cvText: {
      type: String,
      required: true,
    },
    jobDescription: {
      type: String,
      default: '',
    },
    position: {
      type: String,
      required: true,
      trim: true,
    },
    mode: {
      type: String,
      enum: ['technical', 'hr', 'both'],
      required: true,
    },
    sessionType: {
      type: String,
      enum: ['standard', 'mock'],
      default: 'standard',
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    tokensCharged: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
      index: true,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    overall: {
      score: { type: Number, min: 0, max: 100, default: null },
      summary: { type: String, default: '' },
      strengths: { type: [String], default: [] },
      weaknesses: { type: [String], default: [] },
      nextSteps: { type: [String], default: [] },
      dimensionAverages: {
        clarity: { type: Number, default: 0 },
        correctness: { type: Number, default: 0 },
        completeness: { type: Number, default: 0 },
        relevance: { type: Number, default: 0 },
        communication: { type: Number, default: 0 },
      },
      categoryAverages: [
        {
          category: { type: String },
          averageScore: { type: Number },
          count: { type: Number },
        },
      ],
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

interviewSessionSchema.index({ userId: 1, createdAt: -1 });

export const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
