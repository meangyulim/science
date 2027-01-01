// X33-03 플랑크 복사와 별의 온도 모형: node --test tests/X33-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X33/03/X33-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = (f, a, b, n = 20000) => { let s = 0; const d = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + d * (i + .5)); return s * d; };

test('방법의 수는 진동수의 제곱: 2배면 4배, 정상파를 하나하나 세어도 껍질이 커질수록 식에 다가간다', () => {
  near(M.ways(6.8) / M.ways(3.4), 4, 1e-12); near(M.ways(3.4), 10.78, .01);
  const N = M.count(40), th = r => Math.PI * ((r + 1) ** 3 - r ** 3) / 3; near(N[39] / th(39), 1, .03); near(N.reduce((a, b) => a + b) / (Math.PI * 40 ** 3 / 3), 1, .02);
  assert.deepEqual(M.count(12), [0, 5, 15, 38, 57, 101, 116, 183, 215, 291, 338, 405]);
});

test('예상: 반지름 4 와 8 둘레의 껍질을 세면 약 4배', () => {
  let a = 0, b = 0; for (let x = 0; x < 10; x++) for (let y = 0; y < 10; y++) for (let z = 0; z < 10; z++) { const o = !x + !y + !z, r = Math.hypot(x, y, z), w = o ? 1 : 2; if (o > 1) continue; if (r >= 3.5 && r < 4.5) a += w; if (r >= 7.5 && r < 8.5) b += w; }
  near(b / a, 4, .6);
});

test('평균 에너지: 기하 분포를 직접 더한 값과 같고, 진동수가 낮으면 kT, 높으면 거의 0', () => {
  for (const [f, T] of [[3.4, 5800], [1, 3000], [8, 9000]]) { const e = M.hf(f), q = Math.exp(-e / M.kT(T)); let a = 0, z = 0; for (let n = 0; n < 4000; n++) { a += n * e * q ** n; z += q ** n; } near(M.each(f, T), a / z, 1e-9); }
  near(M.each(1e-5, 6000) / M.kT(6000), 1, 1e-5); assert.ok(M.each(12, 3000) < 1e-7);
});

test('봉우리는 hf = 2.82 kT: 직접 훑어 찾은 자리와 같고, 5100 K 에서 3.0 하나뿐이다', () => {
  for (const T of [3000, 5100, 5800]) { let best = 0, at = 0; for (let f = .2; f < 12; f += .001) { const u = M.dens(f, T); if (u > best) { best = u; at = f; } } near(at, M.top(T), .002); }
  near(M.top(5800), 3.41, .005); near(M.top(5100), 2.998, .002);
  const ok = []; for (let i = 2; i <= 120; i++) if (Math.abs(i / 10 - 3) < .05) ok.push(i); assert.deepEqual(ok, [30]);
  let b = 0, k = 0; for (let i = 2; i <= 120; i++) { const u = M.dens(i / 10, 5100); if (u > b) { b = u; k = i; } } assert.equal(k, 30);
});

test('온도가 2배면 봉우리의 자리 2배, 키 8배, 넓이 16배이고 넓이는 4σT⁴/c 와 같다', () => {
  const pk = T => M.dens(M.top(T), T), ar = T => sum(f => M.dens(f, T), 0, 60); near(M.top(6000) / M.top(3000), 2, 1e-12); near(pk(6000) / pk(3000), 8, 1e-6); near(ar(6000) / ar(3000), 16, 1e-3);
  near(ar(5800) * M.Q * 1e18 / M.energy(5800), 1, 1e-4);
});

test('문제: 파장으로 나누면 봉우리는 500 nm, 진동수 봉우리는 파장으로 약 880 nm 이고 넓이는 같다', () => {
  let b = 0, at = 0; for (let L = 200; L < 1500; L += .1) { const u = M.byLam(L, 5800); if (u > b) { b = u; at = L; } } near(at, M.peak(5800), .3); near(at, 499.6, .5); near(M.CC / M.top(5800) / 1e5, 879, 1);
  near(sum(L => M.byLam(L, 5800), 60, 60000, 400000) / sum(f => M.dens(f, 5800), 0, 50), 1, .002);
});

test('문제: 1 GHz 전파는 온도가 2배면 2배', () => { near(M.dens(1e-5, 6000) / M.dens(1e-5, 3000), 2, 1e-4); near(M.hf(1e-5) * 1e6, 4.14, .01); });

test('태양 상수 1361 W/m², 평형 온도 255 K, 온실 288 K, 겉 1 m² 에서 63 MW', () => {
  near(M.sun(5772, 1), 1361, 1); near(M.sun(5772, 2) / M.sun(5772, 1), .25, 1e-12); near(M.even(5772, 1, .3), 254.6, .1); near(M.green(M.even(5772, 1, .3), M.AIR), 288, .2); near(M.flux(5772) / 1e6, 62.9, .1); near((M.AU / M.RSUN) ** 2, 46239, 5);
  near(M.sun(5772, 1) * .7 / 4, 238, .5); near(M.peak(5772), 502, .5); near(M.peak(3800), 763, 1); near(M.peak(9850), 294, 1);
});

test('문제: 4084 K 별에서 255 K 이 되는 눈금은 0.50 AU 하나뿐', () => { const ok = []; for (let i = 6; i <= 40; i++) if (Math.abs(M.even(4084, i / 20, .3) - 255) < 3) ok.push(i / 20); assert.deepEqual(ok, [.5]); near(M.far(4084, .3, 254.6), .5, .002); });

test('문제: 붉은 별 6.25배, 금성 227 K 로 지구보다 차갑다', () => { near(M.lum(.5, 10), 6.25, 1e-12); near(M.even(5772, .72, .77), 227, .5); assert.ok(M.even(5772, .72, .77) < M.even(5772, 1, .3)); near((1 / .72) ** 2, 1.93, .01); near((1 / .72) ** 2 * .23 / .7, .63, .01); });

test('어디서 시작해도 평형 온도로 다가간다', () => { for (const T0 of [190, 330]) { const L = M.relax(T0, 254.6, 420, .012); near(L[420], 254.6, 1.2); for (let i = 1; i < L.length; i++) assert.ok(Math.abs(L[i] - 254.6) <= Math.abs(L[i - 1] - 254.6) + 1e-12); } });

test('막대의 모든 값에서 노선의 수가 유한하다', () => { for (let T = 3000; T <= 10000; T += 200) for (let d = .3; d <= 2; d += .1) for (let a = 0; a <= .8; a += .1) assert.ok([M.peak(T), M.sun(T, d), M.even(T, d, a)].every(v => Number.isFinite(v) && v > 0)); });
