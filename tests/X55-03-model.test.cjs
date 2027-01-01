// X55-03 변분 원리 모형: node --test tests/X55-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X55/03/X55-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('골짜기 셋, 모양 둘의 평균 에너지는 식과 수치 적분이 같다', () => {
  for (const p of [0, 1, 2]) for (const h of [0, 1]) for (const w of [.1, .2, .28, .47, .8]) {
    const a = M.mean(p, h, w), b = M.tally(p, h, w);
    near(a.K, b.K, 1e-6); near(a.U, b.U, 1e-6); near(a.E, a.K + a.U);
  }
});

test('어떤 폭에서도 진짜 바닥 에너지보다 낮지 않다', () => {
  for (const p of [0, 1, 2]) for (const h of [0, 1]) for (let w = .05; w < 1.5; w += .01) assert.ok(M.mean(p, h, w).E >= M.TRUE[p] - 1e-12, `${p} ${h} ${w}`);
});

test('진짜 바닥 에너지: 용수철 ħω/2, 1 nm 상자 0.376 eV, 비탈 0.787 eV (격자에서 쏘아 확인)', () => {
  near(M.TRUE[0], .5); near(M.TRUE[1], .3760, 1e-4); near(M.TRUE[2], .7868, 1e-4);
  /* 비탈: 벽에서 0 으로 출발해 적분하고 꼬리의 부호가 바뀌는 에너지를 찾는다 */
  const tail = e => { const h = .0005; let a = 0, b = h; for (let x = h; x < 2.6; x += h) { const c = 2 * b - a + h * h * 2 / M.H * (M.F * x - e) * b; a = b; b = c; } return b; };
  let a = .6, b = .9; assert.ok(tail(a) > 0 && tail(b) < 0);
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (tail(c) > 0) a = c; else b = c; }
  near(a, M.TRUE[2], 2e-4);
});

test('용수철 + 종 모양은 꼭 ħω/2, 세모는 약 9.5% 높다', () => {
  near(M.BEST[0][0].E, .5, 1e-9); near(M.BEST[0][0].w, M.A0, 1e-5); near(M.A0, .276, 1e-3);
  const q = M.mean(0, 0, M.A0); near(q.K, q.U);
  near(M.BEST[0][1].E, .5 * Math.sqrt(1.2), 1e-9); near(M.BEST[0][1].E / .5, 1.0954, 1e-4);
  near(M.BEST[0][1].w, .289, 1e-3);
});

test('상자와 비탈에서는 가장 잘 맞춰도 조금 높다', () => {
  const r = (p, h) => M.BEST[p][h].E / M.TRUE[p] - 1;
  assert.ok(r(1, 0) > 0 && r(1, 0) < 2e-5, r(1, 0)); near(r(1, 1), 12 / Math.PI ** 2 - 1, 1e-6);
  near(r(2, 0), .0029, 1e-4); near(r(2, 1), .1656, 1e-3);
  near(M.BEST[2][0].w, .466, 1e-3); near(M.BEST[2][0].E, .7890, 1e-4);
});

test('문제: 막대의 한 칸(0.01 nm)에서 가장 낮은 폭', () => {
  const g = p => { let k = 10; for (let i = 10; i <= 80; i++) if (M.mean(p, 0, i / 100).E < M.mean(p, 0, k / 100).E) k = i; return k / 100; };
  assert.equal(g(0), .28); assert.equal(g(2), .47);
});

test('문제: 운동 0.90 eV 와 위치 0.40 eV 이면 폭을 바꿔 얻는 가장 낮은 합은 1.20 eV', () => {
  const f = z => .9 / z / z + .4 * z * z, z = M.low(f, .3, 4); near(f(z), 1.2, 1e-9); near(.9 / z / z, .6, 1e-6);
});

test('고른 모양은 진짜 상태들의 섞임: 몫의 합은 1, 몫으로 셈한 평균 에너지가 바로 그 값', () => {
  for (const w of [.16, .28, .5]) {
    let s = 0, e = 0; for (let n = 0; n <= 300; n += 2) { const c = M.shareBell(n, w); s += c; e += c * (n + .5); }
    near(s, 1, 1e-6); near(e, M.mean(0, 0, w).E, 1e-4);
    for (const n of [0, 2, 4, 6]) near(M.share(n, 0, w), M.shareBell(n, w), 1e-6);
  }
  assert.ok(M.share(0, 1, .289) > .97 && M.share(0, 1, .289) < 1);
});

