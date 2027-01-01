// X16-03 부력과 배의 안정 모형: node --test tests/X16-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X16/03/X16-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), R = Math.PI / 180;

test('잠긴 비율은 밀도의 비: 쇠와 수은 58%, 얼음과 물 92%, 나무와 네 액체', () => {
  near(M.frac(7.9, 13.6), .581, .001); near(M.frac(.92, 1), .92); near(M.frac(7.9, 1), 1);
  [.6, .5, .044, .75].forEach((v, i) => near(M.frac(.6, M.LIQ[i]), v, .0005));
});

test('부력은 떠 있으면 무게와 같고 가라앉으면 밀어낸 액체의 무게와 같다', () => {
  near(M.buoy(.6, 1), 6); near(M.rest(.6, 1), 0); near(M.buoy(7.9, 1), 10); near(M.rest(7.9, 1), 69); near(M.buoy(7.9, 13.6), 79);
});

test('문제의 답: 27 N → 물 17 N, 다른 액체 19 N 이면 0.8 · 소금물에 4분의 3 이면 0.9', () => {
  near((27 - 19) / (27 - 17), .8); near(M.rest(2.7, 1), 17); near(M.rest(2.7, .8), 19); near(M.frac(.9, 1.2), .75);
  assert.ok(2.7 > 1, '배에 실린 돌이 밀어낸 물 2.7 부피가 물에 잠긴 1 부피보다 많다'); assert.ok(.92 > .92 / 1.2, '녹은 물이 소금물에서 밀어내던 부피보다 크다');
});

test('놓은 덩어리는 출렁이다가 밀도의 비에서 멈추고, 무거우면 바닥에 닿는다', () => {
  for (const [D, L] of [[7.9, 13.6], [.6, 1], [.6, .8], [.6, 1.2], [.6, 13.6], [.1, 13.6], [.9, 1.2]]) { const A = M.bob(D, L, -4, 20, 4); near(A[A.length - 1], 10 * D / L, .15); assert.ok(A.every(Number.isFinite)); }
  const S = M.bob(7.9, 1, -4, 20, 4); near(S[S.length - 1], 20);
});

test('기울여도 잠긴 넓이는 12 m² 이다', () => {
  for (const b of [4, 5, 6, 8, 10]) for (let a = 0; a <= 180; a += 7) near(M.sub(b, a * R).A, 12, 1e-6);
});

test('작은 각에서 작용선의 거리는 GM sinθ, 갑판이 잠기기 전까지는 벽이 곧은 배의 식과 같다', () => {
  for (const [b, y] of [[6, 3], [5, 3.5], [8, 5], [10, 8]]) { near(M.arm(b, y, .01) / Math.sin(.01), M.gm(b, y), .002); for (let a = 1; a * R < M.edge(b) && a < 60; a += 3) if (a * R < Math.atan(M.draft(b) / (b / 2))) near(M.arm(b, y, a * R), M.wall(b, y, a * R), 1e-6); }
});

test('위치에너지의 기울기가 되세우는 돌림힘과 같다', () => {
  for (const [b, y] of [[6, 3], [5, 6], [8, 2]]) for (const a of [5, 25, 48, 80, 130]) { const e = 1e-4; near((M.energy(b, y, a * R + e) - M.energy(b, y, a * R - e)) / (2 * e), M.torque(b, y, a * R), .05); }
});

test('문제의 답: 폭 6 m · 잠긴 깊이 2 m · 무게중심 2 m 면 GM 0.5 m', () => { near(M.draft(6), 2); near(M.km(6), 2.5); near(M.gm(6, 3), .5); });

test('문제의 답: 폭 5 m 에서 똑바로 되돌아오는 가장 높은 짐은 3 m', () => {
  assert.ok(M.gm(5, 3) > 0 && M.gm(5, 3.5) < 0); const end = y => { const A = M.roll(5, y, 12 * R, 90); return Math.abs(A[A.length - 1]) / R; };
  assert.ok(end(3) < 1, `${end(3)}`); assert.ok(end(3.5) > 20, `${end(3.5)}`); assert.ok(end(4.5) > 60, `${end(4.5)}`);
});

test('설명 단계: 폭 6 m 는 짐 3 m 에서 되돌아오고 7 m 에서 뒤집히며, 짐 5 m 는 폭 5 m 에서 뒤집히고 8 m 에서 되돌아온다', () => {
  const end = (b, y, a) => { const A = M.roll(b, y, a * R, 60); return Math.abs(A[A.length - 1]) / R; };
  assert.ok(end(6, 3, 15) < 1); assert.ok(end(6, 7, 3) > 60, `${end(6, 7, 3)}`); assert.ok(end(5, 5, 4) > 60, `${end(5, 5, 4)}`); assert.ok(end(8, 5, 4) < 1);
});
