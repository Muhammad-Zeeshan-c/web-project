import test from 'node:test';
import assert from 'node:assert/strict';
import { filterDuplicateQuestions } from '../src/services/memoryService.js';
import { normalizeQuestionText, hashQuestionText } from '../src/utils/textHash.js';

test('filterDuplicateQuestions removes previously asked or duplicate questions', () => {
  const previous = 'Explain the event loop in Node.js.';
  const memoryContext = {
    excludedHashes: new Set([hashQuestionText(previous)]),
    excludedNormalized: new Set([normalizeQuestionText(previous)]),
  };

  const candidates = [
    { text: 'Explain the event loop in Node.js?', category: 'Node.js' }, // punctuation diff -> still caught!
    { text: 'How does React reconciliation work?', category: 'React' },
    { text: 'How does React reconciliation work?', category: 'React' }, // duplicate within batch
  ];

  const { unique, duplicateCount } = filterDuplicateQuestions(candidates, memoryContext);
  assert.equal(duplicateCount, 2);
  assert.equal(unique.length, 1);
  assert.equal(unique[0].text, 'How does React reconciliation work?');
});
