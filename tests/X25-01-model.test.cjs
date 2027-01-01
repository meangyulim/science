// X25-01 복사압 모형: node --test tests/X25-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X25/01/X25-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const uN = 1e6;

test('햇빛 1361 W/m² 은 검은 돛 1 m² 을 4.5 μN, 거울 돛을 9.1 μN 으로 민다', () => {
  near(M.press(M.I0, 0) * uN, 4.54, .005); near(M.press(M.I0, 1) * uN, 9.08, .005);
  near(M.unit(0, 1) / M.unit(0, 0), 2);
  near(M.press(M.I0, .8) * uN, 8.17, .01);                          // 80% 를 반사하는 돛
  near(M.press(M.I0, 1) * uN / 9.8, .926, .002);                     // 지구에서 잰 1 mg 추의 무게쯤 (mg)
});

test('거울 돛 32 m², 5 kg 우주선은 하루에 5.0 m/s, 라이트세일 2 의 가속도 0.058 mm/s² 와 같다', () => {
  const F = M.force(32, 0, 1);
  near(F * uN, 290.6, .5); near(F / 5 * 1e3, .058, .0005); near(M.gain(F), 5.02, .01);
  near(M.gain(F) * 30, 150.7, .5);
  near(M.gain(M.force(64, 0, 1)), 10.04, .02);                       // 문제: 하루 10 m/s
});

test('기운 거울 돛의 힘은 돛에 수직이고 cos² 로 준다. 검은 돛은 빛을 따라 cos 로', () => {
  for (const th of [0, 20, 45, 60, 80]) {
    const t = th * Math.PI / 180, a = M.vec(th, 1), b = M.vec(th, 0);
    near(Math.atan2(a[1], a[0]), t, 1e-12); near(M.unit(th, 1) / M.unit(0, 1), Math.cos(t) ** 2, 1e-12);
    near(b[1], 0); near(M.unit(th, 0) / M.unit(0, 0), Math.cos(t), 1e-12);
    /* 들어온 운동량 − 나간 운동량. 되튄 빛은 (−cos 2θ, −sin 2θ) 로 간다 */
    const q = M.I0 / M.C0 * Math.cos(t); near(a[0], q * (1 + Math.cos(2 * t)), 1e-18); near(a[1], q * Math.sin(2 * t), 1e-18);
  }
  near(M.unit(60, 1) / M.unit(0, 1), .25);
});

test('전하를 앞으로 미는 힘은 언제나 + 이고 평균은 가장 셀 때의 절반이다', () => {
  let sum = 0;
  for (let i = 0; i < 360; i++) { const q = M.sway(i * Math.PI / 180); assert.ok(q.F >= 0); near(q.F, q.v * q.B); near(q.F, q.v * q.E); sum += q.F; }
  near(sum / 360, .5, 1e-9);
});

test('빛과 중력의 비는 거리와 상관없고 크기와 밀도에 반비례한다', () => {
  near(M.BAL, .574, .002); near(M.beta(.57, 1), 1.007, .005); near(M.beta(.23, 2.5), 1, .01);
  near(M.beta(.5, 2.5) / M.beta(1, 2.5), 2); near(M.beta(1, 1) / M.beta(1, 4), 4);
  /* 힘을 따로 셈해 나누기 */
  for (const r of [.5, 1, 5]) { const a = 1e-6, d = 2500, m = 4 / 3 * Math.PI * a ** 3 * d, light = M.light(r) / M.C0 * Math.PI * a * a, g = M.GM * m / (r * M.AU) ** 2; near(light / g, M.beta(1, 2.5), 1e-6); }
  near(M.G1, 5.93, .01); near(M.LUM / 1e26, 3.828, .005);
  /* 8조각으로 나누면 질량의 합은 그대로, 빛을 받는 넓이의 합은 2배 */
  near(8 * .5 ** 3, 1); near(8 * .5 ** 2, 2); near(64 * .25 ** 2, 4);
});

test('원 궤도에서 놓은 알갱이: β 0.5 부터 떠나고, 그 아래면 r/(1 − 2β) 까지 간다', () => {
  for (const [r, b] of [[1, .2], [1, .3], [.6, .1]]) {
    const P = M.release(r, b, 4, 1600, 40), R = P.map(([x, y]) => Math.hypot(x, y));
    near(Math.max(...R), M.far(r, b), .004); near(Math.min(...R), r, .002);
  }
  assert.equal(M.far(1, .5), Infinity);
  for (const b of [.5, .7, 1]) { const P = M.release(1, b, 12, 2400, 20), R = P.map(([x, y]) => Math.hypot(x, y)); assert.ok(R[2400] > R[2000] && R[2400] > 6, `${b}`); }
  const P = M.release(1, 1, 1, 100); near(P[100][1], -1, 1e-9); near(P[100][0], 2 * Math.PI, 1e-6);      // β = 1 이면 곧장
});

test('적분하는 동안 에너지와 각운동량이 지켜진다', () => {
  for (const b of [0, .2, .5]) {
    const k = M.MU * (1 - b), s = [0, -1, Math.sqrt(M.MU), 0], E = (x, y, u, v) => (u * u + v * v) / 2 - k / Math.hypot(x, y), L = (x, y, u, v) => x * v - y * u, e = M.fly(...s, b, 3, 600, 20).end;
    near(E(...e), E(...s), 2e-3); near(L(...e), L(...s), 1e-9);
  }
});

test('혜성에서 놓은 큰 알갱이는 혜성을 따라가고 작은 알갱이는 태양 반대쪽으로 처진다', () => {
  const C = M.comet(), D = 70; assert.equal(C.length, 2 * D + 1); near(C[D][1], -.6); near(C[0][1], C[2 * D][1], 1e-9); near(C[0][0], -C[2 * D][0], 1e-9);
  const P = M.dust(C, [0, 1], 2, 60), at = b => P.find(q => q.b === b && q.i === D - 10), j = 30;
  const c = C[D - 10 + j], z = at(0).p[j], s = at(1).p[j];
  near(Math.hypot(z[0] - c[0], z[1] - c[1]), 0, .002);
  assert.ok(Math.hypot(...s) > Math.hypot(c[0], c[1]) + .1);
});
