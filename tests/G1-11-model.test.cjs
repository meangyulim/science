// G1-11 궤도 옮기기 모형: node --test tests/G1-11-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/11/G1-11-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('낮은 궤도에서 정지 궤도로: 2.42 km/s 와 1.47 km/s 를 더한다', () => {
  const u = M.first(M.HIGH), t = M.raise(u);
  near(M.circ(M.LOW), 7.727, .001); near(M.circ(M.HIGH), 3.079, .001); near(M.period(M.HIGH) / 3600, 23.92, .01);
  near(u, 2.424, .001); near(t.v, 10.151, .001); near(t.far, 42200, 1e-6); near(t.va, 1.612, .001); near(t.second, 1.467, .001); near(t.time / 3600, 5.28, .01);
  near(t.va / t.v, M.LOW / M.HIGH, 1e-12); assert.ok(t.need < M.circ(M.LOW));
});

test('막대의 2.42 km/s 만 정지 궤도(±500 km)에 닿는다', () => {
  const ok = []; for (let i = 0; i <= 140; i++) { const u = i * .02; if (Math.abs(M.raise(u).far - M.HIGH) < 500) ok.push(+u.toFixed(2)); }
  assert.deepEqual(ok, [2.42]); near(M.raise(2.42).far, 41958, 60);
});

test('운동 에너지는 25 줄고 위치 에너지는 그 두 배인 50 늘어난다. 두 번의 엔진이 보탠 것도 25', () => {
  const a = M.energyCirc(M.LOW), b = M.energyCirc(M.HIGH), t = M.raise(M.first(M.HIGH));
  near(a.K, 29.85, .01); near(b.K, 4.74, .01); near(a.U, -59.70, .01); near(b.U, -9.48, .01);
  near(a.K - b.K, 25.1, .05); near(b.U - a.U, 2 * (a.K - b.K), 1e-9);
  near(M.kin(t.v) - a.K + M.kin(t.need) - M.kin(t.va), b.E - a.E, 1e-9); near(b.E - a.E, 25.1, .05);
  near(M.kin(t.v) + M.pot(M.LOW), M.kin(t.va) + M.pot(M.HIGH), 1e-9);
});

test('타원의 긴반지름은 정지 궤도의 0.58배, 반 바퀴에 5.3시간', () => {
  const a = (M.LOW + M.HIGH) / 2; near(a / M.HIGH, .579, .001); near((a / M.HIGH) ** 1.5 * 24 / 2, 5.29, .02); near(M.period(a) / 7200, 5.28, .01);
});

test('시간표: 반 바퀴 뒤 먼 점에 닿고 에너지가 그대로다', () => {
  const t = M.raise(2); for (let i = 0; i <= 10; i++) { const q = M.fly(M.LOW, t.a, t.time * i / 10); near(M.kin(q.v) + M.pot(q.r), -M.GM / (2 * t.a), 1e-9); }
  near(M.fly(M.LOW, t.a, t.time).r, t.far, 1e-6); near(M.fly(M.LOW, t.a, t.time).f, Math.PI, 1e-6); near(M.fly(M.LOW, t.a, 0).r, M.LOW, 1e-9);
});

test('우주정거장: 한 바퀴 92.8분. 앞으로 30 m/s 를 더하면 한 바퀴 뒤 500 km 쯤 뒤처진다', () => {
  near(M.circ(M.ST), 7.670, .001); near(M.period(M.ST) / 60, 92.8, .05);
  near(M.chase(30).gain, -507, 2); near(M.chase(-30).gain, 495, 2); near(M.chase(-30).dt, 64.5, .3); near(M.chase(-30).T / 60, 91.8, .05); near(M.chase(-30).other - M.R, 295, 1);
  near(M.chase(-10).dt, 21.6, .3); near(M.chase(-10).gain, 166, 1); near(M.chase(0).gain, 0, 1e-9);
  for (let u = -40; u <= 40; u += 2) assert.ok(Math.min(M.chase(u).other, M.ST) - M.R > 200);
});

test('정거장에서 보면 처음에는 앞으로 가다가 11분쯤 뒤부터 뒤로 밀린다', () => {
  const c = M.chase(30); let best = 0, at = 0; for (let t = 0; t < c.T; t += 5) { const q = M.seen(30, t); if (q.x > best) { best = q.x; at = t; } }
  near(at / 60, 10.7, .4); near(best, 12.7, .5); near(M.seen(30, c.T).x, c.gain, 3); near(M.seen(30, c.T).y, 0, 1e-6); near(M.seen(-30, M.chase(-30).T, 495).x, 0, 3);
  near(M.seen(30, c.T / 2).y, c.other - M.ST, 1e-6); assert.ok(M.seen(30, 60).x > 0 && M.seen(-30, 60).x < 0);
});

test('−20 m/s 만 330 km 앞의 정거장과 한 바퀴 만에 만난다', () => {
  const ok = []; for (let u = -40; u <= 40; u += 2) if (Math.abs(M.chase(u).gain - 330) < 8) ok.push(u);
  assert.deepEqual(ok, [-20]);
});

test('공기에 스쳐 400 km 에서 200 km 로 낮아지면 더 빨라진다', () => {
  near(M.circ(6800), 7.67, .01); near(M.circ(6600), 7.785, .01);
  const a = M.energyCirc(6800), b = M.energyCirc(6600); assert.ok(b.E < a.E && b.K > a.K); near(b.K - a.K, a.E - b.E, 1e-9);
});
