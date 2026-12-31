// X15-01 최소 작용의 원리 모형: node --test tests/X15-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X15/01/X15-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('2초 공: S = 0.4H² − 4H, 5 m 에서 가장 작고 두 몫은 10 과 20', () => {
  for (const H of [0, 2, 5, 8]) { const p = M.parts(H, 2); near(p.K, .4 * H * H); near(p.U, 4 * H); }
  const p = M.parts(5, 2); near(p.K, 10); near(p.U, 20); near(p.S, -10); near(M.best(2), 5); near(M.least(2), -10);
  near(M.parts(2, 2).S, -6.4); near(M.parts(8, 2).S, -6.4);
});

test('1초 공은 S = 0.8H² − 2H 라 1.25 m, 2.4초 공은 7.2 m, 1.2 · 1.6초는 1.8 · 3.2 m', () => {
  for (const H of [.5, 1.25, 2.5]) near(M.parts(H, 1).S, .8 * H * H - 2 * H);
  near(M.parts(2.5, 1).S, 0); near(M.best(1), 1.25); near(M.best(2.4), 7.2); near(M.best(1.2), 1.8); near(M.best(1.6), 3.2);
});

test('질량이 2배면 S 만 2배이고 가장 작은 높이는 그대로', () => {
  for (const H of [2, 5, 8]) near(M.parts(H, 2, [0, 0, 0, 0, 0], .6).S, 2 * M.parts(H, 2).S);
});

test('5 m 까지 가는 세 길 가운데 포물선의 S 가 가장 작다', () => {
  near(M.sum(t => 5 * (1 - Math.abs(1 - t)), 2).S, -7.5, 1e-3);
  near(M.sum(t => 2.5 * (1 - Math.cos(Math.PI * t)), 2).S, -5.75, .01);
  near(M.sum(t => 10 * t - 5 * t * t, 2).S, -10, 1e-3);
});

test('점을 끌어 만든 길: 점을 지나고, 셈한 S 가 잘게 더한 값과 같다', () => {
  const e = [1.2, -.6, .4, 1.5, -1], p = M.path(3, 1.8, e), Y = M.heights(3, e);
  M.TAU.forEach((u, i) => near(p.at(u * 1.8).y, Y[i], 1e-9));
  near(p.at(0).y, 0); near(p.at(1.8).y, 0);
  const q = M.parts(3, 1.8, e), s = M.sum(t => p.at(t).y, 1.8);
  near(q.K, s.K, 1e-4); near(q.U, s.U, 1e-4);
  near((p.at(.7001).y - p.at(.6999).y) / 2e-4, p.at(.7).v, 1e-5);
});

test('점을 진짜 포물선 위에 놓으면 S = −10, 어느 점을 움직여도 커진다', () => {
  const H = 2, e = M.TAU.map(u => 3 * M.shape(u));
  near(M.parts(H, 2, e).S, -10, 1e-9);
  for (let i = 0; i < 5; i++) for (const d of [.3, -.3]) { const q = e.slice(); q[i] += d; assert.ok(M.parts(H, 2, q).S > -10 + .02); }
});

test('살짝 흔들면 S 는 흔든 폭의 제곱으로 커진다', () => {
  near(M.sway(1, 1, 2), .3701, 1e-3); near(M.sway(.1, 1, 2) / M.sway(1, 1, 2), .01);
  const f = (a, n) => M.sum(t => 10 * t - 5 * t * t + a * Math.sin(n * Math.PI * t / 2), 2).S + 10;
  near(f(1, 1), M.sway(1, 1, 2), 1e-3); near(f(-1.5, 2), M.sway(1.5, 2, 2), 1e-3);
});

test('세 점: 힘 없음 2.4, 중력 3.2, 용수철 4.0 m 에서 기울기가 0이고 ma = F', () => {
  for (const [f, x, v1, v2, a, F] of [[0, 2.4, 6, 6, 0, 0], [1, 3.2, 8, 4, -10, -3], [2, 4, 10, 2, -20, -6]]) {
    const q = M.three(f, x); near(q.v1, v1); near(q.v2, v2); near(q.a, a); near(q.F, F); near(q.slope, 0); near(M.seat(f, 0, 4.8, .4), x);
    near(M.MB * q.a, q.F);
    const d = 1e-5, g = (M.three(f, x + .5 + d).S - M.three(f, x + .5 - d).S) / (2 * d); near(M.three(f, x + .5).slope, g, 1e-6);
    assert.ok(M.three(f, x + .3).S > q.S && M.three(f, x - .3).S > q.S);
  }
  near(M.three(1, 3.2).S, .96); near(M.three(1, 2.4).S, 1.44); near(M.three(1, 4).S, 1.44);
});

test('점마다 제자리를 찾으면 S 가 줄기만 하고 진짜 길에 닿는다', () => {
  const X = [0, 3.6, .8, 5.2, 1.4, 2.6, .6, 4.4, 2, 1.2, 0], R = M.settle(1, X, .2, 90);
  for (let i = 1; i < R.length; i++) assert.ok(R[i].S <= R[i - 1].S + 1e-12);
  R.at(-1).x.forEach((x, i) => near(x, 10 * .2 * i - 5 * (.2 * i) ** 2, 1e-3));
  for (const f of [0, 1, 2]) { const L = M.settle(f, Array.from({length: 17}, (_, i) => .3 * i), .05, 700).at(-1).x; L.forEach((x, i) => near(x, M.truth(f, .05 * i, .8, 4.8), .02)); }
});

test('진짜 길은 뉴턴의 법칙을 지킨다', () => {
  for (const f of [0, 1, 2]) for (const t of [.2, .5]) { const d = 1e-3, y = s => M.truth(f, s, .8, 4.8); near(M.MB * (y(t + d) - 2 * y(t) + y(t - d)) / (d * d), M.force(f, y(t)), 1e-3); }
  near(M.truth(1, .4, .8, 4.8), 3.2);
});

test('다음 사진: 3.2, 4.8 m 다음은 4.8 m (힘이 없으면 6.4 m)', () => { near(M.next(1, 3.2, 4.8), 4.8); near(M.next(0, 3.2, 4.8), 6.4); });

test('용수철에서 반 주기보다 긴 2초면 볼록하게 흔들 때 S 가 오히려 작아진다', () => {
  assert.ok(Math.PI / M.W < 2); assert.ok(M.sway(1, 1, 2, .3, M.W ** 2) < 0); assert.ok(M.sway(1, 2, 2, .3, M.W ** 2) > 0);
  const U = x => M.KS * x * x / 2, y = a => t => 4 * Math.sin(M.W * t) + a * Math.sin(Math.PI * t / 2), S = a => M.sum(y(a), 2, .3, U, 20000).S;
  near(S(1) - S(0), M.sway(1, 1, 2, .3, M.W ** 2), 1e-3); near(S(1), S(-1), 1e-3);
  assert.ok(M.sway(1, 1, 1.2, .3, M.W ** 2) > 0);   // 짧은 시간이면 가장 작은 값이 맞다
});
