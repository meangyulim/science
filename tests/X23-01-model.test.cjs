// X23-01 나란한 전류 사이의 힘 모형: node --test tests/X23-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X23/01/X23-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('10 A 둘이 2 cm 떨어지면 100 μT, 1 m 마다 1 mN 으로 당긴다', () => {
  near(M.field(10, 2), 100); near(M.pull(10, 10, 2), 1); near(M.field(10, 4), 50);
  near(M.field(10, 2) * 1e-6 * 10 * 1e3, M.pull(10, 10, 2));       // F/L = B₁I₂
  near(M.pull(1, 1, 100) * 1e-3, 2e-7, 1e-20);                      // 예전 암페어의 정의
});

test('두 도선이 받는 힘은 크기가 같고 방향이 반대다', () => {
  for (const [a, b, d] of [[10, 10, 2], [20, 5, 2], [8, -15, 4], [-3, -19, 7]]) {
    const f = M.net(a, 0, 0, [{I: b, x: d, y: 0}]), g = M.net(b, d, 0, [{I: a, x: 0, y: 0}]);
    near(f[0], -g[0], 1e-12); near(f[1], 0); near(f[0], M.pull(a, b, d), 1e-12);
  }
  near(M.pull(20, 5, 2), 1);
});

test('문제: 8 A, 4 cm 에서 0.6 mN/m 으로 밀려면 −15 A', () => near(M.pull(8, -15, 4), -.6));

test('힘은 자기장과 전류의 벡터 곱과 같다', () => {
  const W = [{I: 7, x: -2, y: 1}, {I: -12, x: 3, y: 2}, {I: 4, x: .5, y: -3}], b = M.B(W, 1, .4), f = M.net(5, 1, .4, W);
  near(f[0], -b[1] * 5e-3, 1e-12); near(f[1], b[0] * 5e-3, 1e-12);  // z 방향 전류: F = I ẑ × B
});

test('자기력선: 같은 값을 잇는 선은 자기장과 나란하다', () => {
  const W = [{I: 10, x: -1, y: 0}, {I: -6, x: 1, y: 0}], L = M.contours(W, 5, 4, .1, 2);
  assert.ok(L.length > 800);
  let bad = 0;
  for (const [x1, y1, x2, y2] of L) { const l = Math.hypot(x2 - x1, y2 - y1); if (l < .03 || Math.min(Math.hypot(x1 + 1, y1), Math.hypot(x1 - 1, y1)) < .5) continue; const b = M.B(W, (x1 + x2) / 2, (y1 + y2) / 2), c = Math.abs(b[0] * (y2 - y1) - b[1] * (x2 - x1)) / l / Math.hypot(...b); if (c > .1) bad++; }
  assert.ok(bad < L.length * .01, `${bad} / ${L.length}`);
});

test('바닥의 50 A 위에서 1 m 에 0.5 g 인 10 A 도선은 2 cm 높이에 뜨고, 놓으면 그 둘레에서 오르내린다', () => {
  near(M.hover(50, 10, .5), 2);
  const b = M.bob(50, 10, .5, 3, 0, .0005, 2), E = i => { const v = (b.P[i + 1] - b.P[i - 1]) / 2 / b.dt; return v * v / 2 + 1000 * b.P[i] - 1000 * 2 * Math.log(b.P[i]); };
  for (const i of [100, 900, 2500, 3900]) near(E(i), 1000 * 3 - 2000 * Math.log(3), 2);
  assert.ok(Math.min(...b.P) > 1 && Math.min(...b.P) < 1.5 && Math.max(...b.P) < 3.001);
});

test('네모꼴: 이웃 둘과 맞은편의 힘을 더한다', () => {
  near(M.near1(10, 2), 1); near(M.nearSum(10, 2), Math.SQRT2, 1e-12); near(M.far(10, 2), Math.SQRT1_2, 1e-12);
  near(M.corner(10, 10, 2), 3 / Math.SQRT2, 1e-12); near(M.corner(-10, 10, 2), -Math.SQRT1_2, 1e-12);
  const d = 2, f = M.net(10, d, d, [{I: 10, x: 0, y: d}, {I: 10, x: d, y: 0}, {I: 10, x: 0, y: 0}]);
  near(f[0], f[1], 1e-12); near(Math.hypot(...f), M.corner(10, 10, 2), 1e-12);
  near(M.corner(5, -10, 2), 0, 1e-12); near(M.corner(5, -10, 5), 0, 1e-12);   // 거리와 관계없다
  near(.02 * 50 * 50 / 10 * 3 / Math.SQRT2, 10.607, .001);                     // 문제: 50 A, 10 cm
});

test('한 줄: 12 cm 떨어진 10 A 와 20 A 사이에서는 4 cm, 반대 전류면 바깥 12 cm 에서 힘이 0', () => {
  near(M.rest(10, 20, 12), 4); near(M.line(10, 20, 12, 4), 0, 1e-12);
  assert.ok(M.line(10, 20, 12, 3.6) < 0 && M.line(10, 20, 12, 4.4) > 0);       // 비켜난 쪽으로 더 끌린다
  near(M.rest(10, -20, 12), -12); near(M.line(10, -20, 12, -12), 0, 1e-12);
  for (let x = .5; x < 12; x += .5) assert.ok(Math.abs(M.line(10, -20, 12, x)) > .5);
  const a = M.slide(10, 20, 12, 3.6), b = M.slide(10, 20, 12, 4.4); near(a.P[a.P.length - 1], .7); near(b.P[b.P.length - 1], 11.3);
});

test('번개: 10만 A 가 반지름 9 mm 관을 약 20기압으로 조이고, 전류가 2배면 4배', () => {
  near(M.squeeze(1e5, .009) / 101325, 19.4, .3); near(M.squeeze(2e5, .009) / M.squeeze(1e5, .009), 4, 1e-9);
});

test('나란한 전자 줄기: 자기력은 전기력의 (v/c)² 배라 늘 작다', () => { near(M.beam(.1), .01, 1e-12); assert.ok(M.beam(.99) < 1); });

test('다발: 모이는 동안 한가운데는 그대로이고 퍼진 정도가 줄어든다', () => {
  const P0 = Array.from({length: 19}, (_, i) => { const a = i * 2.4, r = 1.1 * Math.sqrt(i); return [r * Math.cos(a) * 1.5, r * Math.sin(a) * 1.5]; });
  const F = M.bundle(P0, 90), c = P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), sp = P => { const m = c(P); return P.reduce((s, p) => s + Math.hypot(p[0] - m[0], p[1] - m[1]), 0) / P.length; };
  near(c(F[90])[0], c(P0)[0], 1e-6); near(c(F[90])[1], c(P0)[1], 1e-6);
  assert.ok(sp(F[90]) < sp(P0) * .6, `${sp(F[90])} ${sp(P0)}`);
});
