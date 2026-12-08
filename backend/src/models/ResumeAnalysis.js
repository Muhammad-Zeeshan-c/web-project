import mongoose from 'mongoose';

const resumeAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    parsedText: {
      type: String,
      required: true,
    },
    jobDescription: {
      type: String,
      default: '',
    },
    tokensCharged: {
      type: Number,
      required: true,
    },
    result: {
      atsScore: { type: Number, required: true, min: 0, max: 100 },
      summary: { type: String, required: true },
      detectedRole: { type: String, default: '' },
      detectedSkills: [{ type: String }],
      strongPoints: [{ type: String }],
      missingKeywords: [
        {
          keyword: { type: String, required: true },
          priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
          context: { type: String, default: '' },
        },
      ],
      formattingIssues: [
        {
          severity: { type: String, enum: ['error', 'warning', 'info'], default: 'warning' },
          title: { type: String, required: true },
          description: { type: String, required: true },
          section: { type: String, default: 'General' },
        },
      ],
      complianceIssues: [
        {
          severity: { type: String, enum: ['error', 'warning', 'info'], default: 'warning' },
          title: { type: String, required: true },
          description: { type: String, required: true },
        },
      ],
      improvements: [
        {
          priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
          title: { type: String, required: true },
          action: { type: String, required: true },
        },
      ],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

resumeAnalysisSchema.index({ userId: 1, createdAt: -1 });

export const ResumeAnalysis = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
