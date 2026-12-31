// X11-01 극좌표의 운동 모형: node --test tests/X11-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X11/01/X11-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const DEG = 180 / Math.PI;

test('250 m/s, 3 km, 4 km 지난 자리: 200 과 150 m/s, 4.5 와 12 m/s²', () => {
  const p = M.polar(250, 3, 4);
  near(p.r, 5); near(p.rd, 200); near(p.vt, 150); near(p.td, .03);
  near(p.rdd, 4.5); near(p.cf, 4.5); near(p.co, 12); near(p.rthdd, -12);
});

test('곧고 고른 운동이면 두 방향의 가속도가 모두 0 이고 속력은 그대로다', () => {
  for (const v of [100, 250, 300]) for (const d of [2, 3, 4]) for (let x = -5; x <= 5; x += .5) {
    const p = M.polar(v, d, x);
    near(p.rdd - p.cf, 0, 1e-9); near(p.rthdd + p.co, 0, 1e-9); near(Math.hypot(p.rd, p.vt), v, 1e-9);
  }
});

test('네 항은 자리를 시간으로 직접 미분한 값과 같다', () => {
  const v = 250, d = 3, h = .01, P = x => M.polar(v, d, x), dx = v * h / 1000;
  for (const x of [-4, -1, 0, 2.5, 4]) {
    const a = P(x - dx), b = P(x), c = P(x + dx);
    near((c.R - a.R) / (2 * h), b.rd, 1e-3); near((c.th - a.th) / (2 * h), b.td, 1e-7);
    near((c.R - 2 * b.R + a.R) / h ** 2, b.rdd, 1e-2); near((c.th - 2 * b.th + a.th) / h ** 2 * b.R, b.rthdd, 1e-1);
  }
});

test('0.1초 동안 25 m 는 빔 쪽 20 m 와 옆쪽 15 m 로 나뉜다', () => {
  const a = M.polar(250, 3, 4), b = M.polar(250, 3, 4.025);
  near(b.R - a.R, 20, .05); near(a.R * (b.th - a.th), 15, .1);
});

test('문제: 5 km, 150 m/s, 0.04 rad/s 이면 θ 의 가속도는 −0.0024 rad/s²', () => {
  const p = M.polar(250, 4, 3);
  near(p.r, 5); near(p.rd, 150); near(p.td, .04); near(p.rthdd / p.R, -.0024);
});

test('문제: 바로 위에서 r̈ 이 가장 크고 v²/d 이다', () => {
  const top = M.polar(250, 3, 0);
  near(top.rd, 0); near(top.rdd, 250 ** 2 / 3000);
  for (let x = -5; x <= 5; x += .25) assert.ok(M.polar(250, 3, x).rdd <= top.rdd + 1e-12);
});

test('문제: 0.08 rad/s 까지 도는 빔은 200 m/s 비행기를 2.5 km 부터 따라간다', () => {
  near(M.spin(200, 2.5), .08);
  const lost = d => Math.max(...M.chase(200, d, .08).map(q => q[1] - q[2]));
  assert.ok(lost(2.5) < .01 && lost(3) < .01); assert.ok(lost(2) > .05);
});

/* r'' = r w² 을 룽게–쿠타로 직접 적분 */
const sim = (r0, w) => {
  let s = [r0, 0], t = 0;
  const f = ([r, u]) => [u, r * w * w], h = 1e-4;
  while (s[0] < 1) {
    const a = f(s), b = f([s[0] + a[0] * h / 2, s[1] + a[1] * h / 2]), c = f([s[0] + b[0] * h / 2, s[1] + b[1] * h / 2]), d = f([s[0] + c[0] * h, s[1] + c[1] * h]);
    s = [0, 1].map(i => s[i] + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6); t += h;
  }
  return {t, r: s[0], u: s[1]};
};
test('구슬의 자리는 r₀cosh ωt: 적분한 값과 같다', () => {
  for (const [r0, w] of [[.2, 2], [.1, 4], [.5, 1]]) { const q = sim(r0, w); near(q.t, M.endTime(r0, w), 2e-4); near(q.r, M.rAt(r0, w * q.t), 1e-9); near(q.u, M.vAt(r0, w, w * q.t), 1e-9); near(M.vAt(r0, w, M.angle(r0)), M.endSpeed(r0, w)); }
});

test('막대가 한 일은 구슬의 운동 에너지와 같다', () => {
  const r0 = .2, w = 2, A = M.angle(r0), n = 20000;
  let W = 0;
  for (let i = 0; i < n; i++) { const a = A * (i + .5) / n; W += M.push(w, M.vAt(r0, w, a)) * M.rAt(r0, a) * A / n; }   // 돌림힘 × 각
  near(W, M.MASS / 2 * (M.endSpeed(r0, w) ** 2 + w * w - r0 * r0 * w * w), 1e-6);
});

test('끝에 닿을 때까지 도는 각은 도는 빠르기와 관계없다', () => {
  near(M.angle(.2) * DEG, 131.3, .05); near(M.angle(.25) * DEG, 118.2, .05); near(M.angle(.4) * DEG, 89.8, .05);
  near(M.endTime(.2, 4) * 2, M.endTime(.2, 2));
  for (const r of [.1, .15, .2, .25, .3, .35, .45, .5]) assert.ok(Math.abs(M.angle(r) * DEG - 90) > 5, `${r}`);
});

test('끝을 떠나는 방향은 막대와 약 45°, 막대가 없으면 곧게 간다', () => {
  near(M.leave(.2, 2) * DEG, 45.6, .05);
  const q = M.free(.2, 2, .5); near(q.r * Math.cos(q.a), .2); near(q.r * Math.sin(q.a), .2 * 2 * .5);
});
