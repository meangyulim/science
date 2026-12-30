// G1-01 공기 저항과 종단 속도 모형: node --test tests/G1-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/01/G1-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('0.08 mm 방울의 종단 속도는 20 cm/s 이고 스토크스 식과 2% 안에서 같다', () => {
  near(M.vt(.08), 20);
  for (const d of [.04, .06, .08, .1]) near(M.vt(d) / M.stokes(d), 1, .02);
  near(M.drag(.08) * M.vt(.08) / 100, M.mass(.08) * M.G, 1e-6);            // bv = mg
});

test('0.02초 뒤 63%, 0.06초 뒤 95%, 0.1초 뒤에는 거의 20 cm/s', () => {
  near(M.speed(.02, .08), 12.64, .01); near(M.frac(.06, .08), .95, .001); near(M.speed(.1, .08), 19.87, .01);
  near(20 - M.speed(.02, .08), 7.4, .05); near(20 - M.speed(.04, .08), 2.7, .05); near(20 - M.speed(.06, .08), 1, .05);
});

test('0.01초 조각: 0, 10, 15, 17.5 cm/s. 잘게 나누면 실제 속력에 다가간다', () => {
  M.pieces(.01, 5, .08).forEach((v, i) => near(v, [0, 10, 15, 17.5, 18.75, 19.375][i]));
  near(M.left(15, .08), 2.5);
  let was = Infinity;
  for (const n of [2, 4, 8, 16, 64]) { const e = M.pieces(.04 / n, n, .08)[n] - M.speed(.04, .08); assert.ok(e > 0 && e < was); was = e; }
});

test('떨어진 거리는 속력을 조금씩 더한 값이다', () => {
  let s = 0; const n = 20000;
  for (let i = 0; i < n; i++) s += M.speed(.1 * (i + .5) / n, .08) * .1 / n;
  near(s, M.fall(.1, .08), 1e-6);
});

test('지름이 2배면 질량 8배, b 2배, 종단 속도 4배. 5 cm/s 는 0.04 mm', () => {
  near(M.mass(.08) / M.mass(.04), 8); near(M.drag(.08) / M.drag(.04), 2); near(M.vt(.08) / M.vt(.04), 4); near(M.vt(.04), 5);
});

test('80 kg 은 몸만 50 m/s, 50 m² 낙하산이면 5 m/s', () => {
  near(M.term(80, 0), 50); near(M.term(80, 50), 5, 1e-9); near(M.air(50, 0), 800);
  near(M.jump(5), 1.25); near(M.jump(50), 125);
});

test('문제: 무게 1000 N 에 kv² = 10v² 이면 10 m/s, 질량 2배는 약 1.4배, 40 kg 은 25 m²', () => {
  near(Math.sqrt(100 * M.G / 10), 10); near(M.term(100, 15), 10, .15);
  near(M.term(80, 25) / M.term(40, 25), Math.SQRT2); near(M.term(40, 25), 5, .03); near(M.term(80, 25), 7, .06);
});

test('펴는 동안 올라가지 않고, 저항은 무게의 3배를 넘었다가 다시 무게와 같아진다', () => {
  const at = M.open(80, 50); let top = 0;
  for (let t = .01; t <= 8; t += .01) { const a = at(t), b = at(t - .01); assert.ok(a.y > b.y && a.v > 0); assert.ok(a.a < .02); top = Math.max(top, a.R / 800); }
  assert.ok(top > 3 && top < 3.6); near(at(8).v, 5, .02); near(at(8).R, 800, 8);
});
