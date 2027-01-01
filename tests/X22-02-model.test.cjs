// X22-02 동축 케이블 모형: node --test tests/X22-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X22/02/X22-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('3 kV, 심 1 mm, 그물 4 mm: 1 · 2 · 4 mm 에서 2.16 · 1.08 · 0.54 kV/mm, 그물 바깥은 0', () => {
  near(M.field(1, 4, 1), 2.164, .001); near(M.field(1, 4, 2), 1.082, .001); near(M.field(1, 4, 4), .541, .001);
  assert.equal(M.field(1, 4, 4.01), 0); assert.equal(M.field(1, 4, .5), 0);
});

test('얇은 띠를 더하면 전압이 되고, 2배 멀어질 때마다 같은 전압이 줄어든다', () => {
  let s = 0; const n = 20000;
  for (let i = 0; i < n; i++) s += M.field(1, 4, 1 + 3 * (i + .5) / n) * 3 / n;
  near(s, 3, 1e-6);
  near(M.pot(1, 4, 1) - M.pot(1, 4, 2), 1.5); near(M.pot(1, 4, 2) - M.pot(1, 4, 4), 1.5);
  const d = 1e-5; for (const r of [1.2, 2, 3.5]) near((M.pot(1, 4, r - d) - M.pot(1, 4, r + d)) / 2 / d, M.field(1, 4, r), 1e-6);   // E = −dV/dr
});

test('심 표면의 전기장은 a = b/e 에서 가장 약하고, 5.5 mm 이면 약 2.0 mm', () => {
  near(M.best(5.5), 2.023, .001);
  let m = [9, 0]; for (let a = .2; a < 5; a += .001) { const e = M.top(a, 5.5); if (e < m[0]) m = [e, a]; }
  near(m[1], M.best(5.5), .002); near(m[0], 3 / M.best(5.5), 1e-6);
  assert.ok(M.top(.22, 4) > M.AIR && M.top(3.4, 4) > M.AIR && M.top(1.47, 4) < M.AIR);   // 너무 가늘어도 굵어도 불꽃
});

test('문제: 심 1.5 mm 에서 그물을 3 → 6 mm 로 늘리면 표면의 전기장이 절반', () => near(M.top(1.5, 6) / M.top(1.5, 3), .5));

test('1 m 의 전기 용량: 심이 절반이면 3분의 2, RG-59 는 약 68 pF, 같은 비면 그대로', () => {
  near(M.cap(1, .5, 4) / M.cap(1, 1, 4), 2 / 3); near(M.cap(1, 1, 4), 40.13, .01); near(M.cap(1, 1, 2), 80.26, .01);
  near(M.cap(2.3, .28, 1.855), 67.7, .1); near(M.cap(1, .28, 1.855), 29.4, .1);
  near(M.cap(1.5, 2, 6), M.cap(1.5, 1, 3));
  near(1 / (3 / M.cap(1, 1, 2)), M.cap(1, 1, 8));        // 2배짜리 껍질 셋을 직렬로
});

test('두 겹 절연체: 직렬로 이은 축전기와 같고, 경계에서 εE 가 이어진다', () => {
  const [e1, a, c, e2, b] = [2.3, 1, 2, 1, 4], C = M.cap2(e1, a, c, e2, b);
  near(1 / C, 1 / M.cap(e1, a, c) + 1 / M.cap(e2, c, b), 1e-12);
  near(e1 * M.field2(e1, a, c, e2, b, 2 - 1e-9), e2 * M.field2(e1, a, c, e2, b, 2 + 1e-9), 1e-6);
  const p = M.part(e1, a, c, e2, b); near(p[0] + p[1], 3); near(p[0], .909, .001);
  const q = M.part(2, 1, 2, 1, 4); near(q[1], 2); near(q[0], 1);      // 문제
});

test('틈이 얇으면 평행판 축전기의 식으로 돌아간다', () => {
  for (const [d, e] of [[.1, .05], [.01, .006], [.001, .0006]]) near(M.plate(1, 1, 1 + d) / M.cap(1, 1, 1 + d), 1, e);
  near(M.cap(1, 1.4, 1.5), 806, 1); near(M.plate(1, 1.4, 1.5), 779, 1);
});

test('1/r 힘에 밀린 알갱이는 에너지가 지켜진다: ½v² = ln(r/r₀)', () => {
  for (const u of [1.5, 2, 4, 10]) { const t = M.when(u), d = .01, v = (M.where(t + d) - M.where(t - d)) / 2 / d; near(M.where(t), u, 1e-3); near(v * v / 2, Math.log(u), .004); }
});
