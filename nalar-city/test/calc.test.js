import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calc } from '../src/edu/calc.js';

test('kalkulator menghitung tanpa eval', () => {
  assert.equal(calc('5^2 + 12^2'), 169);
  assert.equal(calc('akar(169)'), 13);
  assert.equal(calc('√(10×40)'), 20);
  assert.equal(calc('2,5 * 4'), 10);
  assert.equal(calc('-3^2'), -9);
  assert.ok(Math.abs(calc('sin(30)') - 0.5) < 1e-9);
  assert.ok(Number.isNaN(calc('alert(1)')));
  assert.ok(Number.isNaN(calc('1/0')));
  assert.ok(Number.isNaN(calc('2+')));
});
