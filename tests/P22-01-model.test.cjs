// P22-01 저항의 연결과 소비 전력 모형: node --test tests/P22-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P22/01/P22-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('6 V 전지에 6 Ω 전구 하나: 1 A, 6 W', () => { for (const c of [0, 1]) { near(M.current(c, 1), 1); near(M.each(c, 1), 6); near(M.all(c, 1), 6); } });

test('둘을 직렬로: 12 Ω, 0.5 A, 하나에 1.5 W(4분의 1), 모두 3 W', () => {
  near(M.total(0, 2), 12); near(M.current(0, 2), .5); near(M.each(0, 2), 1.5); near(M.all(0, 2), 3);
  assert.deepEqual(M.part(0, 2), {V: 3, I: .5});
});

test('둘을 병렬로: 3 Ω, 2 A, 하나는 6 W 그대로, 모두 12 W', () => {
  near(M.total(1, 2), 3); near(M.current(1, 2), 2); near(M.each(1, 2), 6); near(M.all(1, 2), 12);
  near(M.current(1, 3), 3);                                          // 3 A 를 맞추는 문제의 답
});

test('전구마다의 전력을 더하면 언제나 전체 전력이다', () => { for (const c of [0, 1]) for (let n = 1; n <= 4; n++) near(M.each(c, n) * n, M.all(c, n)); });

test('4 Ω 과 8 Ω: 직렬이면 8 Ω 이, 병렬이면 4 Ω 이 더 밝다', () => {
  const [a, b] = M.pair(0, 4, 8), [c, d] = M.pair(1, 4, 8);
  near(a, 1); near(b, 2); near(c, 9); near(d, 4.5);
});

test('같은 열선 둘을 병렬로 이으면 전력이 2배, 직렬이면 절반', () => {
  const one = 220 * 220 / 60, [p, q] = M.pair(1, 60, 60, 220), [r, s] = M.pair(0, 60, 60, 220);
  near((p + q) / one, 2); near((r + s) / one, .5);
});

test('멀티탭: 네 개까지는 16 A 아래, 다섯 개면 넘는다', () => {
  near(M.first(4), 3110); near(M.first(5), 4710);
  assert.ok(M.amp(M.first(4)) < M.LIMIT && M.amp(M.first(5)) > M.LIMIT);
  near(M.watt(0b1111), M.first(4)); assert.equal(M.count(0b10110), 3);
  assert.ok(M.amp(2000 + 1000 + 1600) > 16);                         // 난로 · 밥솥 · 드라이어
  near(M.heat(16), 100); near(M.heat(32), 400);
});

test('16 A 를 넘지 않으면서 가장 많이 쓰는 묶음은 드라이어만 뺀 네 개', () => {
  let best = 0;
  for (let on = 0; on < 32; on++) if (M.amp(M.watt(on)) <= 16 && M.watt(on) > M.watt(best)) best = on;
  assert.equal(best, 0b01111);
});
