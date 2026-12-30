// G1-02 공기 저항이 있는 포물선 모형: node --test tests/G1-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/02/G1-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('저항이 없으면 진공의 포물선과 같다', () => {
  for (const th of [15, 30, 45, 60]) near(M.fly(0, th).R, M.vacuum(th), .05);
  near(M.vacuum(45), 160); near(M.vacuum(30), M.vacuum(60)); near(M.vacuum(30), 139, .5); near(M.vacuum(15), 80, 1e-9);
});

test('40 m/s, 45도: 약 97 m, 57도로 떨어지고 오를 때 2.3초 내려올 때 2.6초', () => {
  const f = M.fly(1, 45);
  near(f.R, 96.5, .3); near(f.land, 57, .5); near(f.top.t, 2.3, .05); near(f.T - f.top.t, 2.6, .05);
  assert.ok(f.top.x > f.R / 2); near(f.top.vx, 20, .5);
  [26, 22, 19, 17].forEach((d, i) => near(f.at(i + 1).x - f.at(i).x, d, .6));
});

test('잘게 나누어도 답이 같다', () => { near(M.fly(1, 45).R, M.fly(1, 45, 40, .002).R, .02); near(M.fly(2, 30).R, M.fly(2, 30, 40, .002).R, .02); });

test('쏜 직후 저항은 1.36 N, 무게는 1.45 N. 가로 몫 0.82 N, 세로 몫 1.09 N', () => {
  near(M.drag(40), 1.36, 1e-9); near(M.M * M.G, 1.45, 1e-9);
  const [ax, ay] = M.acc(24, 32, 1); near(-ax * M.M, .816, 1e-9); near((-ay - M.G) * M.M, 1.088, 1e-9);
});

test('0.5초 조각은 잘게 할수록 실제 길에 가까워진다', () => {
  const land = dt => { const P = M.pieces(1, 45, dt), b = P[P.length - 1], a = P[P.length - 2]; return a.x + (b.x - a.x) * a.y / (a.y - b.y); };
  let was = Infinity;
  for (const dt of [.5, .25, .1, .02]) { const e = Math.abs(land(dt) - M.fly(1, 45).R); assert.ok(e < was); was = e; }
});

test('30도가 60도보다 약 10 m 더 가고, 지나온 길은 98 m 와 124 m', () => {
  const a = M.fly(1, 30), b = M.fly(1, 60);
  near(a.R - b.R, 10, .3); near(a.L, 98, .5); near(b.L, 124, .5); near(b.keep, .48, .01);
});

test('가로 속력은 지나온 길에 따라 같은 비율로 줄어든다: 100 m 에 56%, 200 m 에 31%', () => {
  near(M.keep(100), .56, .01); near(M.keep(200), .31, .005); near(M.keep(200), M.keep(100) ** 2);
  for (const th of [20, 45, 70]) { const f = M.fly(1, th); for (const p of f.row) near(p.vx / f.row[0].vx, M.keep(p.s), 5e-4); }
});

test('가장 먼 각: 야구공 41도 97 m, 저항이 클수록 작아진다. 2배 무거우면 43도 119 m', () => {
  near(M.best(1).th, 41, .5); near(M.best(1).R, 97.2, .3); assert.ok(M.best(1).R - M.fly(1, 45).R < 1);
  near(M.best(.5).th, 43, .5); near(M.best(.5).R, 119, .5);
  let was = 45.1; for (const c of [.25, .5, 1, 2, 3, 4]) { const b = M.best(c).th; assert.ok(b < was); was = b; }
});

test('셔틀콕: 공기 길이 약 6.5 m, 29도에서 14 m', () => { near(M.FAR / 26.2, 6.5, .03); near(M.best(26.2).th, 29.4, .4); near(M.best(26.2).R, 14.1, .2); });

test('문제: 80 m 는 23도와 61도, 진공의 15도로는 62 m. 92 m 앞 4 m 담장은 37도에서 48도', () => {
  near(M.fly(1, 23).R, 80, 1.6); near(M.fly(1, 61).R, 80, 1.6); near(M.fly(1, 15).R, 62, .6);
  const high = th => { const r = M.fly(1, th).row, i = r.findIndex(p => p.x >= 92); return i < 0 ? -1 : r[i].y; };
  for (let th = 37; th <= 48; th++) assert.ok(high(th) > 4, `${th}`);
  assert.ok(high(36) < 4 && high(49) < 4);
});
