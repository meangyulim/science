// G1-16 엔트로피와 자발적 과정 모형: node --test tests/G1-16-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/16/G1-16-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('80 ℃와 20 ℃ 물 1 kg 씩: 50 ℃, 126 kJ, 373 을 잃고 409 를 얻어 36 J/K 늘어난다', () => {
  near(M.meet(80, 20), 50); near(M.heat(80, 20), 126000, 1e-6); near(M.lose(80, 20), 373, .1); near(M.gain(80, 20), 409.4, .1); near(M.total(80, 20), 36.4, .05);
});

test('세 조각으로 나누어 더해도 거의 같고, 잘게 나눌수록 로그 식에 다가간다', () => {
  const S = M.slices(80, 20, 3); near(S[0].q, 42000);
  S.forEach((s, i) => { near(s.lose, [120.7, 124.3, 128.0][i], .05); near(s.gain, [140.9, 136.4, 132.1][i], .05); });
  S.forEach((s, i) => near(s.gain - s.lose, [20.2, 12.1, 4.0][i], .06));
  near(S.reduce((a, s) => a + s.lose, 0), M.lose(80, 20), .1); near(S.reduce((a, s) => a + s.gain, 0), M.gain(80, 20), .15);
  near(M.slices(80, 20, 200).reduce((a, s) => a + s.gain - s.lose, 0), M.total(80, 20), 1e-3);
});

test('처음 온도가 같으면 0, 다르면 언제나 늘어난다', () => {
  near(M.total(40, 40), 0); for (const a of [10, 30, 50, 90]) for (const z of [0, 20, 60]) if (a !== z) assert.ok(M.total(a, z) > 0);
  for (const m of [.5, 3]) assert.ok(M.total(80, 20, m, 1) > 0);
});

test('60 ℃와 20 ℃: 260 을 잃고 277 을 얻어 17 J/K', () => { near(M.lose(60, 20), 260.1, .1); near(M.gain(60, 20), 277.3, .1); near(M.total(60, 20), 17.2, .1); });
test('20 ℃ 물 1 kg 을 50 ℃로: 126 kJ 을 가운데 온도 308 K 으로 나누면 409 J/K', () => { near(126000 / 308, 409, .2); near(M.change(20, 50), 409, .5); });
test('80 ℃ 물 2 kg 과 20 ℃ 물 1 kg 은 60 ℃가 된다', () => near(M.meet(80, 20, 2, 1), 60));
test('섞지 않고 카르노 기관을 두었다면 11.7 kJ 의 일을 얻는다', () => { near(M.best(80, 20), 11730, 40); near(M.best(80, 20) / 9.8, 1197, 8); });

test('1몰이 2배로 퍼지면 5.76 J/K, 되돌리는 데 1729 J 이 든다', () => {
  near(M.spread(1, 2), 5.76, .005); near(M.back(1, 2), 1728, 1); near(M.back(1, 2) / M.T0, M.spread(1, 2), 1e-12);
  near(M.spread(1, 4), 2 * M.spread(1, 2), 1e-12); near(M.spread(1, 4), 11.52, .005); near(M.spread(2, 2), 11.52, .005);
  let W = 0; const n = 20000; for (let i = 0; i < n; i++) { const V = 1 + (i + .5) / n; W += M.R * 300 / V / n; } near(W, M.back(1, 2), 1e-3);   // 압력 × 부피를 조금씩 더한 값
});
test('분자마다 자리가 2배: k ln 2 를 1몰만큼 모으면 같은 5.76 J/K', () => near(M.count(2), M.spread(1, 2), .01));

test('헬륨 1몰이 피스톤을 밀며 2배로 부풀면 189 K, 한 일 1384 J. 진공이면 둘 다 없다', () => { near(M.cool(2), 189, .1); near(M.shove(1, 2), 1384, 1); near(M.cool(1), 300); });
test('세 조각끼리 견주면 +20, +12, +4 이고 더하면 36', () => { const S = M.slices(80, 20, 3); [20.2, 12.1, 4.0].forEach((v, i) => near(S[i].gain - S[i].lose, v, .1)); });
test('8배로 퍼지면 2배로 세 번 퍼진 것과 같은 17.3 J/K', () => { near(M.spread(1, 8), 17.28, .01); near(M.spread(1, 8), 3 * M.spread(1, 2)); });
