import test from 'node:test';
import assert from 'node:assert/strict';
import { safeJsonParse } from '../src/utils/safeJsonParse.js';
import {
  startInterviewBodySchema,
  submitAnswerBodySchema,
  idParamSchema,
} from '../src/validators/requestSchemas.js';
import { atsAnalysisSchema } from '../src/validators/aiSchemas.js';

test('safeJsonParse parses plain JSON and markdown-fenced JSON', () => {
  const plain = safeJsonParse('{"score": 85}');
  assert.equal(plain.ok, true);
  assert.equal(plain.data.score, 85);

  const fenced = safeJsonParse('```json\n{"score": 90, "ok": true}\n```');
  assert.equal(fenced.ok, true);
  assert.equal(fenced.data.score, 90);

  const invalid = safeJsonParse('not json at all');
  assert.equal(invalid.ok, false);
});

test('requestSchemas reject invalid ObjectIds, out-of-range counts, and unknown fields', () => {
  assert.equal(idParamSchema.safeParse({ id: 'invalid-id' }).success, false);
  assert.equal(idParamSchema.safeParse({ id: '507f1f77bcf86cd799439011' }).success, true);

  assert.equal(
    startInterviewBodySchema.safeParse({
      position: 'Backend Developer',
      mode: 'technical',
      count: 2, // below min 3
    }).success,
    false
  );

  assert.equal(
    startInterviewBodySchema.safeParse({
      position: 'Backend Developer',
      mode: 'technical',
      count: 5,
      userId: 'attacker-id', // unknown field rejected
    }).success,
    false
  );

  assert.equal(
    submitAnswerBodySchema.safeParse({
      questionNo: 1,
      answerMode: 'voice',
      answerText: 'Event loop handles async callbacks via libuv.',
    }).success,
    true
  );
});

test('atsAnalysisSchema validates structured AI output', () => {
  const valid = atsAnalysisSchema.safeParse({
    atsScore: 78,
    summary: 'Solid resume with clear project outcomes.',
    detectedRole: 'Full Stack Developer',
    detectedSkills: ['React', 'Node.js'],
    strongPoints: ['Quantified impact in recent role'],
    missingKeywords: [{ keyword: 'Docker', priority: 'medium', context: 'DevOps' }],
    formattingIssues: [],
    complianceIssues: [],
    improvements: [{ priority: 'high', title: 'Add CI/CD', action: 'Mention GitHub Actions' }],
  });
  assert.equal(valid.success, true);
});
