// G1-13 분자의 속력 분포 모형: node --test tests/G1-13-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/13/G1-13-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('300 K 질소의 세 속력은 422, 476, 517 m/s 이고 비는 1 : 1.13 : 1.22', () => {
  near(M.vp(300, .028), 422, .5); near(M.mean(300, .028), 476, .5); near(M.rms(300, .028), 517, .5);
  near(M.mean(300, .028) / M.vp(300, .028), 1.128, .001); near(M.rms(300, .028) / M.vp(300, .028), 1.2247, .001);
});

test('넓이는 언제나 1이고, 꼬리 식은 곡선을 조금씩 더한 넓이와 같다', () => {
  const sum = (a, b, n = 40000) => { let s = 0; for (let i = 0; i < n; i++) s += M.pdf(a + (b - a) * (i + .5) / n) * (b - a) / n; return s; };
  near(sum(0, 8), 1, 1e-6);
  for (const x of [.5, 1, 1.87, 3, 5]) near(sum(x, x + 8) / M.tail(x), 1, 1e-4);
  for (const x of [1, 3, 5, 12]) near(10 ** M.logTail(x) / M.tail(x), 1, 1e-9);
  assert.ok(M.pdf(1) > M.pdf(.98) && M.pdf(1) > M.pdf(1.02));   // 봉우리는 가장 많은 속력
});

test('온도가 4배면 가장 많은 속력이 2배, 봉우리 둘레 100 m/s 칸은 절반쯤', () => {
  near(M.vp(1200, .028), 844, .5); near(M.vp(1200, .028) / M.vp(300, .028), 2);
  near(M.crowd(300, .028) * 100, 19.5, .2); near(M.crowd(1200, .028) * 100, 9.8, .1);
});

test('같은 온도에서 헬륨은 질소보다 √7 = 2.65배 빠르고 평균 운동 에너지는 같다', () => {
  near(M.rms(300, .004) / M.rms(300, .028), Math.sqrt(7)); near(Math.sqrt(7), 2.65, .005);
  near(.004 * M.rms(300, .004) ** 2, .028 * M.rms(300, .028) ** 2, 1e-6);
});

test('500 m/s 두 공이 직각으로 부딪치면 하나는 멈추고 하나는 707 m/s 가 될 수 있다', () => {
  const [a, b] = M.hit([500, 0, 0], [0, 500, 0], [1, 0, 0]);
  near(Math.hypot(...a), 0); near(Math.hypot(...b), 707, .2);
  near(Math.hypot(...a) ** 2 + Math.hypot(...b) ** 2, 2 * 500 ** 2, 1e-6);
});

test('똑같은 빠르기로 출발한 공들이 부딪치며 맥스웰 분포가 된다', () => {
  const G = M.gasbox(150, 5), E = () => G.V.reduce((s, v) => s + v[0] ** 2 + v[1] ** 2 + v[2] ** 2, 0);
  near(E(), 150, 1e-9);
  const first = G.bars(); assert.equal(first.filter(h => h > 0).length, 1);   // 처음에는 한 칸
  for (let i = 0; i < 300; i++) G.step(.02);
  const H = new Array(14).fill(0); let m = 0, n = 0;
  for (let i = 0; i < 3000; i++) { G.step(.02); if (i % 10) continue; G.bars().forEach((h, k) => { H[k] += h; }); for (let k = 0; k < 150; k++) m += G.speed(k); n++; }
  near(E(), 150, 1e-6);                                                        // 에너지는 그대로
  H.forEach((h, k) => { const want = (M.tail(k * .25) - M.tail((k + 1) * .25)) / .25; near(h / n, want, .06); });
  near(m / n / 150, Math.sqrt(8 / 3 / Math.PI), .01);                          // 평균 ÷ 제곱평균제곱근 = 0.921
});

test('달의 한낮 390 K: 질소의 문턱은 4.95배, 1조 개 가운데 약 130개', () => {
  near(M.over(M.MOON, 390, .028), 4.95, .01); near(M.tail(M.over(M.MOON, 390, .028)) * 1e12, 130, 8);
  near(M.tail(M.over(M.MOON, 390, .002)) * 100, 32, 1); near(M.tail(M.over(M.MOON, 390, .018)) * 1e7, 7, .4);
  const k = M.tail(M.over(M.MOON, 430, .028)) / M.tail(M.over(M.MOON, 390, .028)); near(k, 9.3, .5);   // 온도 1.1배에 9배
});

test('문턱이 1, 2, 3, 4, 5배일 때의 비율', () => {
  near(M.tail(1), .572, .001); near(M.tail(2), .046, .0005); near(M.tail(3) * 1e4, 4.4, .05); near(M.tail(4) * 1e7, 5.2, .1); near(M.tail(5) * 1e11, 8, .1);
});

test('지구의 높은 하늘 1000 K 에서 수소의 문턱은 3.9배', () => { near(M.over(M.EARTH, 1000, .002), 3.89, .01); near(M.over(M.EARTH, 1000, .028), 14.5, .1); near(M.vp(1000, .002), 2883, 1); });
