// P14-02 용수철의 위치 에너지 모형: node --test tests/P14-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P14/02/P14-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('200 N/m 용수철을 10 cm, 20 cm 누르면 1 J, 4 J 이 저장된다', () => {
  near(M.force(200, .1), 20); near(M.energy(200, .1), 1);
  near(M.force(200, .2), 40); near(M.energy(200, .2), 4);
  near(M.energy(200, .15), 2.25); near(M.force(200, .15), 30);
});

test('저장된 에너지는 힘을 조금씩 더한 일과 같다', () => {
  let W = 0; const n = 20000, x = .2;
  for (let i = 0; i < n; i++) W += M.force(200, x * (i + .5) / n) * x / n;
  near(W, M.energy(200, x), 1e-6);
  near(M.force(200, x) / 2 * x, M.energy(200, x));
});

test('누른 길이가 2배면 4배, 용수철 상수가 2배면 2배 높이 올라간다', () => {
  near(M.height(200, .1, .1), 1); near(M.height(200, .2, .1), 4); near(M.height(200, .15, .1), 2.25);
  near(M.height(300, .1, .1) / M.height(150, .1, .1), 2);
});

test('올라가는 동안 세 에너지의 합이 그대로다', () => {
  for (const [k, x] of [[200, .2], [100, .05], [300, .12]]) {
    const E = M.energy(k, x), S = M.shot(k, x, .1);
    for (let t = 0; t <= S.T; t += S.T / 40) { const q = M.share(k, x, .1, S.y(t)); near(q.sp + q.ke + q.pe, E, 1e-9); }
  }
});

test('시간표가 끊기지 않고 꼭대기에서 멈춘다', () => {
  for (const [k, x] of [[200, .2], [100, .05], [300, .2]]) {
    const S = M.shot(k, x, .1);
    near(S.y(S.t1 - 1e-7), x, 1e-5); near(S.y(S.t1 + 1e-7), x, 1e-5);
    near(S.y(S.T), M.height(k, x, .1), 1e-9); near(S.y(S.land), 0, 1e-9);
    near((S.y(S.t1 + 1e-6) - S.y(S.t1)) / 1e-6, M.speedAt(k, x, .1, x), 1e-3);   // 떠나는 속력
  }
});

test('2 kg 수레가 1 m/s 로 부딪치면 10 cm, 2 m/s 면 20 cm 눌린다', () => {
  near(M.squash(2, 1, 200), .1); near(M.squash(2, 2, 200), .2);
  near(M.energy(200, M.squash(2, 2, 200)), 2 * 2 * 2 / 2);
});
