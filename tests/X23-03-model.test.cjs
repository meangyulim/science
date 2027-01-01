// X23-03 벡터 퍼텐셜 모형: node --test tests/X23-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X23/03/X23-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('10 mT 코일(반지름 2 cm)의 선속은 12.57 μWb, 벽에서 100 μT·m, 4 cm 에서 50 μT·m', () => {
  near(M.flux(10, 2), 12.566, 1e-3); near(M.flux(10, 6), M.flux(10, 2)); near(M.pot(10, 2), 100, 1e-9); near(M.pot(10, 4), 50, 1e-9); near(M.pot(10, 1), 50, 1e-9); near(M.pot(-10, 4), -50, 1e-9); near(M.pot(10, 0), 0);
});

test('소용돌이치는 정도(회전)를 재면 안에서는 B, 밖에서는 0 이다', () => {
  const h = 1e-4, curl = (x, y) => ((M.at(10, x + h, y)[1] - M.at(10, x - h, y)[1]) - (M.at(10, x, y + h)[0] - M.at(10, x, y - h)[0])) / (2 * h * .01) * 1e-3;   // μT → mT
  for (const [x, y] of [[0, 0], [.8, .9], [-1.2, .4]]) near(curl(x, y), 10, 1e-5);
  for (const [x, y] of [[3, 0], [2.5, -2.2], [-4, 3]]) near(curl(x, y), 0, 1e-5);
});

test('고리를 따라 더한 값은 둘러싼 선속이고, 코일을 둘러싸지 않으면 0 이다', () => {
  for (const r of [1, 2.5, 4, 6]) near(M.sum(10, 0, 0, r).at(-1), M.flux(10, r), 1e-9);
  near(M.sum(10, .7, -.5, 4, 2000).at(-1), M.flux(10, 4), 1e-6);
  const S = M.sum(10, 4.4, 0, 1.7, 2000); near(S.at(-1), 0, 1e-6); assert.ok(Math.max(...S.map(Math.abs)) > .5);
});

test('모든 자리에 같은 화살표를 더해도 한 바퀴 합은 그대로다', () => { for (const c of [[40, 0], [-25, 60]]) near(M.sum(10, 0, 0, 4, 360, c).at(-1), M.flux(10, 4), 1e-9); });

test('문제: 0.2 T, 반지름 1 cm 코일에서 5 cm 떨어진 곳은 200 μT·m', () => { near(M.pot(200, 5, 1), 200, 1e-9); near(200 * .5 * 5 * 10, 5000); });

test('물살에 빗대면 바깥 조각은 1/r² 로 느리게 돌고 제자리에서는 돌지 않는다', () => {
  near(M.turn(1), 1); near(M.turn(4), .25); near(M.own(1), 1); near(M.own(3), 0);
  for (const r of [.5, 1.5, 3, 5]) near(M.pot(10, r) / r / (M.pot(10, 1) / 1), M.turn(r), 1e-12);
});

test('0.01초에 10 mT 를 키우면 4 cm 자리의 전기장은 5 mV/m, 한 바퀴 기전력은 1.26 mV', () => { near(M.elec(1000, 4), -5, 1e-12); near(M.emf(1000, 4), -1.2566, 1e-4); near(M.elec(1000, 4) * M.around(4) * .01, M.emf(1000, 4), 1e-12); });

test('줄 간격은 λL/d, 선속 h/e 마다 꼭 한 칸 밀린다', () => {
  near(M.gap(1), 5, 1e-12); near(M.gap(.5), 10, 1e-12); near(M.shift(.5, 1), 2.5, 1e-12); near(M.HE, 4.1357e-15, 1e-19); near(M.wb(.25), 1.034e-15, 1e-18);
  for (const y of [-7, 0, 3.3]) near(M.light(y, 1, 1), M.light(y, 1, 0), 1e-12);
  near(M.light(0, 1, .5), 0, 1e-12); near(M.light(2.5, 1, .5), M.hill(2.5), 1e-12);
});

test('두 길의 길이와 A 를 따라 더한 위상을 직접 셈해도 같은 자리가 가장 밝다', () => {
  /* 위 틈 (0, +d/2), 아래 틈 (0, −d/2), 코일은 그 사이. 전자는 음전하, 선속은 보는 사람 쪽 */
  const d = 1e-6, L = 1, lam = 5e-12, F = .3, mid = y => {
    const up = Math.hypot(L, y - d / 2), dn = Math.hypot(L, y + d / 2), path = (up - dn) / lam * 360;
    const a = Math.atan2(y, L), eu = M.extra(F, Math.PI, a), ed = M.extra(F, -Math.PI, a);
    return path + eu - ed;                                         // 위 길의 위상 − 아래 길의 위상
  };
  near(mid(M.shift(F, 1) * 1e-6), 0, .02); near(M.extra(F, Math.PI, 0) - M.extra(F, -Math.PI, 0), M.phase(F), 1e-9);
  assert.ok(M.extra(F, Math.PI, 0) > 0 && M.extra(F, -Math.PI, 0) < 0);
});

test('전자가 내려앉는 자리는 밝기를 따른다', () => {
  const P = M.hits(4000, 1, .5), bright = P.filter(p => Math.abs(p[0] - 2.5) < .6).length, dark = P.filter(p => Math.abs(p[0]) < .6).length;
  assert.ok(bright > 15 * dark, `${bright} ${dark}`); assert.ok(P.every(p => Number.isFinite(p[0]) && Math.abs(p[0]) <= 22));
});
