// X52-01 중첩 상태의 시간 변화 모형: node --test tests/X52-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X52/01/X52-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = (f, N = 4000) => { let s = 0; for (let i = 0; i < N; i++) s += f((i + .5) / N) / N; return s; };

test('폭 1 nm 상자의 에너지와 출렁이는 시간', () => {
  near(M.E1, .376, 5e-4); near(M.En(2), 1.504, 1e-3); near(M.beat(1, 2), 3.666, 2e-3);
  near(M.turn(1) / M.turn(2), 4); near(1 / M.beat(1, 2), 1 / M.turn(2) - 1 / M.turn(1));
  near(M.beat(1, 2) / M.beat(2, 3), 5 / 3); near(M.beat(2, 3), 2.2, 1e-2); near(M.beat(1, 3), 1.375, 1e-2);
});

test('확률의 합은 언제나 1 이고, 평균 위치는 적분과 같다', () => {
  for (const [a, b] of M.PAIR) for (const p of [0, .2, .5, 1]) for (const d of [0, 1, Math.PI]) {
    near(sum(x => M.rho(a, b, p, x, d)), 1, 1e-6); near(sum(x => x * M.rho(a, b, p, x, d)), M.mean(a, b, p, d), 1e-6);
  }
  for (const q of [0, 1, 2, 3]) for (const u of [0, .13, .5]) near(sum(x => M.evolve(q, u, x, 48), 1500), 1, 2e-3);
});

test('상태 하나만 있으면 확률은 시간에 따라 바뀌지 않고, L/3 과 2L/3 에서는 완전히 지워지기도 한다', () => {
  for (const x of [.2, .5, .7]) { near(M.rho(1, 2, 0, x, 0), M.rho(1, 2, 0, x, 2)); near(M.rho(1, 2, 1, x, 0), M.rho(1, 2, 1, x, 2)); }
  near(M.rho(1, 2, .5, 2 / 3, 0), 0, 1e-12); near(M.rho(1, 2, .5, 1 / 3, Math.PI), 0, 1e-12); near(M.rho(1, 2, .5, 1 / 3, 0), 3, 1e-12);
});

test('출렁이는 폭: 반반이 가장 크고 1과 3은 0, 문제의 답은 20% 또는 80%', () => {
  near(M.swing(1, 2, .5), 32 / (9 * Math.PI ** 2), 1e-12); assert.equal(M.swing(1, 3, .5), 0);
  near(M.swing(1, 2, .2), .288, 5e-4); near(M.swing(1, 2, .8), M.swing(1, 2, .2));
  for (let p = 0; p <= 100; p += 5) { assert.ok(M.swing(1, 2, p / 100) <= M.swing(1, 2, .5) + 1e-12); if (p !== 20 && p !== 80) assert.ok(Math.abs(M.swing(1, 2, p / 100) - .288) > .02); }
});

test('처음 모양을 나눈 값: 왼쪽 절반은 36 · 50 · 13%, 가운데 절반과 포물선에는 둘째 상태가 없다', () => {
  near(M.prob(0, 1), .5, 1e-6); near(M.prob(0, 2), .5, 1e-6);
  near(M.coef(1)[0], 4 * Math.SQRT2 / (3 * Math.PI), 1e-5); near(M.prob(1, 1), 32 / (9 * Math.PI ** 2), 1e-5); near(M.prob(1, 2), .5, 1e-5); near(M.prob(1, 3), 32 / (25 * Math.PI ** 2), 1e-5);
  near(M.prob(2, 1), 2 * 32 / (9 * Math.PI ** 2), 1e-5); near(M.prob(2, 2), 0, 1e-12); near(M.prob(3, 2), 0, 1e-12); near(M.prob(3, 1), 960 / Math.PI ** 6, 1e-5);
  for (const q of [0, 1, 2, 3]) near(M.coef(q).reduce((s, c) => s + c * c, 0), 1, 1e-3);
});

test('평균 에너지: 확률로 더한 값과 모양에서 바로 구한 값이 같고, 80 : 20 은 0.60 eV', () => {
  for (const q of [0, 1, 2, 3]) near(M.coef(q).reduce((s, c, i) => s + c * c * M.En(i + 1), 0) / M.avg(q), 1, .02);
  near(.8 * M.En(1) + .2 * M.En(2), .6016, 1e-3); near(M.avg(0), .94, 1e-3); near(M.avg(1), M.H && 1.504, 1e-3);
});

test('되풀이해 재면 |c|² 로 간다. 바닥 바늘이 한 바퀴 돌면 처음 모양으로 돌아온다', () => {
  for (const q of [0, 1, 2, 3]) { near(M.count(q, 1000, 1) / 1000, M.prob(q, 1), .04); near([1, 2, 3, 4].reduce((s, n) => s + M.count(q, 100, n), 0), 100); }
  for (const x of [.1, .3, .6]) near(M.evolve(1, 0, x), M.evolve(1, 1, x), 1e-9);
});
