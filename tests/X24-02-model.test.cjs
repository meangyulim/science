// X24-02 사이클로이드와 표류 모형: node --test tests/X24-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X24/02/X24-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
/* 로런츠 힘을 따로 적분한다 (룽게–쿠타). cm, μs */
const walk = (T, E, B, m, v0, s, n = 20000) => {
  const qm = s * M.Q / (m * M.U), h = T * 1e-6 / n, f = ([, , vx, vy]) => [vx, vy, qm * vy * B * 1e-3, qm * (E * 1000 - vx * B * 1e-3)];
  let p = [0, 0, v0 * 1000, 0]; const add = (a, b, k) => a.map((v, i) => v + b[i] * k);
  for (let i = 0; i < n; i++) { const a = f(p), b = f(add(p, a, h / 2)), c = f(add(p, b, h / 2)), d = f(add(p, c, h)); p = p.map((v, j) => v + h * (a[j] + 2 * b[j] + 2 * c[j] + d[j]) / 6); }
  return {x: p[0] * 100, y: p[1] * 100, vx: p[2] / 1000, vy: p[3] / 1000};
};

test('1 kV/m, 10 mT 의 수소 이온: 표류 100 km/s, 높이 약 20.8 cm, 한 바퀴 약 6.5 μs', () => {
  near(M.drift(1, 10), 100); near(M.height(1, 10, 1), 20.75, .01); near(M.turn(10, 1), 6.52, .01);
  near(M.height(1, 10, 1), 2 * M.U * 1000 / (M.Q * 1e-4) * 100, 1e-9);
});

test('정확한 길이 로런츠 힘을 직접 적분한 값과 같다', () => {
  for (const [E, B, m, v0, s] of [[1, 10, 1, 0, 1], [1.5, 12, 2, -150, 1], [1, 10, 1, 250, -1], [.7, 18, 2, 40, -1]]) for (const t of [1.3, 5, 9.7]) {
    const a = M.go(t, M.drift(E, B), M.spin(B, m), v0, s), b = walk(t, E, B, m, v0, s);
    near(a.x, b.x, 1e-5); near(a.y, b.y, 1e-5); near(a.vx, b.vx, 1e-5); near(a.vy, b.vy, 1e-5);
  }
});

test('가장 높은 곳의 속력은 2E/B 이고, 전기장이 한 일이 모두 운동 에너지가 된다', () => {
  const w = M.spin(10, 1), T = M.turn(10, 1), q = M.go(T / 2, 100, w); near(q.vx, 200); near(q.y, M.height(1, 10, 1), 1e-9);
  for (const t of [.4, 1.9, 3.2, 5.5]) { const p = M.go(t, 100, w); near(M.energy(Math.hypot(p.vx, p.vy), 1), M.work(1, p.y), 1e-6); }
  near(M.work(1, M.height(1, 10, 1)), 207.5, .1);
});

test('한 바퀴 평균 속도는 처음 속도와 부호, 질량과 관계없이 E/B 이다', () => {
  for (const v0 of [-200, 0, 50, 100, 400]) for (const s of [1, -1]) for (const m of [1, 2, 1 / 1836]) { const T = M.turn(10, m), q = M.go(T, 100, M.spin(10, m), v0, s); near(q.x / T * 10, 100, 1e-6); near(q.y, 0, 1e-9); }
});

test('E/B 로 쏘면 곧게 간다', () => { for (const t of [1, 4]) { const q = M.go(t, 100, M.spin(10, 1), 100); near(q.y, 0); near(q.vx, 100); } });

test('B 가 2배면 높이는 1/4, 질량이 2배면 높이만 2배', () => { near(M.height(1, 20, 1) / M.height(1, 10, 1), .25); near(M.height(1, 10, 2) / M.height(1, 10, 1), 2); });

test('문제: 1.2 kV/m · 20 mT 에서 가장 빠를 때 120 km/s. 중수소가 20 cm 에 닿지 않으려면 14.5 mT', () => {
  near(2 * M.drift(1.2, 20), 120);
  assert.ok(M.height(1, 14, 2) > 20 && M.height(1, 14.5, 2) < 20); near(Math.sqrt(M.height(1, 10, 2) / 20) * 10, 14.4, .01);
});

test('문제: 3E/B 로 쏘면 반지름이 2배, 1.5 kV/m · 10 mT 에서 곧게 가는 속력은 150 km/s', () => {
  near(M.radius(300 - 100, 10, 1) / M.radius(0 - 100, 10, 1), 2); near(M.drift(1.5, 10), 150);
});

test('자기장이 아주 약하면 전기장만 있을 때의 길로 돌아간다', () => {
  const t = 3, a = M.go(t, M.drift(1, .05), M.spin(.05, 1)); near(a.y / M.lift(t, 1, 1), 1, 1e-4); assert.ok(a.x / a.y < .01);
});

test('자기장과 같은 방향의 바퀴: 중력처럼 부호를 가리지 않는 힘은 이온과 전자를 반대로 흘린다', () => {
  /* 힘 F 아래, B 화면 밖: 표류 F×B/qB². +는 왼쪽, −는 오른쪽. 둘 다 처음에는 아래로 떨어진다 */
  for (const [s, vd] of [[1, -60], [-1, 60]]) { const q = M.go(.5, vd, 1, 0, s); assert.ok(q.y < 0); near(M.go(2 * Math.PI, vd, 1, 0, s).x, vd * 2 * Math.PI / 10, 1e-9); }
});

test('E < cB 면 되돌아오며 표류하고, E > cB 면 끝없이 빨라져 빛의 속력에 다가간다', () => {
  const a = M.rel(.5, 60), b = M.rel(1.25, 60); assert.ok(a.some((q, i) => i > 200 && q[2] < .02)); assert.ok(b.every((q, i) => !i || q[2] > b[i - 1][2] - 1e-6) || b.at(-1)[2] > .99); assert.ok(b.at(-1)[2] < 1 && b.at(-1)[2] > .99);
  /* 에너지: γ − 1 = k y */
  for (const [k, L] of [[.5, a], [1.25, b]]) { const q = L[3000]; near(1 / Math.sqrt(1 - q[2] ** 2) - 1, k * q[1], 1e-5); }
  /* 평균 표류는 상대론에서도 E/B (여기서는 k) 이다 */
  let i = 300; while (!(a[i][2] < a[i - 1][2] && a[i][2] < a[i + 1][2])) i++; near(a[i][0] / (i * .01), .5, .003);
});
