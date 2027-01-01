// X24-03 LRC 회로의 과도 응답 모형: node --test tests/X24-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X24/03/X24-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
/* L q″ + R q′ + q/C = V 를 따로 적분한다 (룽게–쿠타). 열도 함께 더한다 */
const walk = (T, R, L, C, V = 10, n = 20000) => {
  const H = L * 1e-3, F = C * 1e-6, h = T * 1e-3 / n, f = ([q, i]) => [i, (V - R * i - q / F) / H, R * i * i], add = (a, b, k) => a.map((v, j) => v + b[j] * k);
  let p = [0, 0, 0]; for (let j = 0; j < n; j++) { const a = f(p), b = f(add(p, a, h / 2)), c = f(add(p, b, h / 2)), d = f(add(p, c, h)); p = p.map((v, k) => v + h * (a[k] + 2 * b[k] + 2 * c[k] + d[k]) / 6); }
  return {vc: p[0] / F, i: p[1] * 1000, heat: p[2] * 1e6};
};
test('기준 회로의 값', () => {
  near(M.w0(100, 10), 1000, 1e-9); near(M.gam(20, 100), 100); near(M.crit(100, 10), 200, 1e-9); near(M.w1(20, 100, 10), 994.99, .01);
  near(M.period(20, 100, 10), 6.315, .001); near(M.peak(20, 100, 10), 17.29, .01); near(M.slope(10, 100), 100);
});
test('모자람 · 임계 · 지나침이 모두 직접 적분한 값과 같다', () => {
  for (const R of [0, 20, 138, 199.9, 200, 200.1, 300, 1000]) for (const t of [.3, 1.57, 4, 11]) {
    const a = M.go(t, R, 100, 10), b = walk(t, R, 100, 10); near(a.vc, b.vc, 2e-5); near(a.i, b.i, 2e-4);
  }
});
test('세 전압을 더하면 늘 전지의 전압이다', () => {
  for (const R of [5, 200, 800]) for (let t = .05; t < 30; t += .7) { const s = M.go(t, R, 100, 10), e = 1e-5, di = (M.go(t + e, R, 100, 10).i - M.go(t - e, R, 100, 10).i) / (2 * e); near(s.vr + s.vl + s.vc, 10, 1e-9); near(s.vl, .1 * di, 2e-4); }
});
test('닫은 순간에는 전류가 0 이고 코일이 전지의 전압을 모두 막는다', () => {
  const s = M.go(1e-6, 20, 100, 10); near(s.vl, 10, 1e-4); near(s.i, 0, 1e-3); near(M.go(1e-4, 20, 100, 10).i / 1e-4, M.slope(10, 100), .02);
  const z = M.go(200, 20, 100, 10); near(z.i, 0, 1e-5); near(z.vc, 10, 1e-6);
});
test('축전기가 10 V 에 이른 순간에도 전류는 거의 가장 세고, 꼭대기에서는 0 이다', () => {
  let t = 0; while (M.go(t, 20, 100, 10).vc < 10) t += 1e-4; const i = M.go(t, 20, 100, 10).i; let mx = 0; for (let u = 0; u < 7; u += .001) mx = Math.max(mx, M.go(u, 20, 100, 10).i);
  near(t, 1.67, .01); near(i, 84.6, .5); assert.ok(i / mx > .97, `${i} ${mx}`);
  const tp = M.period(20, 100, 10) / 2; near(M.go(tp, 20, 100, 10).i, 0, 1e-9); near(M.go(tp, 20, 100, 10).vc, M.peak(20, 100, 10), 1e-9);
});
test('감싸는 선 안에서만 출렁인다', () => { for (let t = .01; t < 40; t += .05) assert.ok(Math.abs(M.go(t, 20, 100, 10).vc - 10) <= M.wrap(t, 20, 100, 10) + 1e-9); });
test('에너지: 전지가 한 일 = 축전기 + 코일 + 열, 끝에는 절반씩이고 저항과 상관없다', () => {
  for (const R of [20, 100, 200, 1000]) { const e = M.energy(5, R, 100, 10), b = walk(5, R, 100, 10); near(e.heat, b.heat, .01); const z = M.energy(400, R, 100, 10); near(z.bat, 1000, 1e-3); near(z.cap, 500, 1e-3); near(z.heat, 500, 1e-3); }
});
test('임계 저항은 10 V 를 넘지 않는 것 가운데 가장 빨리 자리 잡는다', () => {
  const t = M.settle(200, 100, 10); near(t, 4.744, .01);
  for (const R of [210, 250, 400, 1000]) { assert.ok(M.settle(R, 100, 10) > t); let m = 0; for (let u = 0; u < 60; u += .05) m = Math.max(m, M.go(u, R, 100, 10).vc); assert.ok(m <= 10); }
  for (const R of [20, 60, 100, 190]) assert.ok(M.peak(R, 100, 10) > 10);
  near(M.settle(20, 100, 10), 29, 2); near(M.settle(1000, 100, 10), 29.7, .5); assert.ok(M.settle(140, 100, 10) < t);
});
test('코일이 아주 작으면 RC 회로, 지나친 저항의 처음은 L/R 로 오른다', () => {
  for (const t of [1, 5, 20]) near(M.go(t, 1000, .01, 10).vc, M.rc(t, 1000, 10), 1e-3);
  for (const t of [3, 10, 25]) near(M.go(t, 1000, 100, 10).vc, M.rc(t, 1000, 10), .11);
  near(M.go(.1, 1000, 100, 10).i, 10 * (1 - Math.exp(-1)), .1);
});
test('첫 꼭대기에서 R 과 C 를 되찾는다', () => { const f = M.fit(M.period(60, 100, 20) / 2, M.peak(60, 100, 20), 100); near(f.R, 60, 1e-6); near(f.C, 20, 1e-6); });
test('문제의 답', () => {
  near(M.slope(12, 60), 200, 1e-9); near(M.period(20, 100, 40) / M.period(20, 100, 10), 2.03, .01);
  let b = 0, tb = 0; for (let t = 0; t < 3; t += .0005) { const i = M.go(t, 20, 100, 10).i; if (i > b) { b = i; tb = t; } } near(M.go(tb, 20, 100, 10).vl, 0, .01);
  near(M.peak(.001, 100, 10), 20, 1e-3); near(M.crit(50, 20), 100, 1e-9); near(M.crit(100, 40), 100, 1e-9);
  assert.ok(M.crit(100, 40) < 200 && M.settle(200, 100, 40) > M.settle(200, 100, 10) * 2);
});
test('회로판의 신호: 10 nH 와 10 pF 는 1 GHz 쯤보다 느리게 울리고 저항 40 Ω 이면 거의 넘치지 않는다', () => {
  const w = 1 / Math.sqrt(10e-9 * 10e-12) * 1e-9, g = R => R / (2 * 10e-9) * 1e-9; near(w / 2 / Math.PI, .503, .001);
  const mx = R => { let m = 0; for (let t = 0; t < 12; t += .01) m = Math.max(m, M.unit(t, g(R), w)); return m; }; assert.ok(mx(5) > 1.7); assert.ok(mx(45) < 1.06);
});
