// X14-02 감쇠 진동 모형: node --test tests/X14-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X14/02/X14-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
/* 운동 방정식을 따로 적분한 값 (룽게–쿠타) */
const walk = (g, w0, x, v, T, n = 20000) => {
  const h = T / n, a = (x, v) => -2 * g * v - w0 * w0 * x;
  for (let i = 0; i < n; i++) {
    const l1 = a(x, v), k2 = v + l1 * h / 2, l2 = a(x + v * h / 2, k2), k3 = v + l2 * h / 2, l3 = a(x + k2 * h / 2, k3), k4 = v + l3 * h, l4 = a(x + k3 * h, k4);
    x += h * (v + 2 * k2 + 2 * k3 + k4) / 6; v += h * (l1 + 2 * l2 + 2 * l3 + l4) / 6;
  }
  return {x, v};
};

test('1 kg, 100 N/m, b = 0.7 kg/s 인 추는 한 번 오갈 때마다 폭이 0.80배, 에너지가 0.64배가 된다', () => {
  const g = M.gamma(.7, 1), w = M.omega0(100, 1), T = M.period(g, w), r = M.ratio(g, w);
  near(g, .35); near(w, 10); near(T, .629, 1e-3); near(r, .8, 3e-3); near(r * r, .64, 5e-3);
  let was = 10;
  for (let n = 1; n < 6; n++) { const q = M.state(n * T, g, w, 10); near(q.x / was, r, 1e-9); near(q.v, 0, 1e-9); was = q.x; }
});

test('저항이 모자라거나 딱 맞거나 지나쳐도 정확한 해가 직접 적분한 값과 같다', () => {
  for (const [g, w, x0, v0] of [[.35, 10, 10, 0], [2, 2, 1, 0], [5, 2, 1, 0], [.4, 2, 1, -3], [3, 3, .5, 2], [2.0000001, 2, 1, 0]]) for (const t of [.3, 1.1, 2.7]) {
    const a = M.state(t, g, w, x0, v0), b = walk(g, w, x0, v0, t);
    near(a.x, b.x, 1e-6); near(a.v, b.v, 1e-6);
  }
});

test('저항이 하는 일만큼 에너지가 준다', () => {
  const m = 1, k = 100, b = .7, g = .35, w = 10, T = 1.7, n = 20000;
  let W = 0;
  for (let i = 0; i < n; i++) W += b * M.state((i + .5) * T / n, g, w, .1).v ** 2 * T / n;
  const q = M.state(T, g, w, .1);
  near(M.energy(.1, 0, k, m) - M.energy(q.x, q.v, k, m), W, 1e-7);
});

test('진폭과 위상으로 적은 꼴도 같은 값을 준다', () => {
  const {A, phi, w} = M.polar(1.5, 10, 3, 4);
  for (const t of [0, .2, .9]) near(A * Math.exp(-1.5 * t) * Math.cos(w * t - phi), M.state(t, 1.5, 10, 3, 4).x, 1e-9);
});

test('저항이 크면 주기가 길어지고, 저항이 없으면 아는 주기로 돌아간다', () => {
  near(M.period(0, 10), 2 * Math.PI / 10);
  assert.ok(M.period(.35, 10) / M.period(0, 10) < 1.001);
  near(M.period(6, 10) / M.period(0, 10), 1.25);
});

test('문제: 10번에 절반이면 20번에 4분의 1, b = 0.4 kg/s 와 1 kg 의 에너지는 2.5초에 1/e, 폭이 절반이 되는 b 는 2.2', () => {
  near(10 * .5 ** 2, 2.5);
  const g = M.gamma(.4, 1); near(Math.exp(-2 * g * 2.5), 1 / Math.E);
  near(M.ratio(M.gamma(2.2, 1), 10), .5, .002);
  assert.ok(M.ratio(M.gamma(2, 1), 10) > .52 && M.ratio(M.gamma(2.4, 1), 10) < .48);
});

test('딱 맞는 저항(γ = ω₀)이 넘어가지 않으면서 가장 빠르다', () => {
  const tol = 1 / 90, t = M.settle(2, 2, tol);
  near((1 + 2 * t) * Math.exp(-2 * t), tol, 1e-9);
  for (const g of [2.2, 3, 5]) { assert.equal(M.over(g, 2), 0); assert.ok(M.settle(g, 2, tol) > t); }
  for (const g of [.4, 1, 1.8]) assert.ok(M.over(g, 2) > 0);
  assert.equal(M.over(2, 2), 0);
  near(M.over(.4, 2), -Math.min(...Array.from({length: 4000}, (_, i) => M.state(i / 1000, .4, 2).x)), 1e-6);
});

test('두 근은 원 위를 돌다가 γ = ω₀ 에서 만나고, 갈라진 뒤에도 곱은 ω₀² 이다', () => {
  for (const g of [.2, 1, 1.9]) for (const [a, b] of M.roots(g, 2)) near(Math.hypot(a, b), 2);
  for (const g of [2, 2.5, 6]) { const [p, q] = M.roots(g, 2); near(p[0] * q[0], 4, 1e-9); }
});

test('문제: 2 kg · 50 N/m 의 딱 맞는 저항은 20 kg/s, 지나친 저항을 2배로 하면 걸리는 시간도 약 2배', () => {
  near(M.gamma(20, 2), M.omega0(50, 2));
  near(M.settle(10, 2, 1 / 90) / M.settle(5, 2, 1 / 90), 2, .12);
});

test('턱을 넘은 차는 저항이 있어야 금방 가라앉는다', () => {
  const h = t => (t > .2 && t < .5 ? .5 - .5 * Math.cos((t - .2) / .3 * 2 * Math.PI) : 0), late = g => { const f = M.ride(g, 8, h, 5); return Math.max(...Array.from({length: 200}, (_, i) => Math.abs(f(2 + i / 100)))); };
  assert.ok(late(2.4) < .02 && late(.4) > .2);
});
