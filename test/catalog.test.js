import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockProvider } from '../server/providers/mock.js';

test('quote adds shipping to item total (AU standard)', async () => {
  const q = await new MockProvider().quote({ productId: 'popcard-5x7', quantity: 2, shippingMethod: 'standard', address: { countryCode: 'AU' } });
  assert.equal(q.currency, 'AUD');
  assert.equal(q.items, 19.9);
  assert.equal(q.total, 26.4);
});

test('unknown product is rejected', async () => {
  await assert.rejects(new MockProvider().quote({ productId: 'nope', quantity: 1 }), /Unknown product/);
});
