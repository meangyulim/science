// X41-01 줄의 파동과 이음매 모형: node --test tests/X41-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X41/01/X41-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('16 N, 10 g/m 이면 40 m/s. 4배로 당기면 2배, 4배로 무거우면 절반', () => {
  near(M.v(16, 10), 40); near(M.v(64, 10), 80); near(M.v(16, 40), 20); near(M.acc(16, 10, 1), 1600, 1e-9); near(Math.sqrt(M.acc(16, 10, 1)), M.v(16, 10));
});

test('문제: 60 m/s 는 36 N, 5 g/m · 18 N · 12 m 는 0.2초', () => {
  near(M.v(36, 10), 60); near(12 / M.v(18, 5), .2); near(12 / (18 / .005), .0033, .0001); near(12 / Math.sqrt(18 / 5), 6.3, .05);
});

test('당기는 힘과 필요한 힘은 v = √(F/μ) 에서만 같다', () => {
  for (const k of [-3, .4, 2]) { near(M.need(10, 40, k), 16 * k); assert.ok(Math.abs(M.need(10, 50, k)) > Math.abs(16 * k)); assert.ok(Math.abs(M.need(10, 30, k)) < Math.abs(16 * k)); }
});

test('f(x − vt) 꼴은 파동 방정식을 만족한다 (차분으로 확인)', () => {
  const a = .02, b = .03, u = 40, h = 1e-5, d = h * u;
  for (const x of [.1, .4, .9]) { const s = .032, y = (X, S) => M.go(X, S, u, a, b), xx = (y(x + d, s) - 2 * y(x, s) + y(x - d, s)) / d ** 2, tt = (y(x, s + h) - 2 * y(x, s) + y(x, s - h)) / h ** 2; near(tt / (u * u), xx, 1e-3); }
});

test('이음매 양쪽의 높이와 기울기가 늘 이어진다. 되돌아온 파가 없으면 기울기가 끊긴다', () => {
  for (const [p, q] of [[40, 20], [20, 40], [40, 13]]) for (let i = 1; i < 12; i++) { const s = i * .004, l = M.joint(0, s, p, q, .015, .03), m = M.joint(1e-13, s, p, q, .015, .03); near(l.y, m.y, 1e-9); near(l.yx, m.yx, 1e-9); }
  const l = M.joint(0, .007, 40, 20, .015, .03, 0, 1), m = M.joint(1e-13, .007, 40, 20, .015, .03, 0, 1); near(l.y, m.y, 1e-9); near(m.yx / l.yx, 2, 1e-6);
});

test('10 → 40 g/m: 높이 −1/3 과 2/3, 에너지 1/9 과 8/9. 거꾸로면 +1/3 과 4/3', () => {
  near(M.r(40, 20), -1 / 3); near(M.t(40, 20), 2 / 3); near(M.R(40, 20), 1 / 9); near(M.T(40, 20), 8 / 9); near(M.r(20, 40), 1 / 3); near(M.t(20, 40), 4 / 3); near(M.T(20, 40), 8 / 9);
});

test('되돌아온 에너지와 넘어간 에너지를 더하면 늘 1 이고, 겹쳐 있는 동안에도 전체가 그대로다', () => {
  for (const [p, q] of [[40, 20], [20, 40], [40, 11.5]]) {
    near(M.R(p, q) + M.T(p, q), 1); const E0 = M.energy(-.01, p, q, .015, .03), all = E0[0] + E0[1]; near(E0[1], 0);
    for (const s of [.01, .02, .035, .08]) { const e = M.energy(s, p, q, .015, .03); near((e[0] + e[1]) / all, 1, 2e-3); } const e = M.energy(.08, p, q, .015, .03); near(e[0] / all, M.R(p, q), 2e-3);
  }
});

test('이음매에 닿은 만큼씩 나뉜다: 넘어간 에너지는 닿은 몫 × T', () => {
  const E0 = M.energy(-.01, 40, 20, .01, .022), all = E0[0] + E0[1]; near(M.passed(-1, .01, .022), 0); near(M.passed(.032, .01, .022), 1, 1e-12);
  for (const s of [.004, .01, .017, .026]) near(M.energy(s, 40, 20, .01, .022)[1] / all, M.passed(s, .01, .022) * 8 / 9, 2e-3);
});

test('문제: 90 g/m 이면 −1/2, 16배 무거우면 64% 가 넘어간다', () => {
  near(M.r(M.v(16, 10), M.v(16, 90)), -.5); near(M.T(4, 1), .64); near(M.t(4, 1) ** 2, .16); near(M.t(4, 1), .4);
});

test('두 극한: 끝없이 무거우면 −1, 끝없이 가벼우면 +1 이고 끝의 높이는 두 배', () => {
  near(M.r(1, 1e-9), -1, 1e-8); near(M.t(1, 1e-9), 0, 1e-8); near(M.r(1, 1e9), 1, 1e-8); near(M.t(1, 1e9), 2, 1e-8);
});

test('매달린 밧줄: 위로 갈수록 빠르고, 걸린 시간은 2√(L/g)', () => {
  near(M.hang.at(M.hang.time(4.9)), 4.9); near(M.hang.time(4.9), Math.SQRT2, 1e-9); let s = 0; const n = 200000; for (let i = 0; i < n; i++) s += 4.9 / n / M.hang.v((i + .5) * 4.9 / n); near(s, M.hang.time(4.9), 2e-3); assert.ok(M.hang.v(4) > M.hang.v(1));
});
