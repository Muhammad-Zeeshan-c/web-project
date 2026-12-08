import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { env, validateEnv } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { TokenTransaction } from '../src/models/TokenTransaction.js';
import { deductTokens, refundTokens } from '../src/services/tokenService.js';

let testUser;

before(async () => {
  validateEnv();
  await connectDB(env.mongodbUri);
  testUser = await User.create({
    firebaseUid: `test-token-uid-${Date.now()}`,
    email: 'tokentest@aceit.local',
    name: 'Token Tester',
    tokens: 60,
  });
});

after(async () => {
  if (testUser) {
    await TokenTransaction.deleteMany({ userId: testUser._id });
    await User.deleteOne({ _id: testUser._id });
  }
  await mongoose.disconnect();
});

test('deductTokens rejects when balance is insufficient (402)', async () => {
  await assert.rejects(
    () => deductTokens({ userId: testUser._id, amount: 100, type: 'analysis', note: 'too pricey' }),
    (err) => {
      assert.equal(err.statusCode, 402);
      assert.equal(err.details.required, 100);
      assert.equal(err.details.available, 60);
      return true;
    }
  );
});

test('deductTokens prevents double-spend under concurrent requests', async () => {
  const results = await Promise.allSettled([
    deductTokens({ userId: testUser._id, amount: 50, type: 'analysis', note: 'req 1' }),
    deductTokens({ userId: testUser._id, amount: 50, type: 'analysis', note: 'req 2' }),
  ]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason.statusCode, 402);

  const freshUser = await User.findById(testUser._id).lean();
  assert.equal(freshUser.tokens, 10);
});

test('refundTokens restores balance and records refund ledger entry', async () => {
  const newBalance = await refundTokens({
    userId: testUser._id,
    amount: 50,
    note: 'AI failure refund',
  });

  assert.equal(newBalance, 60);

  const refundTx = await TokenTransaction.findOne({
    userId: testUser._id,
    type: 'refund',
  }).lean();

  assert.ok(refundTx);
  assert.equal(refundTx.amount, 50);
  assert.equal(refundTx.balanceAfter, 60);
});
