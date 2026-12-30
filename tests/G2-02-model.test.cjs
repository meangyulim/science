// G2-02 대칭으로 구하는 전기장 모형: node --test tests/G2-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/02/G2-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('1 nC 의 선속 113 을 뚫는 넓이로 나누면 전기장', () => {
  near(M.FLUX, 113.1, .01); near(M.FLUX, 1e-9 / 8.85e-12, .2);
  near(M.field(0, 10), 900, 1e-9); near(M.field(0, 20), 225, 1e-9);
  near(M.field(1, 10), 180, 1e-9); near(M.field(1, 20), 90, 1e-9);
  near(M.field(2, 10), 113.1, .01); near(M.field(2, 40), M.field(2, 10));
  near(M.area[0](10), .126, 5e-4); near(M.area[1](10), .628, 5e-4); near(M.area[2](10), 1);
});

test('2배 멀어지면 구슬 ¼, 전선 ½, 판은 그대로', () => { for (const r of [5, 10, 17]) { near(M.field(0, 2 * r) / M.field(0, r), .25); near(M.field(1, 2 * r) / M.field(1, r), .5); near(M.field(2, 2 * r) / M.field(2, r), 1); } });

test('전선을 아주 긴 점전하의 줄로 직접 더해도 2kλ/r', () => { let E = 0; const r = .2, d = .002; for (let x = -200; x < 200; x += d) E += 9 * d * r / (r * r + (x + d / 2) ** 2) ** 1.5; near(E, M.field(1, 20), .05); });

test('넓은 판을 고리로 나눠 직접 더해도 거리와 상관없다', () => { for (const z of [.1, .4]) { let E = 0; const d = .002; for (let s = 0; s < 400; s += d) E += 9 * 2 * 2 * Math.PI * (s + d / 2) * d * z / (z * z + (s + d / 2) ** 2) ** 1.5; near(E, M.field(2, 10), .2); } });

test('1 m 판도 100 m 밖에서는 구슬처럼 제곱에 반비례한다', () => {
  const at = z => { let E = 0; const n = 60; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5) / n - .5, y = (j + .5) / n - .5; E += 9 * 2 / n / n * z / (x * x + y * y + z * z) ** 1.5; } return E; };
  near(at(200) / at(100), .25, 1e-4); near(at(100) / (9 * 2 / 1e4), 1, 1e-3); near(at(.05), 113, 13);
});

test('문제: 1 m 에 2 nC 인 전선에서 20 cm 면 180, 1 nC 이면 16 cm 에서 판과 같은 113', () => { near(M.field(1, 20, 2), 180, 1e-9); near(9 * 2 / .04, 450, 1e-9); near(M.field(1, 16), 113, 1); near(M.area[1](16), 1, .01); near(M.pair().between, 226, .3); });

test('찬 공: 속에서는 거리에 비례, 표면에서 900, 밖에서는 제곱에 반비례', () => {
  near(M.ball(0, 0), 0); near(M.ball(0, 5), 450, 1e-9); near(M.ball(0, 10), 900, 1e-9); near(M.ball(0, 20), 225, 1e-9); near(M.within(0, 5), .125);
  near(M.ball(0, 4), 360, 1e-9); near(M.ball(0, 2.5), M.ball(0, 20), 1e-9); near(9 / .04 ** 2, 5625, 1e-9);
  for (const r of [2, 5, 9, 15, 30]) near(M.direct(0, r), M.ball(0, r), M.ball(0, r) * .02);
});

test('껍질: 속은 0, 밖은 찬 공과 똑같다', () => { for (const r of [1, 5, 9]) { near(M.ball(1, r), 0); near(M.direct(1, r, 240), 0, 5); } for (const r of [10, 14, 30]) near(M.ball(1, r), M.ball(0, r)); near(M.direct(1, 15), 400, 4); });

test('껍질 속에서 양쪽 조각은 넓이가 거리 제곱에 비례해 딱 지워진다', () => { const [a, b] = M.chord(5, 0); near(a, 5); near(b, 15); for (const t of [.3, 1, 2]) { const [p, q] = M.chord(5, t); near(p * q, 75, 1e-9); } });

test('전하 64개 가운데 반지름 절반 안에는 8개', () => { assert.equal(M.DOTS.length, 64); assert.equal(M.DOTS.filter(d => Math.hypot(...d) < 5).length, 8); });
