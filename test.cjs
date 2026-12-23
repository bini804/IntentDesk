'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {tokenize,parseTraining,fit,evaluate} = require('./engine.js');
const rows = parseTraining('A|red red\nA|red\nB|blue blue\nB|blue');
const predict = fit(rows);
test('normalizes case and Unicode', () => {
  assert.deepEqual(tokenize('HELLO, Ａ! کتاب'), ['hello','a','کتاب']);
});
test('smoothed posterior has a hand-calculated value', () => {
  assert.ok(Math.abs(predict(['red']).scores[0].probability - 0.8) < 1e-10);
});
test('abstains on ties and unknown vocabulary', () => {
  assert.equal(predict(['blue','red']).decision,null);
  assert.equal(predict(['purple']).decision,null);
});
test('repeated words stay numerically stable', () => {
  const result = predict(Array(500).fill('blue'));
  assert.equal(result.decision,'B');
  assert.equal(result.scores[0].probability,1);
  assert.ok(result.evidence.every(e => e.delta > 0));
});
test('leave-one-out counts every row', () => {
  assert.deepEqual(evaluate(rows).matrix,[[2,0,0],[0,2,0]]);
});
test('unseen held-out words cannot influence training', () => {
  const unique = parseTraining('A|one\nA|two\nB|three\nB|four');
  assert.equal(evaluate(unique).errors.length,4);
});
test('rejects bad labels and missing text', () => {
  for (const source of ['A|x','A|x\nA|x\nB|y','|x','A|!!'])
    assert.throws(() => parseTraining(source));
});
