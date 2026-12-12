import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DONATION_CENTS, donationLabel } from '../src/pricing.js';

test('coffee tip is A$5', () => {
  assert.equal(DONATION_CENTS, 500);
  assert.equal(donationLabel(), 'A$5');
});
