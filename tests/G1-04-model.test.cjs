// G1-04 질량중심의 운동 모형: node --test tests/G1-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/04/G1-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('옆으로 10, 위로 30 m/s 로 쏘면 3초 뒤 30 m · 45 m 꼭대기, 터지지 않으면 60 m 에 떨어진다', () => {
  near(M.T0, 3); near(M.X0, 30); near(M.H, 45); near(M.LAND, 60);
  near(M.path(6)[0], 60); near(M.path(6)[1], 0); near(M.path(3)[1], 45);
});

test('첫 조각이 땅에 닿기 전까지 질량중심은 원래 포물선 위에 있다', () => {
  for (const [J, m, th] of [[20, 2, 0], [15, 1, 0], [10, 3, .6], [20, 2, Math.PI / 3], [5, 1.5, 2.4]]) {
    const q = M.split(J, m, th), end = Math.min(M.drop(q.a), M.drop(q.b));
    for (let e = 0; e < end; e += .1) {
      const c = M.burst(3 + e, J, m, th).c, p = M.path(3 + e);
      near(c[0], p[0], 1e-9); near(c[1], p[1], 1e-9);
    }
  }
  for (let e = 0; e < 1.9; e += .1) { const c = M.center(M.many(3 + e).map(p => [1, ...p])), p = M.path(3 + e); near(c[0], p[0], 1e-9); near(c[1], p[1], 1e-9); }
});

test('질량중심의 속도는 질량과 충격량을 어떻게 바꿔도 10 m/s', () => {
  for (let J = 0; J <= 20; J += 5) for (let m = 1; m <= 3; m += .5) {
    near(M.vcm(J, m), 10); const x = M.land(J, m); near((m * x.a + (4 - m) * x.b) / 4, 60);
  }
});

test('조각 하나가 먼저 땅에 닿으면 질량중심은 원래 길을 벗어난다', () => {
  const q = M.split(20, 2, Math.PI / 3), first = Math.min(M.drop(q.a), M.drop(q.b));
  near(first, 2.257, .001);
  const t = 3 + first + .5; assert.ok(M.burst(t, 20, 2, Math.PI / 3).c[1] > M.path(t)[1] + 1);
});

test('지레처럼: 1 kg 과 3 kg 은 30 m 와 10 m 로 나뉜다', () => {
  const p = M.burst(5, 15, 1);
  near(p.a[0], 80); near(p.b[0], 40); near(p.c[0], 50); near(p.c[1], 25);
  near(1 * (p.a[0] - p.c[0]), 3 * (p.c[0] - p.b[0]));
});

test('문제: 절반이 뚝 떨어지면 90 m, 15 N·s 로 90 m 에 보내려면 1.5 kg', () => {
  const s = M.split(20, 2); near(s.b[0], 0); near(s.a[0], 20);
  near(M.land(20, 2).b, 30); near(M.land(20, 2).a, 90);
  near(M.land(15, 1.5).a, 90); near(M.land(15, 1.5).b, 42);
});

test('배: 60 kg 이 120 kg 배에서 3 m 걸으면 배는 1 m 밀리고 질량중심은 그 자리', () => {
  near(M.boat(60, 120), 1); near(M.boat(40, 160), .6); near(M.boat(60, 300), .5);
  const c0 = M.deck(60, 120, 0).c;
  for (let k = 0; k <= 1; k += .1) { const d = M.deck(60, 120, k); near(d.c, c0); near(60 * (d.p - d.c), 120 * (d.c - d.b), 1e-9); }
  near(M.deck(60, 120, 1).p - M.deck(60, 120, 0).p, 2);
});

test('몸을 활처럼 휘면 질량중심이 바보다 아래에 있을 수 있다', () => {
  near(M.FLOP.reduce((a, p) => a + p[0], 0), 1);
  const [x, y] = M.center(M.FLOP); assert.ok(y < -.03 && y > -.1, String(y)); assert.ok(Math.abs(x) < .3);
});
