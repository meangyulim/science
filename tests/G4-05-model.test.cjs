// G4-05 흑체 복사와 양자 가설 모형: node --test tests/G4-05-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/05/G4-05-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const top = (f, a, b, n = 20000) => { let x = a, v = -1; for (let i = 0; i <= n; i++) { const q = a + (b - a) * i / n, y = f(q); if (y > v) { v = y; x = q; } } return x; };

test('곡선에서 찾은 봉우리 파장이 2.898 mm·K ÷ T 와 같다', () => {
  for (const T of [300, 1000, 3000, 5800, 12000]) near(top(L => M.spec(L, T), 1, M.peak(T) * 4) / M.peak(T), 1, 1e-3);
  near(M.peak(1000), 2898, 1); near(M.peak(3000), 966, 1); near(M.peak(6000), 483, 1); near(M.peak(5800), 500, 1);
  near(M.peak(300) / 1000, 9.66, .01);            // 사람: 약 9.7 μm
  near(M.peak(2.725) / 1e6, 1.063, .001);         // 우주 배경 복사: 약 1.06 mm
});

test('곡선 아래의 넓이는 온도의 네제곱에 비례한다', () => {
  for (const T of [1000, 3000, 6000]) near(M.sum(L => M.spec(L, T), 1, M.peak(T) * 60, 60000) / M.total(T), 1, 1e-3);
  near(M.total(6000) / M.total(3000), 16, 1e-9);
  near(M.total(4500) / M.total(3000), 5.0625, 1e-9);
  near(M.spec(M.peak(6000), 6000) / M.spec(M.peak(3000), 3000), 32, 1e-9);   // 키는 32배, 폭은 절반
});

test('뜨거운 물체는 모든 파장에서 더 세다. 650 nm 에서 12000 K 는 3000 K 의 약 300배', () => {
  for (let L = 100; L < 3000; L += 50) assert.ok(M.spec(L, 12000) > M.spec(L, 3000));
  near(M.spec(650, 12000) / M.spec(650, 3000), 300, 1);
});

test('눈에 보이는 색이 붉은색 → 주황색 → 노란 흰색 → 흰색 → 푸른 흰색으로 바뀐다', () => {
  const seen = [];
  for (let T = 300; T <= 12000; T += 100) { const n = M.name(T); if (seen.at(-1) !== n) seen.push(n); }
  assert.deepEqual(seen, ['안 보임', '붉은색', '주황색', '노란 흰색', '흰색', '푸른 흰색']);
  assert.deepEqual([1000, 1700, 3000, 5800, 12000].map(M.name), ['붉은색', '주황색', '노란 흰색', '흰색', '푸른 흰색']);
  /* 붉은 몫에 견준 푸른 몫은 온도가 오를수록 늘기만 한다 */
  let last = -1;
  for (let T = 1000; T <= 12000; T += 250) { const c = M.color(T), k = c[2] / c[0]; assert.ok(k >= last - 1e-9, `${T}`); last = k; }
  const c = M.color(6500); assert.ok(Math.min(...c) > 247, '6500 K 은 거의 흰색');
});

test('눈에 보이는 빛의 몫: 1000 K 은 100만분의 6, 3000 K 은 11%, 5800 K 은 44%', () => {
  near(M.visible(1000) * 1e6, 6, .2); near(M.visible(3000) * 100, 10.9, .1); near(M.visible(5800) * 100, 43.9, .2);
});

test('덩어리 hf 와 열이 주는 몫 kT', () => {
  near(M.chunk(1), .41357, 1e-4); near(M.heat(5800), .4998, 1e-4); near(M.heat(2900), .25, 1e-3);
  near(M.ratio(3, 2900), 4.96, .01);                                          // 맞춰 보기: 5배
  near(M.chunk(5.5) / M.heat(2.725) / 1e4, .97, .01);                         // 우주 배경 복사와 초록빛: 약 1만 배
  assert.equal(M.chunk(5), M.chunk(5));
});

test('계단의 평균을 하나하나 더하면 kT 의 x ÷ (eˣ − 1)배가 된다', () => {
  for (const x of [.1, .5, 1, 3, 5]) {
    let p = 0, e = 0;
    for (let n = 0; n < 600; n++) { p += M.at(x, n); e += n * x * M.at(x, n); }
    near(p, 1, 1e-9); near(e, M.share(x), 1e-9); near(M.have(x), 1 - M.at(x, 0), 1e-12);
  }
  near(M.share(.001), 1, 1e-3);                                               // 덩어리가 아주 작으면 고전 이론과 같다
  assert.ok(M.share(20) < 1e-7);
  near(M.have(.2) * 100, 81.9, .1); near(M.have(2) * 100, 13.5, .1); assert.ok(M.have(10) * 100 < .01);
});

test('진동수로 나눈 세기를 모두 더해도 같은 σT⁴ 이고, 고전 이론은 끝없이 커진다', () => {
  near(M.sum(f => M.real(f, 5800), 0, 80, 8000) / M.total(5800), 1, 1e-4);
  const a = M.sum(f => M.old(f, 5800), 0, 20), b = M.sum(f => M.old(f, 5800), 0, 40); near(b / a, 8, 1e-2);
  /* 진동수 곡선의 봉우리는 파장 곡선의 봉우리와 다른 자리에 있다 */
  const f = top(q => M.real(q, 5800), .1, 12); near(f, 3.41, .02);
  assert.ok(Math.abs(M.C / (f * 1e14) * 1e9 - M.peak(5800)) > 300);
});
