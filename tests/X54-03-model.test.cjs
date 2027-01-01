// X54-03 스핀 ½ 모형: node --test tests/X54-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X54/03/X54-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const same = (a, b, e = 1e-12) => a.forEach((c, i) => c.forEach((v, j) => near(v, b[i][j], e)));
const mat = (A, B) => A.map(r => [0, 1].map(j => [0, 1].reduce((s, k) => { const a = r[k], b = B[k][j]; return [s[0] + a[0] * b[0] - a[1] * b[1], s[1] + a[0] * b[1] + a[1] * b[0]]; }, [0, 0])));
test('두 확률의 합은 1, 잘 아는 각의 값', () => {
  for (let d = 0; d <= 720; d += 7) { near(M.up(d) + M.down(d), 1); near(M.up(d), M.abs2(M.dot(M.plus(d), [[1, 0], [0, 0]])), 1e-12); near(M.down(d), M.abs2(M.dot(M.minus(d), [[1, 0], [0, 0]])), 1e-12); }
  near(M.up(0), 1); near(M.up(60), .75); near(M.up(90), .5); near(M.up(120), .25); near(M.up(180), 0);
});
test('z → x → z: 첫 자석에서 위로 나온 원자의 ¼ 씩, 60° 로 기울이면 아래가 3/16', () => {
  const [a, b] = M.chain(90, 3); near(a, .25); near(b, .25); near(M.chain(60, 3)[1], 3 / 16); near(M.chain(0, 3)[1], 0);
  for (let d = 0; d <= 180; d += 5) { const q = M.chain(d, 3); near(q[0] + q[1], M.up(d)); near(q[1], Math.sin(d * Math.PI / 180) ** 2 / 4); }
});
test('재지 않고 두 갈래를 되모으면 처음 상태 그대로다', () => {
  for (const d of [30, 90, 140]) { const s = [[1, 0], [0, 0]], a = M.dot(M.plus(d), s)[0], b = M.dot(M.minus(d), s)[0]; same([0, 1].map(k => [a * M.plus(d)[k][0] + b * M.minus(d)[k][0], 0]), s); }
});
test('파울리 행렬: 고윳값 ±1 과 고유 벡터, 제곱은 1, σxσy − σyσx = 2iσz', () => {
  for (const k of ['x', 'y', 'z']) { [1, -1].forEach((v, j) => { const s = M.EIG[k][j]; near(M.norm(s), 1); same(M.act(M.PAULI[k], s), s.map(c => c.map(x => x * v))); }); near(M.abs2(M.dot(...M.EIG[k])), 0); mat(M.PAULI[k], M.PAULI[k]).forEach((r, i) => r.forEach((c, j) => { near(c[0], i === j ? 1 : 0); near(c[1], 0); })); }
  const P = mat(M.PAULI.x, M.PAULI.y), Q = mat(M.PAULI.y, M.PAULI.x); P.forEach((r, i) => r.forEach((c, j) => { const z = M.PAULI.z[i][j]; near(c[0] - Q[i][j][0], -2 * z[1]); near(c[1] - Q[i][j][1], 2 * z[0]); }));
  for (let d = 0; d < 360; d += 23) { same(M.act(M.sigma(d), M.plus(d)), M.plus(d)); same(M.act(M.sigma(d), M.minus(d)), M.minus(d).map(c => c.map(x => -x))); }
});
test('360° 돌리면 부호가 바뀌고 720° 돌리면 돌아온다', () => {
  for (const s of [M.plus(0), M.plus(70), M.EIG.y[0]]) { same(M.turn(360, s), s.map(c => c.map(x => -x))); same(M.turn(720, s), s); same(M.turn(180, M.turn(180, s)), s.map(c => c.map(x => -x))); near(M.norm(M.turn(123, s)), 1); }
  same(M.turn(50, M.plus(0)), M.plus(50)); near(M.amp(360), -1); near(M.amp(720), 1);
});
test('갈라진 거리: 기울기에 비례, 속력의 제곱에 반비례, 조금씩 더해 센 값과 같다', () => {
  near(M.split(20, 600) / M.split(10, 600), 2); near(M.split(10, 400) / M.split(10, 800), 4); near(M.split(0, 600), 0);
  near(M.split(18, 600), M.split(8, 400), 1e-12);
  near(M.split(10, 600), .176, .001); near(M.force(10), 9.274e-21, 1e-24); near(M.time(600) * 1e6, 58.3, .05);
  const a = M.force(10) / M.MAG, n = 20000, h = M.time(600) / n; let z = 0, u = 0; for (let i = 0; i < n; i++) { u += a * h; z += (u - a * h / 2) * h; } near(2 * z * 1e3, M.split(10, 600), 1e-9);
  near(M.MAG * 600 / 1.99285e-24, 54, .2);   // 문헌의 평균 운동량 54 a.u. 와 견줌
});
test('줄의 수 2s + 1, 난수는 고르다', () => {
  near(M.lines(.5), 2); near(M.lines(1.5), 4);
  for (const j of [0, 1, 2]) { let s = 0, q = 0; for (let k = 0; k < 4000; k++) { const r = M.roll(k, j); assert.ok(r >= 0 && r < 1); s += r; q += r * M.roll(k, j + 1); } near(s / 4000, .5, .02); near(q / 4000, .25, .02); }
});
