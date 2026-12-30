// G2-11 전자기파의 발생 모형: node --test tests/G2-11-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/11/G2-11-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const like = (a, b, e = 1e-3) => assert.ok(Math.abs(a / b - 1) <= e, `${a} ≠ ${b}`);

test('두 상수로 구한 빛의 속력 2.998 × 10⁸ m/s, 100 MHz 는 파장 3 m · 안테나 1.5 m', () => {
  like(M.C0, 2.99792e8, 1e-5); like(M.lam(100), 3, 1e-3); like(M.half(100), 1.5, 1e-3); like(M.tune(1), 150, 1e-3);
});

test('전기력선의 식: 흔들리는 쌍극자의 전기장이 곡선에 접한다', () => {
  /* 전기장을 따로 구한다: 쌍극자 cos ωt 의 정확한 장 (kr = x, 가우스 단위의 상수는 뺐다) */
  const E = (x, th, ph) => { const c = Math.cos(x - ph), s = Math.sin(x - ph); return [2 * Math.cos(th) * (c / x ** 3 + s / x ** 2), Math.sin(th) * (c / x ** 3 + s / x ** 2 - c / x)]; };
  let n = 0;
  for (const ph of [.3, 1.9, 4.4]) for (const c of [.2, .6, -.4]) for (const L of M.lines(c, ph, .8, 16, .01)) for (let i = 5; i < L.p.length - 6; i += 37) {
    const [x, th] = L.p[i], [x2, t2] = L.p[i + 1], [x1, t1] = L.p[i - 1];
    near(Math.sin(th) ** 2 * M.wave(x, ph), c, 1e-9);
    if (th > 1.35) continue;                                     // 꺾이는 끝은 차분이 거칠다
    const [er, et] = E(x, th, ph), dr = x2 - x1, dt = (t2 - t1) * x, cr = (er * dt - et * dr) / (Math.hypot(er, et) * Math.hypot(dr, dt));
    near(cr, 0, 2e-2); n++;
  }
  assert.ok(n > 60);
});

test('멀리 간 고리는 빛의 속력으로 나아간다: 한 번 흔들리는 동안 한 파장', () => {
  const top = ph => { const L = M.lines(.9, ph, 12, 40, .02).filter(l => !l.cut && !l.open)[0]; return (L.p[0][0] + L.p.at(-1)[0]) / 2; };
  near(top(1.2) - top(1), .2, 3e-3);                             // x − φ 가 그대로
  const L = M.lines(.5, 0, 40, 70, .02).filter(l => !l.cut && !l.open); near(L[1].p[0][0] - L[0].p[0][0], 2 * Math.PI, 2e-2);
});

test('고르게 달리는 전하의 전기력선은 지금 자리에서 곧게 뻗고, 갑자기 움직이면 껍질에서만 꺾인다', () => {
  const u = {pos: s => .4 * s, vel: () => .4}, t = 5, a = 1.1, P = [4.5, 2, -3].map(s => M.news(a, s, t, u.pos, u.vel)), k = P.map(p => p[1] / (p[0] - 2));
  near(k[0], k[1]); near(k[1], k[2]);
  const q = M.push(.4, .5), out = M.news(a, -1, t, q.pos, q.vel), inn = M.news(a, 2, t, q.pos, q.vel), now = q.pos(t);
  near(out[1] / out[0], Math.tan(a)); near(Math.hypot(...out), 6);   // 아직 소식을 못 받은 바깥: 처음 자리에서 곧게
  const b = M.news(a, 4, t, q.pos, q.vel); near(inn[1] / (inn[0] - now), b[1] / (b[0] - now), 1e-9);
});

test('안테나를 보는 방향: 옆은 1, 축 쪽은 0, 30° 는 4분의 1', () => {
  near(M.power(90), 1); near(M.power(0), 0); near(M.power(30), .25); near(M.amp(30), .5); near(M.power(45), .5);
});

test('두 네모의 법칙은 빛의 속력에서만 함께 맞고, 그때 E = cB', () => {
  for (const E of [150, 300, 900]) { like(M.byFaraday(E, M.C0), M.byMaxwell(E, M.C0), 1e-12); assert.ok(M.byFaraday(E, 2e8) > M.byMaxwell(E, 2e8)); assert.ok(M.byFaraday(E, 4e8) < M.byMaxwell(E, 4e8)); }
  like(M.byFaraday(300, 3e8) * 1e6, 1); like(M.byFaraday(300, 1.5e8) * 1e6, 2); like(M.byMaxwell(300, 1.5e8) * 1e6, .5, 2e-3);
  /* 1초에 휩쓴 넓이로 구한 자기선속의 변화 */
  const h = .2, v = 3e8, B = 1e-6, dt = 1e-10; like(B * h * v * dt / dt, 300 * h);
});

test('1 kW/m² 의 햇빛: 전기장 최댓값 약 870 V/m, 자기장 약 2.9 μT, 세기가 4분의 1이면 전기장은 절반', () => {
  like(M.peakE(1000), 868, 1e-3); like(M.peakE(1000) / M.C0 * 1e6, 2.9, 5e-3); like(M.peakE(250), M.peakE(1000) / 2, 1e-12); like(M.intensity(868), 1000, 1e-3);
  /* 물결을 잘게 나눠 더한 평균은 최댓값의 절반 */
  let s = 0; for (let i = 0; i < 1000; i++) s += Math.sin(2 * Math.PI * (i + .5) / 1000) ** 2 / 1000; near(s, .5);
});
