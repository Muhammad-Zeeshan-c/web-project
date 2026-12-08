import { UserMemory } from '../models/UserMemory.js';
import { MEMORY_LIMITS } from '../config/constants.js';
import { normalizeQuestionText, hashQuestionText } from '../utils/textHash.js';

export const getPromptMemoryContext = async (userId) => {
  const mem = await UserMemory.findOne({ userId }).lean();
  if (!mem) {
    return {
      excludedQuestions: [],
      excludedHashes: new Set(),
      excludedNormalized: new Set(),
      weakTopics: [],
      strongTopics: [],
      memorySummary: '',
    };
  }

  const recent = (mem.askedQuestions || []).slice(-MEMORY_LIMITS.PROMPT_EXCLUDED_QUESTIONS);

  return {
    excludedQuestions: recent.map((q) => q.normalizedText),
    excludedHashes: new Set((mem.askedQuestions || []).map((q) => q.hash)),
    excludedNormalized: new Set((mem.askedQuestions || []).map((q) => q.normalizedText)),
    weakTopics: (mem.weakTopics || []).map((t) => `${t.topic} (${t.avgScore.toFixed(1)}/10)`),
    strongTopics: (mem.strongTopics || []).map((t) => `${t.topic} (${t.avgScore.toFixed(1)}/10)`),
    memorySummary: mem.memorySummary || '',
  };
};

export const filterDuplicateQuestions = (questions, memoryContext) => {
  const seenInBatch = new Set();
  const unique = [];
  const duplicateIndices = [];

  questions.forEach((q, idx) => {
    const normalized = normalizeQuestionText(q.text);
    const hash = hashQuestionText(q.text);

    if (
      memoryContext.excludedHashes.has(hash) ||
      memoryContext.excludedNormalized.has(normalized) ||
      seenInBatch.has(hash)
    ) {
      duplicateIndices.push(idx);
    } else {
      seenInBatch.add(hash);
      unique.push(q);
    }
  });

  return { unique, duplicateCount: duplicateIndices.length };
};

export const updateMemoryAfterSession = async ({ userId, session, memorySummary = '' }) => {
  let mem = await UserMemory.findOne({ userId });
  if (!mem) {
    mem = new UserMemory({ userId });
  }

  const newEntries = session.questions.map((q) => ({
    normalizedText: normalizeQuestionText(q.text),
    hash: hashQuestionText(q.text),
    category: q.category,
    topic: q.topic || q.category,
    score: q.skipped ? 0 : (q.score ?? 0),
    date: new Date(),
  }));

  const combinedAsked = [...(mem.askedQuestions || []), ...newEntries];
  mem.askedQuestions = combinedAsked.slice(-MEMORY_LIMITS.MAX_ASKED_QUESTIONS);

  // Aggregate topic scores across existing + new
  const topicMap = new Map();
  for (const t of [...(mem.weakTopics || []), ...(mem.strongTopics || [])]) {
    topicMap.set(t.topic, { total: t.avgScore * t.attempts, attempts: t.attempts });
  }
  for (const q of session.questions) {
    const topic = (q.topic || q.category || 'General').trim();
    const score = q.skipped ? 0 : (q.score ?? 0);
    const cur = topicMap.get(topic) || { total: 0, attempts: 0 };
    topicMap.set(topic, { total: cur.total + score, attempts: cur.attempts + 1 });
  }

  const weakTopics = [];
  const strongTopics = [];
  for (const [topic, stats] of topicMap.entries()) {
    const avgScore = Number((stats.total / stats.attempts).toFixed(2));
    if (avgScore < 6.0) {
      weakTopics.push({ topic, avgScore, attempts: stats.attempts });
    } else if (avgScore >= 7.5) {
      strongTopics.push({ topic, avgScore, attempts: stats.attempts });
    }
  }

  mem.weakTopics = weakTopics.sort((a, b) => a.avgScore - b.avgScore).slice(0, 15);
  mem.strongTopics = strongTopics.sort((a, b) => b.avgScore - a.avgScore).slice(0, 15);

  const rolesSet = new Set([...(mem.rolesPracticed || []), session.position]);
  mem.rolesPracticed = Array.from(rolesSet).slice(-10);

  if (session.overall?.weaknesses?.length) {
    const themes = new Set([...(mem.feedbackThemes || []), ...session.overall.weaknesses]);
    mem.feedbackThemes = Array.from(themes).slice(-12);
  }

  if (memorySummary) {
    mem.memorySummary = memorySummary.slice(0, 600);
  }

  await mem.save();
  return mem;
};
