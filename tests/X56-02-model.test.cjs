// X56-02 방사성 붕괴 모형: node --test tests/X56-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X56/02/X56-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('반감기 8일: 8일에 절반, 24일에 1/8, 하루에 붕괴할 확률은 12면 주사위의 한 면과 거의 같다', () => {
  near(M.left(8, 8), .5); near(M.left(24, 8), .125); near(M.left(13, 8), Math.exp(-M.lam(8) * 13), 1e-12);
  near(M.chance(8), .0830, .0001); near(M.chance(8), 1 / 12, .0005); near(M.lam(8), .0866, .0001);
});

test('나이를 먹지 않는다: 얼마를 버텼든 다음 8일에 붕괴할 확률이 같다(식과 난수)', () => {
  for (const a of [0, 3, 8, 20, 50]) near(1 - M.left(a + 8, 8) / M.left(a, 8), .5, 1e-12);
  const L = M.lives(200000, 8, 11);
  for (const a of [0, 8, 16]) near(M.alive(L, a + 8) / M.alive(L, a), .5, .01);
});

test('난수로 붕괴시킨 수의 평균은 지수 곡선, 흔들리는 폭은 √(Np(1−p))', () => {
  for (const t of [4, 8, 16, 24]) {
    const n = Array.from({length: 1500}, (_, i) => M.alive(M.lives(100, 8, 1000 + i), t)), av = n.reduce((a, b) => a + b) / n.length, sd = Math.sqrt(n.reduce((a, b) => a + (b - av) ** 2, 0) / n.length);
    near(av, 100 * M.left(t, 8), .6); near(sd, M.wob(100, t, 8), .35);
  }
  near(M.wob(100, 8, 8), 5); near(M.wob(10000, 8, 8), 50);
});

test('문제: 30일에 1/8 이면 10일, 30%가 남은 탄소-14 는 약 9900년, 평균 수명은 반감기의 1.44배', () => {
  near(M.left(30, 10), .125); near(M.age(4.2 / 14, M.C14), 9901, 2); near(M.tau(8), 11.54, .01);
  const L = M.lives(200000, 8, 5); near(L.reduce((a, b) => a + b) / L.length, M.tau(8), .1);
  let s = 0; for (let t = .005; t < 400; t += .01) s += M.left(t, 8) * .01; near(s, M.tau(8), 1e-4);
});

test('이어지는 붕괴의 식이 수치 적분과 같고 모두 더하면 처음 수', () => {
  for (const [T1, T2] of [[12, 6], [66, 6], [120, 6], [6, 6], [2, 6], [6.0001, 6]]) {
    const a = M.lam(T1), b = M.lam(T2), h = .01, f = (x, y) => [-a * x, a * x - b * y]; let x = 1000, y = 0;
    for (let i = 1; i <= 6000; i++) {
      const k1 = f(x, y), k2 = f(x + h / 2 * k1[0], y + h / 2 * k1[1]), k3 = f(x + h / 2 * k2[0], y + h / 2 * k2[1]), k4 = f(x + h * k3[0], y + h * k3[1]);
      x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      if (i % 1500 === 0) { const c = M.chain(i * h, T1, T2); near(c.N1, x, 1e-6); near(c.N2, y, 1e-6); near(c.N1 + c.N2 + c.N3, 1000, 1e-9); }
    }
  }
});

test('딸이 가장 많은 때에는 생기는 수와 붕괴하는 수가 같다. 12시간과 6시간이면 12시간에 250개', () => {
  for (const T of [2, 6, 12, 66, 120]) { const t = M.tmax(T), c = M.chain(t, T); near(c.A1, c.A2, 1e-6); assert.ok(c.N2 > M.chain(t - 1, T).N2 && c.N2 > M.chain(t + 1, T).N2); }
  near(M.tmax(12), 12, 1e-9); near(M.chain(12, 12).N2, 250, 1e-9);
});

test('몰리브데넘-99 와 테크네튬-99m: 가장 많은 때는 약 23시간, 정밀한 반감기로도 같다', () => {
  near(M.tmax(M.MO, M.TC), 22.8, .05); near(M.tmax(65.932, 6.0066), 22.8, .05); near(M.chain(23, 66).N2, 71.5, .3);
  let best = 0, at = 0; for (let t = 0; t <= 96; t++) if (M.chain(t, 66).N2 > best) { best = M.chain(t, 66).N2; at = t; } assert.equal(at, 23);
  // 99m 으로 가는 몫(약 87%)은 높이만 바꾸고 때는 바꾸지 않는다
  near(M.chain(23, 66, 6, 870).N2 / M.chain(23, 66).N2, .87, 1e-12);
});

test('방사 평형: 어미가 느리면 활동도의 비가 T₁/(T₁ − T₂) 로, 아주 느리면 1 로 간다. 어미가 빠르면 평형이 없다', () => {
  let c = M.chain(80, 120); near(c.A2 / c.A1, M.even(120), .001); near(M.even(120), 1.053, .001); near(M.even(66), 1.1, 1e-9);
  c = M.chain(200, 6e5); near(c.A2 / c.A1, 1, 1e-4); near(c.N1 / c.N2, 1e5, 20);
  c = M.chain(40, 2); assert.ok(c.A2 / c.A1 > 1000 && c.N1 < .01); assert.equal(M.even(2), Infinity);
  near(4.5e9 / 1600 / 1e6, 2.8, .02);   // 우라늄-238 45억 년, 라듐-226 1600년: 라듐 하나에 우라늄 약 280만 개
});

test('이어지는 붕괴도 난수의 평균이 식과 맞는다', () => {
  const N = 60000, a = M.lives(N, 12, 3), b = M.lives(N, 6, 4);
  for (const t of [4, 12, 24]) { let n = 0; for (let i = 0; i < N; i++) if (a[i] <= t && a[i] + b[i] > t) n++; near(n / N * 1000, M.chain(t, 12).N2, 6); }
});

test('24시간마다 짜내면 다음 꼭대기는 어미가 줄어든 만큼 낮다', () => { near(M.milk(47, 24).N2 / M.milk(23, 24).N2, M.left(24, 66), 1e-9); near(M.milk(24, 24).N2, 0, 1e-9); });
