// G1-05 평면에서 일어나는 충돌 모형: node --test tests/G1-05-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/05/G1-05-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const deg = r => r * 180 / Math.PI, dot = (a, b) => a[0] * b[0] + a[1] * b[1];

test('5 m/s 로 0.6 만큼 빗맞으면 4 m/s 와 3 m/s 로 갈라진다', () => {
  const q = M.hit(5, .6); near(q.given, 4); near(q.kept, 3); near(deg(q.t), 36.87, .01);
  const h = M.hit(5, 0); near(h.given, 5); near(h.kept, 0);
});

test('질량이 같으면 언제나 직각이고, 운동량과 에너지가 함께 지켜진다', () => {
  for (const v of [2, 5, 10]) for (let k = 0; k < .95; k += .1) {
    const {p1, p2} = M.hit(v, k);
    near(dot(p1, p2), 0); near(p1[0] + p2[0], v); near(p1[1] + p2[1], 0); near(dot(p1, p1) + dot(p2, p2), v * v);
  }
});

test('질량이 달라도 운동량과 에너지가 지켜지고, 질량중심에서 보면 방향만 바뀐다', () => {
  for (let m = 1; m <= 6; m++) for (let k = .1; k < .95; k += .1) {
    const q = M.gen(m, k), v = M.V0, n = M.TARGET;
    near(m * q.p1[0] + n * q.p2[0], m * v); near(m * q.p1[1] + n * q.p2[1], 0);
    near(m * dot(q.p1, q.p1) + n * dot(q.p2, q.p2), m * v * v, 1e-9);
    near(Math.hypot(q.p1[0] - q.V, q.p1[1]), v - q.V); near(Math.hypot(q.p2[0] - q.V, q.p2[1]), q.V);
    near(Math.cos(q.ang), dot(q.p1, q.p2) / q.v1 / q.v2, 1e-9);
    if (m === 2) near(deg(q.ang), 90); else assert.ok(m > 2 ? deg(q.ang) < 90 : deg(q.ang) > 90, `${m} ${k}`);
  }
});

test('반쯤 빗맞으면(0.5) 1 · 2 · 4 kg 이 120° · 90° · 60° 로 갈라진다', () => {
  for (const [m, a] of [[1, 120], [2, 90], [4, 60]]) near(deg(M.gen(m, .5).ang), a);
  const q = M.gen(4, .5); near(q.V, 4); near(q.u, 2); near(deg(q.chi), 120); near(deg(q.a1), 30);
});

test('문제: 4 m/s 로 친 공이 30° 로 나가면 약 3.5 m/s 와 2 m/s', () => {
  const q = M.hit(4, .5); near(q.given, 3.4641, 1e-4); near(q.kept, 2); near(deg(q.t), 30);
});

test('직각으로 달려와 붙는 두 차', () => {
  const a = M.stick(1000, 12, 1500, 6); near(a.p, 15000); near(a.v, 6); near(deg(a.a), 36.87, .01); near(a.before, 99000); near(a.after, 45000);
  const b = M.stick(1200, 10, 800, 20); near(b.p, 20000); near(b.v, 10);
});
