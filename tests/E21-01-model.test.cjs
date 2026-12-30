// E21-01 빛의 회절과 비누막 모형: node --test tests/E21-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E21/01/E21-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('틈을 좁힐수록, 파장이 길수록 넓게 퍼진다', () => {
  for (let a = 1; a < 8; a += .5) assert.ok(M.width(a, 600) > M.width(a + .5, 600));
  for (let l = 450; l < 700; l += 10) assert.ok(M.width(3, l + 10) > M.width(3, l));
  near(M.width(2, 600) / M.width(4, 600), 2, .1);
  near(M.ratio(3, 650), 4.6, .05); near(M.ratio(3, 450), 6.7, .05);
  assert.ok(M.width(1.5, 700) > 10 && M.width(2, 700) < 10);
});

test('가운데가 가장 밝고 밝은 띠의 끝은 어둡다', () => {
  for (const [a, l] of [[1.5, 700], [4, 600], [8, 450]]) { near(M.bright(0, a, l), 1); near(M.bright(M.width(a, l) / 2, a, l), 0, 1e-9); assert.ok(M.bright(1.4 * M.width(a, l) / 2, a, l) < .06); }
});

test('한 파장 어긋나는 쪽에서 넓은 틈의 물결은 지워지고 좁은 틈의 물결은 남는다', () => {
  const th = Math.asin(.6 / 4);
  near(M.gather(4, 600, th), 0, 1e-9); assert.ok(M.gather(1, 600, th) > .85);
});

test('점마다 나온 물결을 더해도 넓은 틈은 곧게, 좁은 틈은 둥글게 퍼진다', () => {
  const amp = (r, x, y) => Math.hypot(...M.wavelet(r, x, y));
  assert.ok(amp(13, 12, 10) < .15 * amp(13, 12, 0));
  assert.ok(amp(1, 12, 10) > .3 * amp(1, 12, 0));
});

test('구멍이 클수록 두 별을 갈라 본다', () => {
  assert.equal(M.split(4, 2), false); assert.equal(M.split(10, 2), true);
  for (let D = 3; D < 16; D++) assert.ok(M.blur(D + 1) < M.blur(D));
});

test('아주 얇은 막은 뒤집힘 때문에 모든 색을 지워 까맣다', () => {
  for (const l of [450, 530, 650]) { near(M.film(0, l), 0); near(M.late(0, l), .5); }
  assert.equal(M.name(M.color(0)), '까만색'); assert.equal(M.name(M.color(M.thick(36, .1))), '까만색');
});

test('초록빛(532 nm)은 두께 100 nm 와 300 nm 에서 가장 세고 200 nm 에서 지워진다', () => {
  near(M.film(100, 532), 1, 1e-6); near(M.film(300, 532), 1, 1e-6); near(M.film(200, 532), 0, 1e-6);
  near(M.late(100, 532), 1, 1e-9); near(M.path(300), 798, 1e-9);
  assert.equal(M.name(M.color(300)), '초록색'); near(M.thick(12, 3.6), 300, 1e-9);
});

test('막은 아래로 갈수록 두껍고 시간이 갈수록 얇아진다', () => {
  for (let T = 2; T < 40; T++) { assert.ok(M.thick(T + 1, 3) < M.thick(T, 3)); assert.ok(M.thick(T, 4) > M.thick(T, 3)); }
  assert.equal(M.thick(12, 0), 0); assert.ok(M.thick(3, 0) > 120);
});
