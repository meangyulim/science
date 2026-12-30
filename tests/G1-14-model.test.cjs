// G1-14 몰비열과 단열 과정 모형: node --test tests/G1-14-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/14/G1-14-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('몰비열: 헬륨 12.5, 20.8, 질소 20.8, 29.1 J/(mol·K). 어느 기체나 C_P − C_V = R', () => {
  near(M.molar(0, 0), 12.5, .05); near(M.molar(0, 1), 20.8, .05); near(M.molar(1, 0), 20.8, .05); near(M.molar(1, 1), 29.1, .05);
  for (const g of [0, 1]) near(M.molar(g, 1) - M.molar(g, 0), M.R);
  near(M.molar(0, 1) / M.molar(0, 0), 5 / 3); near(M.molar(1, 1) / M.molar(1, 0), 1.4);
});

test('1몰에 1000 J: 헬륨 80, 48 K, 질소 48, 34 K. 받은 열 = 내부 에너지 + 일', () => {
  near(M.rise(1000, 0, 0), 80.2, .05); near(M.rise(1000, 0, 1), 48.1, .05); near(M.rise(1000, 1, 0), 48.1, .05); near(M.rise(1000, 1, 1), 34.4, .05);
  for (const g of [0, 1]) for (const w of [0, 1]) near(M.molar(g, 0) * M.rise(1000, g, w) + M.push(1000, g, w), 1000, 1e-9);
  near(M.push(1000, 0, 1), 400); near(M.push(1000, 1, 1), 1000 * 2 / 7, 1e-9);   // 단원자 3:2, 이원자 5:2
});

test('고정한 헬륨 600 J 과 움직이는 질소 1400 J 은 똑같이 48.1 K 오른다', () => { near(M.rise(600, 0, 0), M.rise(1400, 1, 1), 1e-9); near(M.rise(600, 0, 0), 48.1, .05); });

test('헬륨 1몰 풍선을 10 K 데우는 데 208 J (안에 125 J, 미는 데 83 J)', () => { near(M.molar(0, 1) * 10, 208, .5); near(M.molar(0, 0) * 10, 125, .5); near(M.R * 10, 83, .5); });

test('부피를 절반으로 할 때마다 온도는 1.32배, 압력은 2.64배', () => {
  near(M.hot(2), 396, .5); near(M.hot(4), 522, .5); near(M.hot(8), 689, .5); near(M.hot(16), 909, .5); near(M.press(2), 2.64, .005);
  near(M.press(8) / 8, M.hot(8) / 300, 1e-9);   // PV/T 는 그대로
  near(M.hot(8, 1), 300); near(M.press(8, 1), 8);
});

test('한 일을 조금씩 더하면 식과 같고, 그 일이 모두 온도로 간다', () => {
  for (const r of [2, 8, 16]) near(M.bit(r, 4000), M.hot(r), .02);
  const n = M.PV / M.R / 300;                                  // 공기의 양(몰)
  for (const r of [2, 10]) near(M.work(r), n * 2.5 * M.R * (M.hot(r) - 300), 1e-9);
  let W = 0; const N = 20000; for (let i = 0; i < N; i++) { const V = 1 - (1 - 1 / 10) * (i + .5) / N; W += V ** -1.4 * .9 / N; } near(W, M.work(10), 1e-5);
  let I = 0; for (let i = 0; i < N; i++) { const V = 1 - .9 * (i + .5) / N; I += 1 / V * .9 / N; } near(I, M.work(10, 1), 1e-5);
  near(M.work(10), 3.78, .01); near(M.work(10, 1), 2.30, .01);
});

test('솜이 타는 약 400 ℃를 넘으려면 약 7.5분의 1, 15분의 1이면 613 ℃쯤', () => { near(M.need(M.BURN), 7.54, .02); assert.ok(M.hot(7) < M.BURN && M.hot(8) > M.BURN); near(M.hot(15) - 273, 613, 2); });

test('20 ℃, 7.5기압인 이산화 탄소가 1기압으로 확 부풀면 약 −90 ℃', () => near(M.drop(293, 1 / 7.5, 1.3) - 273, -89, 2));
