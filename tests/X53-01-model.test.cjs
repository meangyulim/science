// X53-01 고리 위의 입자 모형: node --test tests/X53-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X53/01/X53-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('벤젠 반지름 0.139 nm: E₁ = 1.97 eV, 전자 여섯이 흡수하는 빛은 5.9 eV, 약 210 nm', () => {
  near(M.E1(.139), 1.972, 1e-3); near(M.gap(.139), 5.916, 2e-3); near(M.gap(.139), 3 * M.E1(.139), 1e-12); near(M.light(M.gap(.139)), 209.6, .1); near(M.gap(.14), 5.832, 2e-3); near(M.light(M.gap(.14)), 212.6, .1); near(M.energy(2, .14), 7.78, .01);
});

test('n = 0 이면 에너지가 0 이고, ±n 은 에너지가 같다', () => {
  assert.equal(M.energy(0, .2), 0); for (const n of [1, 2, 3]) near(M.energy(n, .2), M.energy(-n, .2)); near(M.energy(2, .2) / M.energy(1, .2), 4);
});

test('정수일 때만 한 바퀴 돌아 이어진다', () => { for (const n of [0, 1, 2, 3]) near(M.miss(n), 0, 1e-12); near(M.miss(2.5), 2); assert.ok(M.miss(1.9) > .1); });

test('파장에서 얻은 운동량과 에너지가 맞는다: p = h/λ, E = p²/2m', () => {
  for (const [n, r] of [[1, .1], [2, .139], [-3, .25]]) { const p = M.H / (M.wave(n, r) * 1e-9); near(p * 1e24, M.mom(n, r), 1e-9); near(p * p / (2 * M.ME) / M.Q, M.energy(n, r), 1e-9); }
});

test('문제: 둘레 L 인 고리의 n = 1 은 길이 L 인 상자 바닥의 4배다', () => { for (const L of [.5, 1]) near(M.energy(1, L / (2 * Math.PI)) / M.box(1, L), 4, 1e-9); });

test('문제: n = 2, 반지름 0.2 nm 는 n = 1, 0.1 nm 와 에너지가 같다(3.8 eV). 반지름이 두 배면 흡수하는 파장은 4배', () => {
  near(M.energy(2, .2), M.energy(1, .1), 1e-12); near(M.energy(1, .1), 3.81, .001); near(M.light(M.gap(.278)) / M.light(M.gap(.139)), 4, 1e-9);
});

test('전자 여섯은 0 에 둘, ±1 에 넷', () => { assert.deepEqual(M.fill(6), [0, 0, 1, -1, 1, -1].map(v => v)); near(M.total(6, .139), 4 * M.E1(.139), 1e-12); });

test('선속: h/e 마다 같은 에너지가 되풀이되고, ±1 이 4F 만큼 갈라진다', () => {
  for (const F of [0, .3, .7]) for (const n of [-1, 0, 2]) near(M.energy(n, 50, F), M.energy(n + 1, 50, F + 1), 1e-18);
  near((M.energy(-1, 50, .3) - M.energy(1, 50, .3)) / M.E1(50), 1.2, 1e-9); near(M.low(.5), .25); near(M.low(1), 0); near(M.energy(-1, 50, -1), 0);
});

test('고리를 잘게 잘라 이웃 사이 위상으로 선속을 넣어 셈해도 같은 에너지다', () => { for (const F of [0, .3, .5, 1]) for (const n of [-1, 0, 1, 2]) near(M.chain(n, F), (n - F) ** 2, 1e-4); });

test('부호: 아래로 향하는 선속을 키우면 시계 반대로 도는 전자는 느려진다(유도 전기장으로 셈)', () => {
  /* 아래로 커지는 선속 → 위에서 보아 시계 반대 방향의 전기장 E = (dΦ/dt)/2πr → 전자(−e)는 시계 방향으로 밀린다 */
  const r = 50e-9, F = .3, L0 = M.HB, dL = -M.Q * (F * M.HE / (2 * Math.PI * r)) * r; near((L0 + dL) / M.HB, 1 - F, 1e-12);
});

test('문제: 반지름 50 nm 고리에 선속 h/e 를 꿰는 자기장은 0.53 T, E₁ 은 15 μeV', () => { near(M.field(1, 50), .5266, 1e-3); near(M.E1(50) * 1e6, 15.24, .01); });
