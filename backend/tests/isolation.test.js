import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { env, validateEnv } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { setTokenVerifier } from '../src/middleware/verifyFirebaseToken.js';
import { User } from '../src/models/User.js';
import { TokenTransaction } from '../src/models/TokenTransaction.js';
import { ResumeAnalysis } from '../src/models/ResumeAnalysis.js';
import { InterviewSession } from '../src/models/InterviewSession.js';
import { JobApplication } from '../src/models/JobApplication.js';

let server;
let baseUrl;
let userADoc;
let userBDoc;
let analysisADoc;
let sessionADoc;

const TOKEN_A = 'mock-token-user-a';
const TOKEN_B = 'mock-token-user-b';

const apiFetch = async (path, { method = 'GET', token = null, body = null } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
};

before(async () => {
  validateEnv();
  await connectDB(env.mongodbUri);

  setTokenVerifier(async (token) => {
    if (token === TOKEN_A) {
      return { uid: 'iso-uid-a', email: 'usera@aceit.test', name: 'User A', picture: '' };
    }
    if (token === TOKEN_B) {
      return { uid: 'iso-uid-b', email: 'userb@aceit.test', name: 'User B', picture: '' };
    }
    throw new Error('Invalid token');
  });

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  setTokenVerifier(null);
  const userIds = [userADoc?._id, userBDoc?._id].filter(Boolean);
  if (userIds.length) {
    await Promise.all([
      ResumeAnalysis.deleteMany({ userId: { $in: userIds } }),
      InterviewSession.deleteMany({ userId: { $in: userIds } }),
      JobApplication.deleteMany({ userId: { $in: userIds } }),
      TokenTransaction.deleteMany({ userId: { $in: userIds } }),
      User.deleteMany({ _id: { $in: userIds } }),
    ]);
  }
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

test('Unauthenticated requests to protected routes return 401', async () => {
  const endpoints = [
    ['/api/user/me', 'GET'],
    ['/api/history', 'GET'],
    ['/api/analyze', 'GET'],
    ['/api/analyze/507f1f77bcf86cd799439011', 'GET'],
    ['/api/interview/507f1f77bcf86cd799439011', 'GET'],
    ['/api/interview/start', 'POST'],
    ['/api/mock-interview/start', 'POST'],
    ['/api/mock-interview/507f1f77bcf86cd799439011/next', 'POST'],
    ['/api/jobs', 'GET'],
    ['/api/jobs', 'POST'],
  ];

  for (const [path, method] of endpoints) {
    const res = await apiFetch(path, { method });
    assert.equal(res.status, 401, `Expected 401 on ${method} ${path}`);
  }
});

test('Session creation grants 1000 tokens once and isolates User A and User B', async () => {
  const resA1 = await apiFetch('/api/auth/session', { method: 'POST', token: TOKEN_A });
  assert.equal(resA1.status, 201);
  assert.equal(resA1.json.data.user.tokens, 1000);

  const resA2 = await apiFetch('/api/auth/session', { method: 'POST', token: TOKEN_A });
  assert.equal(resA2.status, 200);
  assert.equal(resA2.json.data.user.tokens, 1000);

  const resB = await apiFetch('/api/auth/session', { method: 'POST', token: TOKEN_B });
  assert.equal(resB.status, 201);
  assert.equal(resB.json.data.user.tokens, 1000);

  userADoc = await User.findOne({ firebaseUid: 'iso-uid-a' });
  userBDoc = await User.findOne({ firebaseUid: 'iso-uid-b' });

  // Seed User A's analysis and interview session
  analysisADoc = await ResumeAnalysis.create({
    userId: userADoc._id,
    fileName: 'alice_cv.pdf',
    parsedText: 'Alice Developer React Node.js MongoDB experience 5 years.',
    tokensCharged: 50,
    result: {
      atsScore: 85,
      summary: 'Strong full-stack resume.',
      detectedRole: 'Full Stack Developer',
      detectedSkills: ['React', 'Node.js'],
      strongPoints: ['Clear metrics'],
      missingKeywords: [],
      formattingIssues: [],
      complianceIssues: [],
      improvements: [{ priority: 'low', title: 'Add links', action: 'Include GitHub URL' }],
    },
  });

  sessionADoc = await InterviewSession.create({
    userId: userADoc._id,
    analysisId: analysisADoc._id,
    cvText: 'Alice Developer React Node.js',
    position: 'Full Stack Developer',
    mode: 'technical',
    totalQuestions: 3,
    tokensCharged: 45,
    status: 'in_progress',
    questions: [
      {
        no: 1,
        text: 'Explain event loop in Node.js.',
        category: 'Node.js',
        topic: 'Event Loop',
        difficulty: 'medium',
        rubric: ['Call stack', 'Microtasks', 'Libuv phases'],
        idealAnswerHint: 'Explain phases and non-blocking I/O.',
      },
      {
        no: 2,
        text: 'How does React reconciliation work?',
        category: 'React',
        topic: 'Virtual DOM',
        difficulty: 'medium',
        rubric: ['Diffing', 'Keys'],
      },
      {
        no: 3,
        text: 'Explain MongoDB indexing.',
        category: 'DBMS',
        topic: 'Indexing',
        difficulty: 'hard',
        rubric: ['B-tree', 'Write overhead'],
      },
    ],
  });

  // Verify rubric is hidden to User A while in_progress
  const getOwnSession = await apiFetch(`/api/interview/${sessionADoc._id}`, { token: TOKEN_A });
  assert.equal(getOwnSession.status, 200);
  assert.equal(getOwnSession.json.data.session.questions[0].rubric, undefined);

  // User B cannot read, delete, or generate cover letter for User A's analysis
  const bReadAnalysis = await apiFetch(`/api/analyze/${analysisADoc._id}`, { token: TOKEN_B });
  assert.equal(bReadAnalysis.status, 404);

  const bDeleteAnalysis = await apiFetch(`/api/analyze/${analysisADoc._id}`, {
    method: 'DELETE',
    token: TOKEN_B,
  });
  assert.equal(bDeleteAnalysis.status, 404);

  const bCoverLetter = await apiFetch(`/api/analyze/${analysisADoc._id}/cover-letter`, {
    method: 'POST',
    token: TOKEN_B,
    body: { jobTitle: 'Software Engineer', companyName: 'Acme' },
  });
  assert.equal(bCoverLetter.status, 404);

  // User B cannot read User A's interview session
  const bReadSession = await apiFetch(`/api/interview/${sessionADoc._id}`, { token: TOKEN_B });
  assert.equal(bReadSession.status, 404);

  // User B cannot answer, skip, or finish User A's session
  const bAnswer = await apiFetch(`/api/interview/${sessionADoc._id}/answer`, {
    method: 'POST',
    token: TOKEN_B,
    body: { questionNo: 1, answerMode: 'text', answerText: 'Trying to hijack' },
  });
  assert.equal(bAnswer.status, 404);

  const bSkip = await apiFetch(`/api/interview/${sessionADoc._id}/skip`, {
    method: 'POST',
    token: TOKEN_B,
    body: { questionNo: 1 },
  });
  assert.equal(bSkip.status, 404);

  const bFinish = await apiFetch(`/api/interview/${sessionADoc._id}/finish`, {
    method: 'POST',
    token: TOKEN_B,
  });
  assert.equal(bFinish.status, 404);

  const bMockNext = await apiFetch(`/api/mock-interview/${sessionADoc._id}/next`, {
    method: 'POST',
    token: TOKEN_B,
    body: { questionNo: 1, answerMode: 'text', answerText: 'Hijack' },
  });
  assert.equal(bMockNext.status, 404);

  // User B cannot start an interview using User A's analysisId
  const bStartFromA = await apiFetch('/api/interview/start', {
    method: 'POST',
    token: TOKEN_B,
    body: {
      analysisId: analysisADoc._id.toString(),
      position: 'Full Stack Developer',
      mode: 'technical',
      count: 3,
    },
  });
  assert.equal(bStartFromA.status, 404);

  // User B's history must be empty
  const bHistory = await apiFetch('/api/history', { token: TOKEN_B });
  assert.equal(bHistory.status, 200);
  assert.equal(bHistory.json.data.interviews.items.length, 0);
  assert.equal(bHistory.json.data.analyses.items.length, 0);

  // Mass-assignment / unknown field rejection
  const extraFieldRes = await apiFetch(`/api/interview/${sessionADoc._id}/skip`, {
    method: 'POST',
    token: TOKEN_A,
    body: { questionNo: 1, tokens: 99999 },
  });
  assert.equal(extraFieldRes.status, 400);

  // Job Tracker isolation: User A creates a job; User B cannot list, update, or delete it
  const jobCreateA = await apiFetch('/api/jobs', {
    method: 'POST',
    token: TOKEN_A,
    body: { company: 'Acme', position: 'Engineer', workMode: 'remote', status: 'applied' },
  });
  assert.equal(jobCreateA.status, 201);
  const jobId = jobCreateA.json.data.job.id;

  const jobsB = await apiFetch('/api/jobs', { token: TOKEN_B });
  assert.equal(jobsB.status, 200);
  assert.equal(jobsB.json.data.jobs.length, 0);

  const bPatchJob = await apiFetch(`/api/jobs/${jobId}`, {
    method: 'PATCH',
    token: TOKEN_B,
    body: { status: 'accepted' },
  });
  assert.equal(bPatchJob.status, 404);

  const bDelJob = await apiFetch(`/api/jobs/${jobId}`, {
    method: 'DELETE',
    token: TOKEN_B,
  });
  assert.equal(bDelJob.status, 404);
});
