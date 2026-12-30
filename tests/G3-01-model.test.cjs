// G3-01 거울이 만드는 상 모형: node --test tests/G3-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/01/G3-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('반지름 20 cm 오목 거울 앞 30 cm 물체의 상은 15 cm 앞, 절반 크기', () => {
  const f = M.focus(20);
  near(f, 10); near(M.image(f, 30), 15); near(M.size(f, 30), .5);
  near(M.image(f, 15), 30); near(M.size(f, 15), 2);
  near(M.image(f, 20), 20); near(M.size(f, 20), 1);
  near(M.image(f, 5), -10); near(M.size(f, 5), -2);
  assert.equal(M.image(f, 10), Infinity);
});

test('세 줄기는 모두 상의 꼭대기에서 만난다', () => {
  for (const [f, a] of [[10, 30], [10, 15], [15, 60], [10, 5], [-15, 30], [-20, 60]]) {
    const b = M.image(f, a), top = -M.size(f, a) * 3;
    for (const y of [...Object.values(M.hit(f, a, 3)), 0, 1.7]) near(M.at(f, a, 3, y, b), top, 1e-9);
    near(M.at(f, a, 3, M.hit(f, a, 3).flat, f), 0);                       // 나란한 빛은 초점을
    near(M.at(f, a, 3, M.hit(f, a, 3).foc, 50), M.hit(f, a, 3).foc);      // 초점을 지난 빛은 나란히
    near(M.at(f, a, 3, M.hit(f, a, 3).mid, a), 3);                        // 중심을 지난 빛은 온 길로
  }
});

test('축에 가까운 빛은 반지름의 절반에 모인다', () => {
  near(M.cross(20, .2), 10, .001);
  near(M.cross(1, Math.sin(Math.PI / 9)), 1 - 1 / (2 * Math.cos(Math.PI / 9)));   // 20° 로 닿은 빛
  assert.ok(M.cross(20, 7) < 10);
});

test('볼록 거울의 상은 언제나 거울과 초점 사이, 바로 선 작은 상', () => {
  const f = M.focus(30, -1);
  near(M.image(f, 30), -10); near(M.size(f, 30), -1 / 3); near(M.size(f, 15), -.5);
  for (let a = 1; a < 2000; a *= 1.5) { const b = M.image(f, a), k = M.size(f, a); assert.ok(b < 0 && b > f && k < 0 && k > -1); }
});

test('문제: 60 cm 앞 물체', () => {
  near(M.image(M.focus(30), 60), 20); near(M.size(M.focus(30), 60), 1 / 3);
  near(M.size(M.focus(40), 15), -4); near(M.size(M.focus(40), 25), 4);
  near(M.image(M.focus(40, -1), 60), -15); near(M.size(M.focus(40, -1), 60), -.25);
});

test('평면거울은 반지름이 끝없이 큰 거울이다', () => {
  near(M.image(M.focus(1e9, -1), 30), -30, 1e-5); near(M.own(1e9, 30), .5, 1e-6);
});

test('얼굴은 공의 중심을 지나면 뒤집힌다', () => {
  assert.ok(M.own(20, 10) > .5 && M.own(20, 39) > 1 && M.own(20, 41) < 0);
  near(M.own(20, 100), -1 / 3); near(M.own(2.5, 25), -.125); near(M.own(-2.5, 25), 1 / 12);
});

test('옆 거울: 15 m 뒤의 차가 40 m 뒤에 있는 것처럼 작게 보인다', () => {
  near(M.seems(M.focus(1.2, -1), 15, 1), 40, 1e-6);
  near(M.seems(M.focus(1e9, -1), 15, 1), 15, 1e-3);
});

test('볼록할수록 넓게 보인다', () => {
  near(M.span(0, 17, 100), 9.72, .01); near(M.span(M.focus(30, -1), 17, 100), 66.2, .02);
  near(M.span(M.focus(1.05, -1), .595, 3.5), M.span(M.focus(30, -1), 17, 100), 1e-9);          // 편의점 거울은 3.5배 크게 만든 것과 같다
  assert.ok(M.span(-10, 17, 60) > M.span(-15, 17, 60) && M.span(-15, 17, 60) > M.span(0, 17, 60));
});
