// G4-14 핵분열과 연쇄 반응 모형: node --test tests/G4-14-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/14/G4-14-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('세대마다 k배: k 1.2 로 세 세대면 약 173번, 0.8 이면 약 51번, 1이면 그대로', () => {
  near(M.fissions(1.2, 3), 172.8, 1e-9); near(M.fissions(.8, 3), 51.2, 1e-9);
  near(M.fissions(1.2, 8), 430, 1); near(M.fissions(.8, 8), 17, .3);
  for (let n = 0; n < 11; n++) near(M.fissions(1, n), 100);
  near(M.energy(1, 0), 20000);
});

test('확률로 뽑은 연쇄 반응은 평균이 100 × kⁿ 과 같다', () => {
  for (const k of [.8, 1, 1.2]) {
    const sum = Array(9).fill(0), N = 400;
    for (let s = 1; s <= N; s++) M.chain(k, 8, s).forEach((v, i) => { sum[i] += v / N; });
    sum.forEach((v, n) => near(v / M.fissions(k, n), 1, .05));
  }
  assert.deepEqual(M.chain(1.2, 8, 3), M.chain(1.2, 8, 3));                    // 씨앗이 같으면 같은 화면
  /* 화면에 그리는 세 판은 식에서 크게 벗어나지 않는다 */
  for (const [k, s] of [[.8, 6], [1, 3], [1.2, 3]]) near(M.chain(k, 8, s)[8] / M.fissions(k, 8), 1, .13);
});

test('에너지의 몫을 더하면 약 200 MeV, 우라늄 235 1 g 은 석탄 약 3톤', () => {
  near(M.SHARE.reduce((a, b) => a + b), 202.5, .1);
  near(M.gram() / 1e10, 8.2, .05); near(M.coal(), 2.8, .05);
  near(M.EF * 1e6 / 4.08 / 1e7, 4.9, .1);                                      // 탄소 하나가 탈 때(393.5 kJ/mol = 4.08 eV)의 약 5,000만 배
  assert.equal(1 + 235, 141 + 92 + 3); assert.equal(92, 56 + 36);
});

test('작은 덩어리에서 중성자가 더 많이 샌다', () => {
  const leak = r => { let k = 0; for (let s = 1; s <= 60; s++) k += M.wander(r, 24, s).filter(o => o.end === 'out').length; return k / 1440; };
  assert.ok(leak(1.5) > leak(3) && leak(3) > leak(5)); assert.ok(leak(1.5) > .6 && leak(5) < .5);
});

test('수소와 평균 18번쯤 부딪히면 200만 eV 가 0.025 eV 가 된다', () => {
  near(M.bumps, 18.2, .1);
  let n = 0; for (let s = 1; s <= 3000; s++) n += M.slowing(s).length - 1; near(n / 3000, 18.7, .5);
  near(M.nspeed(M.FAST), 19600, 100); near(M.nspeed(M.SLOW), 2.19, .02);
});

test('물의 밀도 식이 IAPWS-97 자료(15.5 MPa)와 맞고, 뜨거울수록 k 가 작다', () => {
  for (const [T, d] of [[290, .7462], [300, .7265], [310, .7048], [320, .6802], [330, .6515]]) near(M.density(T), d, .0015);
  near(M.mult(50, 310), 1); near(M.mult(20, 320), 1, 1e-9);
  assert.ok(M.mult(50, 330) < M.mult(50, 310) && M.mult(80, 310) < 1 && M.mult(30, 310) > 1);
  for (const d of [0, 100]) for (const T of [290, 330]) assert.ok((M.mult(d, T) - 1) / M.mult(d, T) < M.BETA);
});

test('지발 중성자 덕분에 출력이 천천히 변한다', () => {
  near(M.BETA, .0065, .00005); near(M.power(1, 10), 1, 1e-9);
  assert.ok(M.power(1.001, 10) < 1.7 && M.prompt(1.001, 10) > 20000);
  near(M.prompt(1.001, .693), 2, .01);
  /* 오래 지나면 역시간 방정식의 증가율과 같다: ρ = Σ βω/(ω+λ) */
  const k = 1.001, w = Math.log(M.power(k, 260) / M.power(k, 200)) / 60, rho = M.LATE.reduce((s, [b, l]) => s + b * w / (w + l), 0);
  near(rho, (k - 1) / k, 1e-6);
  assert.ok(M.power(.999, 10) < 1 && M.power(.999, 60) < M.power(.999, 10));
});

test('제어봉을 조금 뽑아도 물이 데워지며 k 가 1 로 돌아온다', () => {
  const L = M.feedback(30), e = L[L.length - 1], top = Math.max(...L.map(q => q[3]));
  near(top, 1.0006, 1e-6); assert.ok(e[3] - 1 < .0001 && e[1] > 1.1 && e[1] < 1.25 && e[2] > 314 && e[2] < 318);
});

test('붕괴열: 3000 MW 원자로를 멈춘 직후 195 MW, 하루 뒤 물 약 5 L', () => {
  near(M.decay(1) * M.FULL, 195, .1); near(M.decay(3600), .015, 1e-9); near(M.decay(86400), .004, 1e-9); near(M.decay(604800), .002, 1e-9);
  near(M.litres(86400), 4.7, .1); near(M.litres(1), 76, 1);
  for (let t = 1; t < 6e5; t *= 1.7) assert.ok(M.decay(t * 1.7) < M.decay(t));
});
