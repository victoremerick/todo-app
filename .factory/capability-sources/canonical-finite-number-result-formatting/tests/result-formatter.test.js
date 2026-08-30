import assert from 'node:assert/strict';
import test from 'node:test';

import { formatResult } from '../src/formatting/resultFormatter.js';

test('formats integers without a decimal part and normalizes signed zero', () => {
  assert.equal(formatResult(8), '8');
  assert.equal(formatResult(-15), '-15');
  assert.equal(formatResult(0), '0');
  assert.equal(formatResult(-0), '0');
});

test('uses a reusable canonical decimal representation without trailing zeros', () => {
  assert.equal(formatResult(0.25), '0.25');
  assert.equal(formatResult(12.5), '12.5');
  assert.equal(formatResult(-7.125), '-7.125');
  assert.equal(formatResult(0.0000000001), '0.0000000001');
});

test('rounds deterministically to at most ten decimal places', () => {
  assert.equal(formatResult(1 / 3), '0.3333333333');
  assert.equal(formatResult(-2 / 3), '-0.6666666667');
  assert.equal(formatResult(1.23456789016), '1.2345678902');
  assert.equal(formatResult(9.99999999996), '10');
});

test('normalizes values that round to zero at the supported precision', () => {
  assert.equal(formatResult(0.00000000001), '0');
  assert.equal(formatResult(-0.00000000001), '0');
});

test('rejects non-finite values and non-number inputs explicitly', () => {
  for (const value of [NaN, Infinity, -Infinity, '0.25', null, undefined, 1n]) {
    assert.throws(
      () => formatResult(value),
      {
        name: 'TypeError',
        message: 'O resultado deve ser um número finito.'
      }
    );
  }
});
