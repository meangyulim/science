// P24-01 자성체 모형: node --test tests/P24-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P24/01/P24-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('1 T 에서 철은 100만, 알루미늄은 +10, 구리는 −4.5 만큼 줄 선다', () => {
  near(M.line(0, 1), 1e6);
  near(M.line(1, 1), 10.2, .05);
  near(M.line(2, 1), -4.5, .05);
  near(M.line(1, .5), 5.1, .05);
});

test('철만 모두 줄 선 뒤 더 늘지 않고, 나머지는 자기장에 비례한다', () => {
  near(M.line(0, .8), M.line(0, 1)); assert.ok(M.line(0, .3) < M.line(0, .6));
  for (const k of [1, 2]) near(M.line(k, .8) / M.line(k, .4), 2, 1e-12);
});

test('끌리는 힘은 (+), 밀리는 힘은 (−)이고 철이 10만 배 가까이 세다', () => {
  near(M.force(0, 1), 34.2, .01); near(M.force(1, 1), 3.5e-4, 5e-6); near(M.force(2, 1), -1.53e-4, 1e-6);
  assert.ok(M.force(0, 1) / M.force(1, 1) > 9e4);
  near(M.force(2, 1) / M.force(2, .5), 4, 1e-12);                // 자기장이 2배면 4배로 밀린다
});

test('거리와 자기장이 서로 맞는다', () => { for (const B of [.1, .5, 1]) near(M.field(M.away(B)), B, 1e-12); });

test('전자석: 40 A 에서 가득 차고, 전류가 절반이면 4분의 1만 든다', () => {
  near(M.core(40), 100); near(M.core(50), 100); near(M.lift(M.core(40)), 2); near(M.lift(M.core(20)), .5);
  near(M.left(0, 40), 1); near(M.left(1, 40), 90);
});

test('물이 뜨려면 약 1400 T²/m 가 있어야 한다', () => near(M.hover(1000, -9.0e-6), 1368, 5));
