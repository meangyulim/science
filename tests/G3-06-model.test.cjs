// G3-06 원형 구멍과 분해능 모형: node --test tests/G3-06-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/06/G3-06-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('베셀 함수 J₁ 이 알려진 값과 같다', () => {
  near(M.J1(1), .4400505857, 1e-9); near(M.J1(3), .3390589585, 1e-9); near(M.J1(10), .0434727462, 1e-9);
  near(M.ZERO, 3.8317059702, 1e-9);
});

test('둥근 구멍의 첫 어두운 고리는 1.22, 첫 밝은 고리는 한가운데의 1.75%', () => {
  near(M.K, 1.2197, 1e-4); near(M.airy(0), 1); near(M.airy(1), 0, 1e-12);
  let k = 0; for (let q = 1.05; q < 1.8; q += .001) k = Math.max(k, M.airy(q)); near(k, .0175, 1e-4);
  for (const q of [.13, .5, .77, 1.3, 2.41]) near(M.fast(q), M.airy(q), 5e-4);
});

test('조각 화살표: 네모난 구멍은 1.00, 둥근 구멍은 1.22 에서 한 바퀴 말려 제자리로 온다', () => {
  const end = (x, r) => Math.hypot(...M.chain(x, 400, r).at(-1));
  near(end(1, false), 0, 1e-9); near(end(M.K, true), 0, 1e-3); assert.ok(end(1, true) > .15);
  near(M.chain(0, 12, true).at(-1)[0], 1, 1e-12);
});

test('두 원반이 반지름만큼 떨어지면 가운데가 봉우리보다 약 26% 어둡다', () => {
  near(M.dip(1), .735, .002); assert.ok(M.dip(2) < .01); near(M.dip(.6), 1, 1e-9);
});

test('눈동자 3 mm 면 6.7 km, 5 mm 면 11.2 km, 6 mm 면 13.4 km 까지 두 전조등이 둘', () => {
  near(M.spread(3) * 1e4, 2.237, .001); near(M.limit(3), 6.7, .01); near(M.limit(5), 11.2, .03); near(M.limit(6), 13.4, .02);
  near(M.apart(11.2) / M.spread(5), 1, .003);
});

test('시력 1.0(1분각)이면 약 5 km 까지. 망막 위에서는 시세포 두 칸쯤', () => {
  near(M.GAP / M.SHARP / 1000, 5.2, .05); near(M.onEye(M.SHARP) / M.CONE, 1.8, .05); near(M.onEye(M.spread(3)), 3.8, .01);
});

test('허블(2.4 m, 보이는 빛)과 웹(6.5 m, 2 μm)의 분해능은 비슷하다', () => {
  near(M.secs(M.HUBBLE, .55e-6), .0577, 1e-4); near(M.secs(M.WEBB, 2e-6), .0774, 1e-4);
});

test('달 위에서: 허블은 약 107 m, 4 m 를 나누려면 지름 약 64 m', () => {
  near(M.onMoon(M.HUBBLE, .55e-6), 107.5, .1); near(M.needed(4, .55e-6), 64.5, .1);
});

test('지구 크기의 전파망원경은 약 26 마이크로각초. 블랙홀 고리 42 보다 작다', () => {
  near(M.secs(M.EARTH, 1.3e-3) * 1e6, 25.7, .1); near(M.RING / M.SEC * M.MOON * 100, 7.8, .1);
});

test('0.28각초 떨어진 두 별은 지름 약 0.5 m 부터 갈라진다', () => {
  near(1.22 * .55e-6 * M.SEC / .28, .494, .001);
});
