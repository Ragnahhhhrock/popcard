import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePdf } from '../src/pdf.js';

const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
const item = { jpeg, px: [1, 1], x: 10, y: 10, width: 100, height: 100 };

test('PDF has header, one page object per page and a valid xref', () => {
  const pdf = makePdf([{ w: 210, h: 297, items: [item] }, { w: 297, h: 210, items: [item, item] }]);
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.equal((text.match(/\/Type \/Page /g) || []).length, 2);
  assert.match(text, /\/Count 2/);
  const xrefAt = Number(/startxref\n(\d+)/.exec(text)[1]);
  assert.equal(text.slice(xrefAt, xrefAt + 4), 'xref');
  assert.ok(text.trimEnd().endsWith('%%EOF'));
});
