// G4-15 플라스마와 핵융합로 모형: node --test tests/G4-15-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/15/G4-15-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('1억 도의 중수소 핵은 1초에 약 1,100 km, 3.5 T 에서 반지름 0.66 cm 로 감돈다', () => {
  near(M.speed(1), 1113, 1); near(M.radius(3.5, 1), .66, .005); near(M.turns(3.5, 1), 75, .5);
  near(M.radius(3.5, 1) / M.radius(3.5, 1, M.ME), 60.6, .1);                  // 전자의 원은 60분의 1
  near(M.radius(3.5, 1) / 100, M.speed(1) * 1000 / (2 * Math.PI * M.hz(3.5)), 1e-9); // 한 바퀴 = 2πr ÷ v
});

test('온도 4배에 자기장 2배면 반지름은 그대로, 1.5억 도에서 0.6 cm 안에 들려면 5 T', () => {
  near(M.radius(5, 2), M.radius(2.5, .5), 1e-12);
  near(M.radius(3, 4) / M.radius(3, 1), 2, 1e-12); near(M.radius(6, 1) / M.radius(3, 1), .5, 1e-12);
  assert.ok(M.radius(5, 1.5) <= .6 && M.radius(4.5, 1.5) > .6); near(M.radius(5, 1.5), .57, .005);
});

test('도넛 안쪽 자기장이 세면 이온은 위로, 전자는 아래로 밀린다', () => {
  const a = M.drift(1).pop(), b = M.drift(-1).pop();
  assert.ok(a[1] > 1 && b[1] < -1); near(a[1], -b[1], 1e-6); assert.ok(Math.abs(a[0]) < .3);
  /* 고른 자기장(도넛이 아주 큼)에서는 제자리에서 돈다 */
  const c = M.drift(1, 5, 1e6).pop(); near(Math.hypot(...c), 0, .03);
});

test('중수소와 삼중수소의 반응 빠르기: 10 keV 에서 1.14e-22, 20 keV 에서 4.3e-22 m³/s', () => {
  const T = k => k / M.kev(1);
  near(M.rate(T(10)) * 1e22, 1.136, .01); near(M.rate(T(20)) * 1e22, 4.33, .03); near(M.rate(T(1)) * 1e27, 6.86, .05);
  near(M.kev(1), 8.62, .01); near(M.fusion(2) / M.fusion(.5), 44, .5); near(M.fusion(1) / M.fusion(.5), 9.7, .1);
});

test('17.6 MeV 를 1 대 4 로 나누면 헬륨 3.5, 중성자 14.1', () => { near(M.EA, 3.52); near(M.EN, 14.08); near(M.EA + M.EN, 17.6); });

test('가두는 시간이 10배면 새는 열이 약 10분의 1', () => {
  near(M.leak(1, .1), 4.2, .05); near(M.leak(1, 1), .43, .005); near(M.leak(1, 1) / M.leak(1, .1), .1, .005);
  near(M.cool(1, .1, .1), 1 / Math.E, 1e-9);
});

test('로슨 조건: 불붙는 선은 1.6억 도쯤에서 약 3 × 10²¹ keV·s/m³', () => {
  const low = Q => { let b = [Infinity, 0]; for (let T = .5; T < 6; T += .01) b = M.triple(T, Q) < b[0] ? [M.triple(T, Q), T] : b; return b; };
  const [v, T] = low(Infinity); near(v / 1e21, 2.95, .1); near(T, 1.65, .05); near(low(1)[0] / 1e20, 4.67, .1);
  /* 이득의 식과 같은 뜻인지: 그 곱을 주면 이득이 바로 1배 */
  for (const t of [1, 1.5, 3]) near(M.gain(t, M.triple(t, 1) / (M.N * M.kev(t))), 1, .01);
  /* 밀도가 절반이면 시간은 2배 */
  near(M.product(1.5, 4, M.N / 2), M.product(1.5, 2)); near(M.product(15 / M.kev(1), 2) / 1e21, 3, 1e-9);
});

test('1.5억 도에서 10배를 넘기는 가장 짧은 칸은 2초', () => {
  near(M.gain(1.5, 1), 4.1, .05); near(M.gain(1.5, 2), 35, .5); assert.ok(M.gain(1.5, 5) === M.TOP);
  assert.equal(M.STEP.findIndex(t => M.gain(1.5, t) > 10), 7); near(M.tau(7), 2, 1e-9);
  for (let i = 0; i < 9; i += .25) assert.ok(M.tau(i + .25) > M.tau(i));
});

test('장치: KSTAR 의 플라스마는 약 3 mg, 큰 장치일수록 열이 오래 갇힌다', () => {
  near(M.mass(1.8, .5, 2, 4.8e19), 2.9, .1);
  M.DEV.forEach((d, i) => { if (i) assert.ok(d.tau > M.DEV[i - 1].tau && d.R > M.DEV[i - 1].R); });
  M.LONG.forEach(([y, s], i) => { if (i) assert.ok(y > M.LONG[i - 1][0] && s > M.LONG[i - 1][1]); }); near(48 / 1.5, 32);
});
