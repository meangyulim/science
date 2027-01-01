// X15-04 해밀턴 방정식 모형: node --test tests/X15-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X15/04/X15-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {PI} = Math, RAD = PI / 180;

test('H 의 기울기가 θ̇ 와 −ṗ 이고, 작은 흔들림의 주기는 3.14초다', () => {
  const e = 1e-5; for (const [q, p] of [[.4, 1], [2.5, -3], [-1, 4]]) { near((M.H(q, p + e) - M.H(q, p - e)) / 2 / e, M.qdot(p), 1e-8); near(-(M.H(q + e, p) - M.H(q - e, p)) / 2 / e, M.pdot(q), 1e-8); }
  near(M.period(1e-6), PI, 1e-5); near(M.H(0, 4), 8); near(M.H(PI, 0), 8);
});

test('풀어 낸 길에서 H 가 그대로고, 셈한 주기에 제자리로 온다', () => {
  for (const [q, p] of [[.5, 0], [2.6, 0], [0, 3.9], [0, 4.5], [1, -5]]) {
    const R = M.track(q, p), Z = R.X[R.X.length - 1]; for (const [a, b] of R.X) near(M.H(a, b), R.E, 2e-6);
    near(Z[0] - q, R.spin ? 2 * PI * Math.sign(p) : 0, 2e-5); near(Z[1], p, 2e-5);
  }
});

test('30°, 90°, 150°, 170° 에서 놓으면 3.2, 3.7, 5.5, 7.7초', () => {
  [[30, 3.2], [90, 3.7], [150, 5.5], [170, 7.7]].forEach(([d, T]) => near(M.period(M.H(d * RAD, 0)), T, .05));
  near(M.reach(M.H(1.2, 0)), 1.2, 1e-9); near(M.reach(9), PI);
});

test('고리의 넓이가 에너지에 따라 느는 비율이 주기다', () => {
  const S = E => { const n = 20000, a = M.reach(E); let s = 0; for (let i = 0; i < n; i++) { const u = PI * (i + .5) / n, q = a * Math.cos(u); s += 2 * Math.sqrt(Math.max(0, 2 * (E - M.H(q, 0)))) * a * Math.sin(u) * PI / n; } return s; };
  for (const E of [1, 4, 7]) near((S(E + .01) - S(E - .01)) / .02, M.period(E), 2e-3);
});

test('갈림선 위의 점은 8 J 이고 꼭대기에 다가가기만 한다', () => {
  for (const t of [-2, 0, .7, 3, 6]) { const [q, p] = M.edge(t); near(M.H(q, p), 8, 1e-9); assert.ok(q < PI && p > 0); }
  const e = 1e-5, [a] = M.edge(1 - e), [b] = M.edge(1 + e); near((b - a) / 2 / e, M.edge(1)[1], 1e-6); assert.ok(PI - M.edge(3)[0] < .01);
});

test('60°에서 겨우 넘기려면 √12 ≈ 3.46, 막대로는 3.5', () => {
  near(M.H(60 * RAD, Math.sqrt(12)), 8, 1e-9); assert.ok(M.H(60 * RAD, 3.4) < 8 && M.H(60 * RAD, 3.5) > 8);
});

test('용수철 진자의 고리 넓이는 2πE/ω: 2 kg, 8 N/m, 4 J 이면 4π', () => { near(M.loop(2, 8, 4), 4 * PI, 1e-9); near(M.loop(2, 8, 4), 2 * PI * 4 / 2, 1e-9); });

test('저항이 없으면 무리의 넓이가 그대로고, 있으면 e^(−γt) 로 준다(다각형으로 셈)', () => {
  near(M.area(M.square(0)), .5, 1e-12);
  for (const c of [0, 1, 2]) for (const g of [0, .1, .3]) { const S = M.swarm(c, g); for (const t of [2, 4, 6, 8]) { const A = M.area(S.at(t)), want = .5 * M.shrink(g, t); assert.ok(Math.abs(A - want) < .012, `${c} ${g} ${t}초: ${A} ≠ ${want}`); } }
});

test('둘레는 늘어나고 갈림선 근처에서 가장 많이 늘어난다', () => {
  for (const c of [0, 1, 2]) near(M.stretch(c, 0, 0), 1, 1e-9);
  const L = [0, 1, 2].map(c => M.stretch(c, 0, 8)); assert.ok(L[2] > 3 * L[1] && L[1] > 3 && L[0] < 2, L.join());
});

test('옆으로 밀기와 위아래로 밀기는 넓이를 바꾸지 않고, 잘게 번갈아 하면 흐름이 된다', () => {
  const P = M.square(1); near(M.area(M.slideQ(P, .7)), .5, 1e-9); near(M.area(M.slideP(P, .3)), .5, 2e-4);
  const Z = M.flow(P, 1), far = n => Math.max(...M.split(P, 1, n).map((a, i) => Math.hypot(a[0] - Z[i][0], a[1] - Z[i][1]))); assert.ok(far(4) > 2 * far(16) && far(400) < .02, `${far(4)} ${far(16)} ${far(400)}`);
});

test('푸아송 괄호: {θ, H} = p, {p, H} = −4 sin θ, {H, H} = {H², H} = 0', () => {
  for (const [q, p] of [[.8, 1.5], [-2, 3]]) { near(M.bracket(a => a, q, p), p, 1e-6); near(M.bracket((a, b) => b, q, p), -4 * Math.sin(q), 1e-6); near(M.bracket(M.H, q, p), 0, 1e-6); near(M.bracket((a, b) => M.H(a, b) ** 2, q, p), 0, 1e-5); }
});

test('넓이가 절반이 되는 때는 저항 0.1에서 6.9초, 자유 입자 무리의 넓이는 2 그대로', () => {
  near(M.shrink(.1, Math.log(2) / .1), .5, 1e-12); assert.ok(Math.abs(M.shrink(.1, 7) - .5) < .01 && Math.abs(M.shrink(.1, 6) - .5) > .025 && Math.abs(M.shrink(.1, 8) - .5) > .025);
  const P = [[0, 1], [2, 1], [2, 2], [0, 2]], Q = M.slideQ(P, 3); near(M.area(Q), 2, 1e-12); near(Math.max(...Q.map(a => a[0])) - Math.min(...Q.map(a => a[0])), 5, 1e-12);
});

test('운동량을 뒤집으면 지나온 길을 되짚어 처음 네모(p 의 부호만 반대)로 모인다', () => {
  const P = M.square(1), Z = M.flow(P, 6).map(([q, p]) => [q, -p]), B = M.flow(Z, 6); B.forEach(([q, p], i) => { near(q, P[i][0], 1e-4); near(p, -P[i][1], 1e-4); });
});
