import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPrice } from '../src/lib/format-price.mjs';

test('formats whole and fractional PHP prices without rounding away centavos', () => {
  assert.equal(formatPrice(1234), '₱1,234');
  assert.equal(formatPrice(1234.5), '₱1,234.5');
  assert.equal(formatPrice(null), 'Price on request');
});
