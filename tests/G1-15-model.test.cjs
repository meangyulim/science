// G1-15 카르노 기관 모형: node --test tests/G1-15-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/15/G1-15-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('600 K 와 300 K 사이: 1200 J 가운데 600 J 이 일, 600 J 을 버리고 효율 50%', () => {
  near(M.dump(600, 300), 600); near(M.work(600, 300), 600); near(M.eff(600, 300), .5);
  near(M.work(500, 300), 480); near(M.eff(500, 300), .4); near(M.dump(750, 300), 480); near(M.dump(800, 320), 480);
});

test('네 과정이 끊기지 않고 처음으로 돌아오며, 고리의 넓이가 한 일과 같다', () => {
  for (const [H, L] of [[600, 300], [400, 350], [800, 250]]) {
    for (let k = 0; k < 4; k++) { const p = M.at(H, L, k, 1), q = M.at(H, L, (k + 1) % 4, 0); near(p.V, q.V, 1e-9); near(p.T, q.T, 1e-9); near(p.P, q.P, 1e-9); if (k < 3) { near(p.got, q.got, 1e-9); near(p.W, q.W, 1e-9); } }
    let A = 0; const n = 4000; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const p = M.at(H, L, k, i / n), q = M.at(H, L, k, (i + 1) / n); A += (p.P + q.P) / 2 * 100 * (q.V - p.V); }
    near(A, M.work(H, L), .01); near(M.at(H, L, 3, 1).W, M.work(H, L), 1e-9);
  }
});

test('단열 과정에서는 PV^(5/3) 이 그대로, 두 등온 과정의 부피 비가 같다', () => {
  const s = u => { const p = M.at(600, 300, 1, u); return p.P * p.V ** (5 / 3); }; near(s(0), s(1), 1e-9); near(s(0), s(.4), 1e-9);
  const C = M.corner(600, 300); near(C.b / C.a, C.c / C.d, 1e-12); near(C.b / C.a, 2.62, .005); near(C.y, 2.83, .005);
});

test('받은 열과 버린 열의 비가 절대 온도의 비: 엔트로피 2.0 을 잃고 2.0 을 얻는다', () => {
  near(M.lost(600), 2); near(M.gain(M.dump(600, 300), 300), 2); near(M.total(600, 300, 600), 0);
  near(M.total(600, 300, 900), 1); near(M.total(600, 300, 300), -1); near(M.total(600, 300, 0), -2);
  for (const [H, L] of [[450, 300], [800, 260]]) near(M.total(H, L, M.dump(H, L)), 0, 1e-12);
});

test('10 K 을 바꾼다면 차가운 쪽을 낮추는 편이 낫다', () => { near(M.eff(600, 290) * 100, 51.7, .05); near(M.eff(610, 300) * 100, 50.8, .05); });
test('127 ℃와 27 ℃ 사이의 한계는 25%, 섭씨로 나누면 79%가 되어 틀린다', () => { near(M.eff(400, 300), .25); near(1 - 27 / 127, .79, .005); });
test('600 ℃ 증기와 30 ℃ 냉각수 사이의 한계는 65%', () => near(M.eff(873, 303) * 100, 65.3, .05));
