// G4-10 무한 퍼텐셜 상자 모형: node --test tests/G4-10-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/10/G4-10-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = (f, a, b, n = 20000) => { let s = 0; for (let i = 0; i < n; i++) s += f(a + (b - a) * (i + .5) / n); return s * (b - a) / n; };

test('1 nm 상자의 바닥 에너지는 0.376 eV 이고 n² 으로 커진다', () => {
  near(M.energy(1, 1), .376, 5e-4); near(M.energy(2, 1), 1.504, 1e-3); near(M.energy(3, 1), 3.384, 1e-3); near(M.energy(4, 1), 6.016, 2e-3);
  for (const n of [2, 3, 4, 5]) near(M.energy(n, 1) / M.energy(1, 1), n * n, 1e-9);
});

test('파장에서 운동량, 운동량에서 에너지가 나온다', () => {
  near(M.lam(1, 1), 2); near(M.lam(3, 1), 2 / 3); near(M.mom(1, 1), 3.313, .001);
  for (const [n, L] of [[1, 1], [2, .7], [5, 1.8]]) near((M.mom(n, L) * 1e-25) ** 2 / (2 * M.ME) / M.EV, M.energy(n, L), 1e-9);
});

test('너비가 절반이면 에너지는 4배, 2 nm 상자의 n = 2 는 1 nm 상자의 바닥과 같다', () => {
  near(M.energy(1, .5) / M.energy(1, 1), 4, 1e-9); near(M.energy(2, 2), M.energy(1, 1), 1e-12); near(M.energy(1, 1.5), .167, 5e-4); near(M.energy(1, 2), .094, 5e-4);
});

test('파동 함수는 벽에서 0, 넓이는 1이고 방정식을 만족한다', () => {
  for (const n of [1, 2, 3, 20]) { near(M.psi(n, 1, 0), 0, 1e-12); near(M.psi(n, 1, 1), 0, 1e-12); near(sum(x => M.rho(n, 1, x), 0, 1), 1, 1e-6); }
  const h = 1e-4, x = .37, n = 3, c = M.HB * M.HB / (2 * M.ME) / M.EV * 1e18; near(-c * (M.psi(n, 1, x + h) - 2 * M.psi(n, 1, x) + M.psi(n, 1, x - h)) / h / h, M.energy(n, 1) * M.psi(n, 1, x), 1e-4);
});

test('n = 2 는 가운데에서 찾을 수 없고, n 이 크면 어디서나 고르다', () => {
  near(M.rho(2, 1, .5), 0, 1e-12); near(M.chance(2, 1, 0, .5), .5, 1e-12); near(M.chance(1, 1, .4, .6), sum(x => M.rho(1, 1, x), .4, .6), 1e-7);
  near(M.chance(1, 1, .4, .6), .387, .001); near(M.chance(2, 1, .4, .6), .049, .001);
  assert.ok(Math.abs(M.chance(20, 1, .4, .6) - .2) < .01);
});

test('바닥 상태의 Δx·Δp 는 0.57ħ 로 한계보다 조금 크다', () => {
  const v = sum(x => (x - .5) ** 2 * M.rho(1, 1, x), 0, 1); near(Math.sqrt(v), M.dx(1, 1), 1e-6); near(M.dx(1, 1), .181, .001); near(M.product(1), .568, .001); assert.ok(M.product(1) > .5);
});

test('0.7 nm 상자의 2→1 은 539 nm 초록빛, 0.8 nm 는 704 nm 붉은빛', () => {
  near(M.gap(1, .7), 2.302, .002); near(M.nm(M.gap(1, .7)), 538.6, .5); near(M.nm(M.gap(1, .8)), 703.4, .7); near(M.gap(1, .8), 1.763, .002);
  near(M.nm(M.gap(1, 1)), 1099, 1); near(M.gap(1, 1), 1.128, .001);   // 적외선
  near(M.nm(M.gap(2, .9)), 534, 1); near(M.need(2, 534), .9, .001); near(M.gap(2, 1), 1.88, .001);
  near(M.freq(M.gap(1, .7)) / 1e14, 5.57, .01);
});

test('섞인 모양은 넓이 1을 지키며 좌우로 출렁인다', () => {
  for (const p of [0, 1, Math.PI]) { near(sum(x => M.slosh(1, x, p), 0, 1), 1, 1e-6); near(sum(x => x * M.slosh(1, x, p), 0, 1), M.center(1, p), 1e-6); }
  near(M.center(1, 0), .32, .001); near(M.center(1, Math.PI), .68, .001);
});

test('탄소 사슬 색소: 상자 모형이 284, 407, 532 nm 로 실제와 25 nm 안에서 맞는다', () => {
  assert.deepEqual(M.DYE.map(([c]) => Math.round(M.dye(c).nm)), [284, 407, 532]); assert.deepEqual(M.DYE.map(([c]) => M.dye(c).n), [3, 4, 5]);
  for (const [c, real] of M.DYE) assert.ok(Math.abs(M.dye(c).nm - real) < 26, `${c}: ${M.dye(c).nm}`);
});

test('10 cm 상자 속 1 g 구슬은 우주의 나이 동안 원자 크기의 100분의 1쯤 움직인다', () => {
  near(M.beadV() * 1e30, 3.31, .01); near(M.beadV() * 4.35e17 / 1e-10, .0144, .001);
});
