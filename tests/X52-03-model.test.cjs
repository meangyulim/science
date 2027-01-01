// X52-03 기댓값의 시간 변화 모형: node --test tests/X52-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X52/03/X52-03-model.js');
const near = (a, b, e = 1e-9, t = '') => assert.ok(Math.abs(a - b) <= e, `${t} ${a} ≠ ${b}`);

test('고른 힘: 가운데는 점 입자의 포물선이고 문제의 답이 맞다', () => {
  near(M.pMean(3, .06, 100), -3); near(M.xMean(3, .06, 100), 0);
  near(M.pMean(3, .04, 100), -1); near(M.pMean(3, .04, 75), 0);
  near(M.xMean(3, .04, 100), 17.6, .02); near(M.xMean(2, 0, 20), 7.0, .04);
  near(M.xMean(2, .04, 100), 0); near(M.top(3, .06), M.xMean(3, .06, 50), 1e-9);
});

test('고른 힘: 퍼진 폭에는 힘이 없고, 2 nm 는 100 fs 뒤 3.5 nm 가 된다', () => {
  near(M.width(2, 100), 3.52, .01);
  near(M.width(2, 1e6) / 1e6, M.pWidth(2) / M.ME, 1e-6);   // 오래 지나면 운동량의 폭 ÷ 질량의 빠르기로 퍼진다
  assert.ok(M.width(2, 100) < M.width(4, 100) && M.width(2, 100) / 2 > M.width(4, 100) / 4);
});

/* 잘게 나눈 시간으로 슈뢰딩거 방정식을 따로 풀어(크랭크–니콜슨) 견준다 */
function solve(V, c, s, p0, T, n, L, nx) {
  const dx = 2 * L / (nx - 1), dt = T / n, {HB, ME} = M, k = HB * dt / (4 * ME * dx * dx), x = Array.from({length: nx}, (_, i) => -L + i * dx);
  let re = x.map(v => Math.sqrt(M.bell(v, c, s)) * Math.cos(p0 * (v - c) / HB)), im = x.map(v => Math.sqrt(M.bell(v, c, s)) * Math.sin(p0 * (v - c) / HB));
  const vd = x.map(v => V(v) * dt / (2 * HB) + 2 * k);   // (1 + iA)ψ' = (1 − iA)ψ, A = 대각 vd, 옆 −k
  const cr = new Float64Array(nx), ci = new Float64Array(nx), dr = new Float64Array(nx), di = new Float64Array(nx);
  for (let t = 0; t < n; t++) {
    for (let i = 0; i < nx; i++) {
      const lr = (re[i - 1] || 0) + (re[i + 1] || 0), li = (im[i - 1] || 0) + (im[i + 1] || 0), Ar = vd[i] * re[i] - k * lr, Ai = vd[i] * im[i] - k * li, br = re[i] + Ai, bi = im[i] - Ar;
      const pr = i ? cr[i - 1] : 0, pi = i ? ci[i - 1] : 0, qr = i ? dr[i - 1] : 0, qi = i ? di[i - 1] : 0;   // 옆 계수 a = −ik
      const mr = 1 - k * pi, mi = vd[i] + k * pr, z = mr * mr + mi * mi;
      cr[i] = -k * mi / z; ci[i] = -k * mr / z;
      const nr = br - k * qi, ni = bi + k * qr; dr[i] = (nr * mr + ni * mi) / z; di[i] = (ni * mr - nr * mi) / z;
    }
    for (let i = nx - 1; i >= 0; i--) { const u = i + 1 < nx ? re[i + 1] : 0, v = i + 1 < nx ? im[i + 1] : 0, a = dr[i] - (cr[i] * u - ci[i] * v), b = di[i] - (cr[i] * v + ci[i] * u); re[i] = a; im[i] = b; }
  }
  let N = 0, X = 0, X2 = 0; for (let i = 0; i < nx; i++) { const w = (re[i] ** 2 + im[i] ** 2) * dx; N += w; X += w * x[i]; X2 += w * x[i] * x[i]; }
  return {n: N, x: X, s: Math.sqrt(X2 - X * X)};
}
test('따로 푼 슈뢰딩거 방정식과 같다: 고른 힘, x⁴ 골짜기', () => {
  const a = solve(x => .06 * x, 0, 2, 1, 60, 1200, 40, 3201);
  near(a.n, 1, 1e-9); near(a.x, M.xMean(1, .06, 60), .03); near(a.s, M.width(2, 60), .01);
  const b = solve(x => M.pot(1, x), 6, 2, 0, 60, 1200, 15, 1001), d = M.means(1, M.density(M.split(1, 6, 2), 60));
  near(b.x, d.x, .02); near(b.s, d.s, .02);
});

test('골짜기: 확률의 합은 1, 평균 에너지는 그대로', () => {
  for (const q of [0, 1]) for (const s of [1, 1.5, 2, 2.5]) {
    assert.ok(M.split(q, 6, s).kept > .9998);
    const r = M.run(q, s);
    for (const a of r.A) { near(a.n, 1, 2e-4, `${q},${s} 확률`); near(a.T + a.V, r.E, .0015, `${q},${s} 에너지`); }
  }
  near(M.run(1, 2).E, .156, .001);
});

test('골짜기: d⟨x⟩/dt = ⟨p⟩/m, d⟨p⟩/dt = ⟨F⟩ 가 두 골짜기에서 모두 맞는다', () => {
  for (const q of [0, 1]) { const pk = M.split(q, 6, 2), at = t => M.means(q, M.density(pk, t)); for (const t of [10, 45, 90, 160]) { const a = at(t - .05), b = at(t + .05), c = at(t); near((b.x - a.x) / .1, c.p / M.ME, 2e-3); near((b.p - a.p) / .1, c.F, 1e-3); } }
});

test('용수철에서는 폭이 넓어도 공과 같고, x⁴ 에서는 넓을수록 더 어긋난다', () => {
  for (const s of [1, 2.5]) { const r = M.run(0, s); r.A.forEach((a, i) => near(a.x, r.C.X[i], .01)); }
  const g = [1, 1.5, 2, 2.5].map(s => M.gap(1, s));
  assert.ok(g.every((v, i) => !i || v > g[i - 1])); near(g[0], .85, .02); near(g[2], 2.55, .03); near(g[3], 3.43, .03);
  near(M.period(1, 6) / 2, 88.4, .1); near(M.path(1, 6, M.period(1, 6), 200).X[200], 6, 1e-3);
});

test('x⁴ 골짜기의 평균 힘: 폭 2 nm 는 33 %, 1 nm 는 8 % 더 세다', () => {
  near(Math.abs(M.meanForce0(1, 6, 2)), .08); near(M.meanForce0(1, 6, 1) / M.force(1, 6), 1 + 1 / 12); near(M.meanForce0(0, 6, 2), M.force(0, 6)); near(M.force(1, 6), -.06);
  near(M.means(1, M.density(M.split(1, 6, 2), 0)).F, -.08, 1e-4);
});
