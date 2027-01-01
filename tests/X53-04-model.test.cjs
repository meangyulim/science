// X53-04 양자 조화 진동자 모형: node --test tests/X53-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X53/04/X53-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('파동 함수의 넓이의 합은 1이고 서로 다른 칸은 겹치지 않는다', () => {
  for (const n of [0, 1, 2, 5, 12, 20, 30]) near(M.add(x => M.rho(n, x), -14, 14, 6000), 1, 1e-8);
  near(M.add(x => M.phi(0, x) * M.phi(2, x), -12, 12, 4000), 0, 1e-9);
  near(M.add(x => M.phi(3, x) * M.phi(4, x), -12, 12, 4000), 0, 1e-9);
});

test('쏘기 방법으로 찾은 에너지는 0.5, 1.5, 2.5, 3.5 ħω 로 고르다', () => {
  for (let n = 0; n < 4; n++) near(M.find(n + .2, n + .8), n + .5, 1e-5);
});

test('맞는 값보다 작으면 위로, 크면 아래로 터지고 칸마다 번갈아 바뀐다', () => {
  assert.ok(M.tail(.45) > 0 && M.tail(.55) < 0 && M.tail(1.45) < 0 && M.tail(1.55) > 0 && M.tail(2.45) > 0 && M.tail(2.55) < 0);
  assert.equal(M.near(.5), 0); assert.equal(M.near(2.5), 2); assert.equal(M.near(.55), null);
});

test('바닥 상태가 고전에서 갈 수 없는 곳에 있을 확률은 약 15.7%이고 칸이 높을수록 준다', () => {
  near(M.outside(0), .1573, 1e-4);   // 1 − erf(1)
  near(M.outside(1), .1116, 1e-4); near(M.outside(2), .0951, 1e-4);
  for (let n = 1; n <= 30; n++) assert.ok(M.outside(n) < M.outside(n - 1));
});

test('위치와 운동량의 퍼짐: 평균 x² 은 n + ½, 바닥 에너지는 폭을 바꾼 것 가운데 가장 작다', () => {
  for (const n of [0, 1, 4]) near(M.add(x => x * x * M.rho(n, x), -12, 12, 4000), n + .5, 1e-8);
  near(M.cost(1).E, .5); near(M.cost(1).K, M.cost(1).U);
  for (let s = .3; s < 3; s += .05) assert.ok(M.cost(s).E >= .5 - 1e-12);
  near(M.cost(2).E, 1.0625);
});

test('큰 n 에서 확률은 고전 진동자를 닮는다', () => {
  const q = M.add(x => M.rho(30, x), -3, 3, 4000), c = 2 * Math.asin(3 / M.edge(30)) / Math.PI;
  near(q, c, .02);
  assert.ok(Math.abs(M.add(x => M.rho(0, x), -.5, .5) - 2 * Math.asin(.5) / Math.PI) > .15);
});

test('전자가 4 N/m 에 매이면 한 칸 1.38 eV, 세기가 4배면 칸은 2배', () => {
  near(M.hw(4), 1.379, .001); near(M.hw(6) / M.hw(1.5), 2, 1e-12); near(M.unit(4), .235, .001); near(M.unit(1.5) / M.unit(6), Math.SQRT2, 1e-12);
});

test('CO 흡수선 2143 cm⁻¹ 에서 용수철 상수 약 1900 N/m, 산소 18 이면 약 2092 cm⁻¹', () => {
  const [co, no, hcl] = M.MOL, u = m => M.mu(m.ma, m.mb);
  near(M.spring(co.v, u(co)), 1855, 3); near(M.spring(2170, u(co)), 1902, 3);
  near(M.spring(no.v, u(no)), 1548, 4); near(M.spring(hcl.v, u(hcl)), 481, 2);
  near(M.quantum(2143), .2657, .0002); near(M.size(co.v, u(co)), 4.79, .02);
  near(M.shift(2143, u(co), M.mu(12, 17.9992)), 2091, 1.5);
});

test('1000번 찾은 자리는 넓이가 알려 준 만큼 나온다', () => {
  const f = M.finds(0, 1000), k = f.filter(x => Math.abs(x) > 1).length;
  near(k / 1000, M.outside(0), .03);
});
