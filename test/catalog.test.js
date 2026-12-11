import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRICE_CENTS, priceLabel } from '../src/pricing.js';

test('price is A$5.95', () => {
  assert.equal(PRICE_CENTS, 595);
  assert.equal(priceLabel(), 'A$5.95');
});
