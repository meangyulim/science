// X22-01 유전체의 경계 모형: node --test tests/X22-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X22/01/X22-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {hypot, sqrt, tan, PI, cos, sin, atan} = Math, R = PI / 180;

test('10 kV/m, 45°, κ = 2: 나란한 조각 7.07 그대로, 수직 조각 7.07 → 3.54, 각 63.4°', () => { const b = M.bend(10, 45, 2); near(b.p, 7.071, 1e-3); near(b.n1, 7.071, 1e-3); near(b.n2, 3.536, 1e-3); near(b.th2, 63.435, 1e-3); near(M.turn(45, 2), b.th2); });
test('경계 조건: E∥ 는 같고 εE⊥ 도 같다. tanθ₂/tanθ₁ = κ', () => { for (const th of [5, 30, 60, 80]) for (const k of [1, 2.5, 10]) { const b = M.bend(7, th, k); near(b.E2 * sin(b.th2 * R), 7 * sin(th * R), 1e-9); near(k * b.E2 * cos(b.th2 * R), 7 * cos(th * R), 1e-9); near(tan(b.th2 * R) / tan(th * R), k, 1e-9); } });
test('드러난 전하가 수직 조각의 차이를 만든다: ε₀(E₁⊥ − E₂⊥) = σ', () => { const b = M.bend(10, 45, 2); near(M.E0 * (b.n1 - b.n2), b.bound, 1e-9); near(b.D, 62.6, .05); });
test('문제: 30° 가 60° 로 꺾이면 κ = 3', () => near(M.need(30, 60), 3, 1e-9));
test('문제: 나란히 3, 수직 4 kV/m, κ = 4 이면 √10 ≈ 3.2 kV/m. 틀린 답 1.25 와 4.1', () => { const b = M.bend(5, atan(3 / 4) / R, 4); near(b.E2, sqrt(10), 1e-9); near(hypot(.75, 4), 4.07, .01); });
test('문제: κ 80 인 물질에 1° 로 들어간 선은 54° 로 눕는다. 거꾸로 45° 는 공기에서 0.7°', () => { near(M.turn(1, 80), 54.4, .05); near(M.back(45, 80), .716, .001); });
test('네모를 한 바퀴 돌면 일이 0 이다', () => { near(M.loop(10, 45, 2, 1, 10, .5, 1), 0, 1e-12); near(M.loop(10, 45, 2, 1, .1, 0, .25), .7071, 1e-4); });
test('빛은 45° 에서 28°(n = 1.5), 전기력선은 63°', () => { near(M.light(45, 1.5), 28.1, .05); assert.ok(M.turn(45, 2) > 45); });
test('이어지는 선은 1/κ 이다', () => { for (const k of [1, 2, 2.5, 4, 10]) { let n = 0; for (let i = 0; i < 200; i++) n += M.goes(i, k); near(n, 200 / k, 1); } });
test('유전체 공: 겉면에서 E∥ 와 κE⊥ 가 이어진다. κ = 4 이면 속의 E 는 절반, D 는 2배', () => {
  near(M.inE(4), .5); near(M.inD(4), 2);
  for (const a of [.1, .7, 1.3]) { const n = [cos(a), sin(a)], o = M.field(4, 1.0000001 * n[0], 1.0000001 * n[1]), i = [M.inE(4), 0], dot = (u, v) => u[0] * v[0] + u[1] * v[1], t = [-n[1], n[0]]; near(dot(o, t), dot(i, t), 1e-5); near(dot(o, n), 4 * dot(i, n), 1e-5); }
});
test('D 의 선은 공 겉면에서 끊기지 않고 전기장을 따라간다', () => {
  for (const y0 of [.3, .8, 1.2, 1.6]) { let last = M.ride(4, -4, y0); near(last, y0, .03); for (let x = -3.98; x < 4; x += .02) { const y = M.ride(4, x, y0); assert.ok(Math.abs(y - last) < .12); last = y; } for (const x of [-2, -1.4, 1.7]) { const y = M.ride(4, x, y0), e = M.field(4, x, y), d = (M.ride(4, x + 1e-3, y0) - M.ride(4, x - 1e-3, y0)) / 2e-3; near(d, e[1] / e[0], 1e-3); } }
});
test('반만 채우기 κ = 4: 옆으로 E 1·1, 2.5배. 겹쳐 E 1.6·0.4, 1.6배', () => { const a = M.half(0, 4), b = M.half(1, 4); near(a.air, a.in); near(a.C, 2.5); near(b.air, 1.6); near(b.in, .4); near(b.C, 1.6); near((b.air + b.in) / 2, 1); });
test('나눠 갖기: 300 V 는 빈 틈 240 V 와 유전체 60 V', () => { near(300 * M.pot(4, .5), 60, 1e-9); near(M.pot(4, 1), 0, 1e-12); near(M.pot(4, 0), 1); });
test('틈이 얇아지면 κ 배에 다가간다. 겹쳐 채운 용량은 2배를 넘지 못한다', () => { near(M.gap(4, .02), 3.77, .01); near(M.gap(4, 1e-6), 4, 1e-4); near(M.half(1, 1e6).C, 2, 1e-4); near(M.fill(1.5), 3); });
test('문제: κ = 3, 10 kV/m 속의 납작한 틈은 30, 길쭉한 구멍은 10', () => { near(M.pancake(10, 3), 30); near(M.needle(10, 3), 10); });
