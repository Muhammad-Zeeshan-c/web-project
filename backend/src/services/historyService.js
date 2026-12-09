import { InterviewSession } from '../models/InterviewSession.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';

export const getUserHistory = async ({ userId, page = 1, limit = 10, type = 'all' }) => {
  const skip = (page - 1) * limit;

  const result = {
    interviews: { items: [], total: 0, page, limit, totalPages: 0 },
    analyses: { items: [], total: 0, page, limit, totalPages: 0 },
  };

  if (type === 'all' || type === 'interviews') {
    const [items, total] = await Promise.all([
      InterviewSession.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('position mode sessionType totalQuestions status overall.score createdAt completedAt questions.answeredAt questions.skipped')
        .lean(),
      InterviewSession.countDocuments({ userId }),
    ]);

    result.interviews = {
      items: items.map((s) => {
        const nextUnanswered = (s.questions || []).find((q) => !q.answeredAt && !q.skipped);
        return {
          id: s._id.toString(),
          position: s.position,
          mode: s.mode,
          sessionType: s.sessionType || 'standard',
          totalQuestions: s.totalQuestions,
          status: s.status,
          overallScore: s.overall?.score ?? null,
          nextQuestionNo: nextUnanswered ? nextUnanswered.no : 1,
          createdAt: s.createdAt,
          completedAt: s.completedAt,
        };
      }),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  if (type === 'all' || type === 'analyses') {
    const [items, total] = await Promise.all([
      ResumeAnalysis.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('fileName result.atsScore result.detectedRole createdAt')
        .lean(),
      ResumeAnalysis.countDocuments({ userId }),
    ]);

    result.analyses = {
      items: items.map((a) => ({
        id: a._id.toString(),
        fileName: a.fileName,
        atsScore: a.result?.atsScore ?? 0,
        detectedRole: a.result?.detectedRole || '',
        createdAt: a.createdAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  return result;
};
