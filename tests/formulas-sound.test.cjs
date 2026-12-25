// 노선 배치 테스트가 같이 쓰는 것: 겹침, 선과 글자, 방향(formulas-nets · formulas-field · formulas-whole.test.cjs)
const assert = require('node:assert/strict');
const WIDTHS = [320, 350, 780, 968, 1124, 1200, 1360];      // 화면 360 · 390 · 820 · 1024 · 1180 · 1280 · 1440 에서 글이 놓이는 폭
const hit = (a, b) => a.x < b.x + b.w - .5 && b.x < a.x + a.w - .5 && a.y < b.y + b.h - .5 && b.y < a.y + a.h - .5;
const disc = s => ({x: s.x - s.r, y: s.y - s.r, w: 2 * s.r, h: 2 * s.r});
/** 선을 촘촘히 따라가며 가장 가까운 글자표를 찾는다. 굵기 7 의 반(3.5)보다 가까우면 글자를 지나간 것 */
function touched(L) {
  const B = Object.entries(L.at).map(([id, s]) => [id, s.box]);
  for (const l of L.lines) for (let i = 1; i < l.pts.length; i++) {
    const [x0, y0] = l.pts[i - 1], [x1, y1] = l.pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
      for (const [id, b] of B) if (x > b.x - 3.5 && x < b.x + b.w + 3.5 && y > b.y - 3.5 && y < b.y + b.h + 3.5) return `${l.a} → ${l.b} 선이 ${id} 의 글자를 지나간다`;
    }
  }
  return '';
}
/** 노선 하나가 지켜야 할 것 */
function sound(L, down, why) {
  const S = Object.entries(L.at);
  for (let i = 0; i < S.length; i++) for (let j = 0; j < S.length; j++) {
    if (i < j) { assert.ok(!hit(S[i][1].box, S[j][1].box), `${why}: ${S[i][0]} 와 ${S[j][0]} 의 글자가 겹친다`); assert.ok(!hit(disc(S[i][1]), disc(S[j][1])), `${why}: ${S[i][0]} 와 ${S[j][0]} 의 동그라미가 겹친다`); }
    if (i !== j) assert.ok(!hit(disc(S[i][1]), S[j][1].box), `${why}: ${S[i][0]} 의 동그라미가 ${S[j][0]} 의 글자에 닿는다`);
  }
  for (const [id, s] of S) for (const b of [s.box, disc(s)]) assert.ok(b.x > -.5 && b.y > -.5 && b.x + b.w <= L.w + .5 && b.y + b.h <= L.h + 1, `${why}: ${id} 가 노선 밖으로 나간다`);
  for (const l of L.lines) {
    const a = L.at[l.a], b = L.at[l.b], [p, q] = [l.pts[0], l.pts[l.pts.length - 1]];
    assert.ok(down ? a.y < b.y : a.x < b.x, `${why}: ${l.a} → ${l.b} 가 ${down ? '위에서 아래로' : '왼쪽에서 오른쪽으로'} 가지 않는다`);
    assert.ok(Math.hypot(p[0] - a.x, p[1] - a.y) < 1 && Math.hypot(q[0] - b.x, q[1] - b.y) < 1, `${why}: ${l.a} → ${l.b} 선이 역에서 떨어져 있다`);
    for (let i = 1; i < l.pts.length; i++) assert.ok(down ? l.pts[i][1] >= l.pts[i - 1][1] - .01 : l.pts[i][0] >= l.pts[i - 1][0] - .01, `${why}: ${l.a} → ${l.b} 선이 되돌아간다`);
  }
  assert.equal(touched(L), '', why);
}
const unitsOf = b => (b.cols ? b.cols.flatMap(c => c.units) : b.rows.flat());
module.exports = {WIDTHS, hit, disc, touched, sound, unitsOf};