test('헬륨: E(Z) = (Z² − 27Z/8)·27.2 eV, 가장 낮은 곳은 Z = 27/16 에서 −77.5 eV', () => {
  for (const Z of [1, 1.5, 2, 2.2]) near(M.energy(Z), (Z * Z - 27 * Z / 8) * M.HA, 1e-9);
  near(M.bestZ(), 27 / 16); near(M.low(z => M.energy(z), 1, 2.5), 27 / 16, 1e-5);
  near(M.energy(27 / 16), -77.5, .02); near(M.energy(2), -74.8, .05);
  near((27 / 16 - 1) % (1 / 16), 0);   // 막대로 꼭 닿는다
  const q = M.atom(27 / 16); near(2 * q.K + q.A + q.R, 0, 1e-9);   // 가장 낮은 곳에서 위치 = −2 × 운동
});

test('밀침의 평균 (5/8)Z 는 껍질끼리 더한 값과 같다', () => {
  for (const Z of [1, 27 / 16, 2]) near(M.push(Z), .625 * Z, 1e-7);
  near(M.atom(2).R, 34.0, .02);
});

test('밀침을 아예 빼면 −108.8 eV: 다른 문제라서 실제보다 낮다. 밀침을 넣으면 어떤 Z 도 실제보다 높다', () => {
  near(M.energy(2, 0), -108.8, .05); near(M.bestZ(0), 2); near(M.REAL, -79.0, .01);
  assert.ok(M.energy(2, 0) < M.REAL);
  for (let Z = .5; Z < 3.5; Z += .01) { assert.ok(M.energy(Z) > M.REAL); assert.ok(M.energy(Z, 0) >= M.energy(2, 0) - 1e-9); }
  near(M.energy(27 / 16) / M.REAL, .981, .001);
});

test('서로 피하는 모양을 하나 더하면 −78.7 eV, 그래도 실제보다 높다', () => {
  near(M.shy(27 / 16, 0), M.energy(27 / 16), 1e-9); near(M.shy(2, 0), M.energy(2), 1e-9);
  near(M.SHY.E / M.HA, -2.8911, 2e-4); near(M.SHY.E, -78.7, .05);
  assert.ok(M.SHY.E > M.REAL && M.SHY.E < M.energy(27 / 16));
});

test('문제: 리튬 이온(핵 3, 전자 둘)은 Z = 43/16', () => {
  near(M.bestZ(1, 3), 43 / 16); near(M.low(z => M.energy(z, 1, 3), 1.5, 3.5), 43 / 16, 1e-5);
});

test('보이는 전하: 핵 바로 곁에서 2, 멀리서 1', () => {
  near(M.seen(1e-4, 2), 2, 1e-9); near(M.seen(12, 2), 1, 1e-9); near(M.inner(M.draw(.5, 1.7), 1.7), .5, 1e-9);
});

test('그림에 쓰는 모양: 넓이 식이 수치 적분과 같고 진짜 모양의 넓이는 1', () => {
  for (const p of [0, 1, 2]) for (const h of [0, 1]) for (const w of [.1, .28, .47, .8]) near(M.area(p, h, w), M.tally(p, h, w).n, 1e-6);
  near(M.add(x => M.real(0, x) ** 2, -2, 2), 1, 1e-6); near(M.add(x => M.real(1, x) ** 2, -.5, .5), 1, 1e-6); near(M.add(x => M.real(2, x) ** 2, 0, 1.9), 1, 1e-3);
  /* 비탈에서 가장 잘 맞춘 모양은 진짜 모양과 거의 겹친다 */
  const q = M.shape(2, 0, .466), n = Math.sqrt(M.area(2, 0, .466)); assert.ok(M.add(x => q.f(x) / n * M.real(2, x), 0, 1.9) ** 2 > .995);
});
