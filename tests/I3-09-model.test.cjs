// I3-09 상대론적 운동량과 에너지 모형: node --test tests/I3-09-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/I3/09/I3-09-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('0.5 MeV 를 주면 0.863c, 15 MeV 를 줘도 0.9995c', () => {
  near(M.gam(.5), 1.978, .001); near(M.beta(.5), .863, .001); near(M.newton(.5), 1.399, .001);
  near(M.gam(15), 30.35, .01); near(M.beta(15), .99946, 1e-5); near(M.newton(15), 7.66, .01);
  near(M.flight(1), 28.02, .01); near(M.flight(M.beta(.5)), 32.5, .05); near(M.flight(M.beta(15)), 28.03, .01);
  for (let K = .1; K < 1000; K *= 1.7) assert.ok(M.beta(K) < 1);
});

test('베르토치가 잰 값은 뉴턴의 값이 아니라 계산한 곡선 곁에 있다', () => {
  for (const [K, v2] of M.DATA) {
    assert.ok(Math.abs(v2 - M.beta(K) ** 2) < .1 * M.beta(K) ** 2, `${K} MeV`);   // 실험의 오차 약 10%
    assert.ok(M.newton(K) ** 2 > 1.9);
  }
});

test('운동량 = γ × m × v 이고, 에너지로 구한 값과 같다', () => {
  for (const K of [.1, .5, 3, 15]) near(M.mom(K), M.gam(K) * M.ME * M.beta(K), 1e-12);
  for (const q of [.5, 1, 4]) near(M.gamP(q) * M.betaP(q), q, 1e-12);            // 네모의 넓이: 폭 v, 높이 γ
  near(M.betaP(1), .7071, 1e-4); near(M.betaP(4), .9701, 1e-4);
});

test('속력 × 늘어난 운동량을 조금씩 더하면 (γ − 1)mc² 이다', () => {
  for (const q of [.5, 2, 5]) near(M.strips(q, 4000).at(-1)[3], M.gamP(q) - 1, 1e-6);
  near(M.strips(.01, 1000).at(-1)[3], .01 ** 2 / 2, 1e-8);                       // 느리면 ½mv²
});

test('같은 힘으로 밀 때 빨라지는 정도는 1/γ³', () => {
  for (const g of [1, 2, 3]) { const q = Math.sqrt(g * g - 1), d = 1e-6; near((M.betaP(q + d) - M.betaP(q)) / d, M.easy(g), 1e-5); }
  near(M.easy(2), 1 / 8);
});

test('문제: γ = 2 면 0.866c, 0.99c 를 넘기는 가장 작은 에너지는 3.5 MeV', () => {
  near(M.beta(M.ME), .8660, 1e-4); near(M.newton(M.ME), 1.414, 1e-3);
  assert.ok(M.beta(3) < .99 && M.beta(3.5) > .99);
  near((1 / Math.sqrt(1 - .99 ** 2) - 1) * M.ME, 3.11, .01);
  near(30 / 15, 2);
});

test('에너지 삼각형: 1.2 와 0.511 이면 1.30, 빛은 E = pc', () => {
  near(M.total(1.2, M.ME), 1.304, .001); near(M.total(.7, M.ME), .867, .001); near(M.kin(.7, M.ME), .356, .001); near(M.speed(.7, M.ME), .808, .001);
  near(M.total(1.2, 0), 1.2); near(M.speed(1.2, 0), 1);
  near(M.kin(2, M.ME), M.total(2, M.ME) - M.ME, 1e-12);
  near(M.total(M.mom(3), M.ME), 3 + M.ME, 1e-12);
  near(M.kin(3, M.MP), .0048, 1e-4);                                             // 양성자는 거의 멈춘 에너지뿐
});

test('전자와 양전자를 만들려면 1.022 MeV, LHC 양성자는 빛보다 1초에 약 3 m 뒤진다', () => {
  near(M.PAIR, 1.022);
  const g = 6.8e6 / M.MP;
  near(g, 7247, 1); near(M.behind(g), 2.85, .02);
});
