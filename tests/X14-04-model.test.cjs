// X14-04 연성 진동 모형: node --test tests/X14-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X14/04/X14-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), {PI, sqrt} = Math;
const K = 8, m = .2, two = c => x => [(-K * x[0] - c * (x[0] - x[1])) / m, (-K * x[1] - c * (x[1] - x[0])) / m];

test('두 추의 운동은 직접 적분한 것과 같다', () => {
  for (const [p, q, c] of [[8, 0, 1], [8, 5, .4], [-3, 7, 3]]) {
    const s = {x: [p, q], v: [0, 0]}, u = M.w1(K, m), v = M.w2(K, c, m), dt = .001;
    for (let i = 0; i < 6000; i++) M.step(s, two(c), dt);
    const e = M.pair(6, p, q, u, v); for (const i of [0, 1]) { near(s.x[i], e.x[i], 1e-7); near(s.v[i], e.v[i], 1e-6); }
  }
});

test('한쪽만 흔들면 π/(ω₂ − ω₁) 뒤에 폭이 모두 옮겨 간다', () => {
  const u = M.w1(K, m), v = M.w2(K, 1, m), T = M.swap(u, v); near(u, sqrt(40)); near(v, sqrt(50)); near(T, 4.208, .001);
  const w = M.width(T, 8, 0, u, v); near(w[0], 0, 1e-9); near(w[1], 8, 1e-9);
  const h = M.width(T / 2, 8, 0, u, v); near(h[0], h[1], 1e-9); near(h[0] ** 2 + h[1] ** 2, 64, 1e-9);
});

test('그 시간에 두 추는 폭을 서로 맞바꾸고, 함께나 반대로 놓으면 그대로다', () => {
  const u = M.w1(K, m), v = M.w2(K, 1, m), T = M.swap(u, v);
  for (const [p, q] of [[8, 4], [8, -3], [2, 7]]) { const w = M.width(T, p, q, u, v); near(w[0], Math.abs(q), 1e-9); near(w[1], Math.abs(p), 1e-9); near(M.least(p, q), Math.min(Math.abs(p), Math.abs(q))); }
  for (const q of [8, -8]) for (const t of [.7, 2, 4.2, 9]) for (const w of M.width(t, 8, q, u, v)) near(w, 8, 1e-9);
});

test('폭은 흔들림의 겉을 감싼다', () => {
  const u = M.w1(K, m), v = M.w2(K, .5, m);
  for (let t = 0; t < 20; t += .013) { const s = M.pair(t, 8, 3, u, v), w = M.width(t, 8, 3, u, v); for (const i of [0, 1]) assert.ok(Math.abs(s.x[i]) <= w[i] + 1e-9); }
});

test('에너지의 합은 그대로다', () => {
  const u = M.w1(K, m), v = M.w2(K, 1, m), E = t => M.energy(M.pair(t, 8, 0, u, v), K, 1, m).reduce((a, b) => a + b);
  for (const t of [.3, 1.7, 4.2, 7]) near(E(t), E(0), 1e-9);
});

test('문제: ω₁ = 4, ω₂ = 5 rad/s 이고 1 kg 이면 k′ = 4.5 N/m', () => { near(M.w1(16, 1), 4); near(M.w2(16, 4.5, 1), 5); });

test('약하게 이으면 오래 걸린다: 0.5 N/m 는 약 8.2초', () => {
  const u = M.w1(K, m), T = M.swap(u, M.w2(K, .5, m)); near(T, 8.19, .01); near(M.width(T, 8, 0, u, M.w2(K, .5, m))[0], 0, 1e-9);
});

test('세 원자: 두 모드의 진동수는 직접 적분한 것과 같고 운동량은 0이다', () => {
  const k = 3, a = 16, b = 12, acc = ([x, y, z]) => [k * (y - x) / a, (k * (x - y) + k * (z - y)) / b, k * (y - z) / a];
  const go = (x, w) => { const s = {x: [...x], v: [0, 0, 0]}, n = 4000, T = 2 * PI / w; for (let i = 0; i < n; i++) M.step(s, acc, T / n); s.x.forEach((e, i) => near(e, x[i], 1e-6)); };
  go(M.mixed(0, 1, 0, a, b), sqrt(k / a)); const q = M.mixed(0, 0, 1, a, b); go(q, sqrt(k / a) * M.ratio(a, b)); near(a * q[0] + b * q[1] + a * q[2], 0);
  near(M.ratio(a, b) ** 2, 1 + 2 * a / b); near(M.ratio(a, b), 1.915, .001);
});

test('어떤 모습이든 세 모드로 나누었다가 되돌릴 수 있다', () => {
  for (const x of [[1, 0, 0], [.3, -2, 5], [1, 1, 1]]) { const {c, s, a} = M.modes(x, 16, 12); M.mixed(c, s, a, 16, 12).forEach((e, i) => near(e, x[i], 1e-12)); }
});

test('CO₂: k = 1680 N/m 이면 양쪽만 40 THz, 거꾸로 76.6 THz. 잰 값은 40.0 과 70.4 THz', () => {
  near(M.sym(1680, 16), 40, .1); near(M.anti(1680, 16, 12), 76.6, .1); near(M.thz(1333), 39.96, .01); near(M.thz(2349), 70.42, .01); near(M.thz(667), 20, .01);
});

test('세 질량이 같으면 √3배, M = 32 이면 √2배, 가운데가 아주 무거우면 1배', () => { near(M.ratio(1, 1), sqrt(3)); near(M.ratio(16, 32), sqrt(2)); near(M.ratio(16, 1e9), 1, 1e-7); });

test('전하는 거꾸로 모드에서만 쏠린다', () => { near(M.dipole(M.mixed(3, 2, 0, 16, 12)), 0); assert.ok(Math.abs(M.dipole(M.mixed(0, 0, 1, 16, 12))) > 5); });

test('빛: 박자가 맞으면 크게 자라고 어긋나면 거의 그대로다', () => {
  /* 직접 적분과 견주기 */
  const w0 = 8, g = .4, f = 5, w = 4.2; let x = 0, v = 0; const dt = 1e-4; for (let i = 0; i < 30000; i++) { const a = f * Math.cos(w * i * dt) - 2 * g * v - w0 * w0 * x; v += a * dt; x += v * dt; } near(x, M.light(3, w, w0, g, f), 2e-3);
  const top = u => { let r = 0; for (let t = 10; t < 13; t += .01) r = Math.max(r, Math.abs(M.light(t, u, w0, g, f))); return r; }; assert.ok(top(8) > 7 * top(4.2)); near(M.light(0, 5, w0, g, f), 0, 1e-12);
});
