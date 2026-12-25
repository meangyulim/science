// 공식 지도 「전체」 노선도의 배치(physics/formulas/whole.js)와 미리 적어 둔 파일(whole.json, whole-exam.json)
//  · 적어 둔 파일이 지금 데이터 · 지금 규칙으로 만든 것과 똑같다(언제나 같은 자리)
//  · 공식마다 제 분야의 띠 안에 있고, 글자와 동그라미가 겹치지 않는다
//  · 선은 부모에서 자식으로, 언제나 왼쪽에서 오른쪽으로 가고, 글자를 지나가지 않는다. 다른 공식의 선끼리 포개지지 않는다
const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../physics/data/formulas.json'), X = require('../physics/data/formulas-exam.json');
const FG = require('../physics/formulas/formulas-graph.js'), FN = require('../physics/formulas/nets.js'), FW = require('../physics/formulas/whole.js');
const {hit, disc} = require('./formulas-sound.test.cjs'), SIZES = require('../physics/formulas/sizes.json');

for (const [name, D, file] of [['끔', FG.compose(H, null), 'whole'], ['켬', FG.compose(H, X), 'whole-exam']]) {
  const J = require(`../physics/formulas/${file}.json`), L = FW.unpack(D, J), box = id => ({x: L.at[id].x - 11, y: L.at[id].y + L.at[id].r + 5, w: L.at[id].w, h: L.at[id].h});

  test(`전체(임용 ${name}): 적어 둔 배치가 지금 데이터로 만든 것과 같다. 다르면 node physics/formulas/build-glyphs.cjs whole`, () => {
    const {about, ...was} = J;
    assert.deepEqual(was, JSON.parse(JSON.stringify(FW.pack(D, FW.layout(D, SIZES, FW.COLS)))));
    for (const n of D.nodes) for (const q of [L.at[n.id].name, L.at[n.id].big.name]) assert.equal(q.join('').replace(/ /g, ''), n.name.replace(/ /g, ''), n.id);
  });

  test(`전체(임용 ${name}): 띠는 분야마다 하나씩 겹치지 않게, 색이 같은 분야끼리 붙어 있고, 공식은 제 띠 안에 있다`, () => {
    assert.deepEqual(L.bands.map(b => b.id).sort(), D.fields.map(f => f.id).sort());
    assert.equal(L.bands[0].id, 'motion', '맨 위는 물체의 운동');
    L.bands.forEach((b, i) => { if (i) assert.ok(b.y > L.bands[i - 1].y + L.bands[i - 1].h, b.id); });
    const hues = L.bands.map(b => FW.hueOf(b.id)).filter((h, i, a) => h !== a[i - 1]);
    assert.equal(new Set(hues).size, hues.length, '색이 같은 분야가 떨어져 있다');
    for (const n of D.nodes) { const b = L.bands.find(q => q.id === n.field), a = L.at[n.id], q = box(n.id); assert.ok(a.y - a.r > b.y && q.y + q.h < b.y + b.h && q.x > 0 && q.x + q.w < L.w, `${n.id}: 띠 ${n.field} 밖`); }
  });

  test(`전체(임용 ${name}): 글자끼리 · 동그라미끼리 겹치지 않는다`, () => {
    const S = D.nodes.map(n => [n.id, box(n.id), disc(L.at[n.id])]);
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) for (const p of [S[i][1], S[i][2]]) for (const q of [S[j][1], S[j][2]]) assert.ok(!hit(p, q), `${S[i][0]} 와 ${S[j][0]} 가 겹친다`);
  });

  test(`전체(임용 ${name}): 지름길을 뺀 모든 선이 부모에서 자식으로 왼쪽 → 오른쪽으로 가고, 글자를 지나가지 않는다`, () => {
    const by = new Map(D.nodes.map(n => [n.id, n]));
    assert.deepEqual(L.lines.map(l => l.a + '>' + l.b).sort(), FN.reduce(D.edges.map(e => [e.from, e.to])).map(e => e.join('>')).sort());
    const B = D.nodes.map(n => [n.id, box(n.id)]);
    for (const l of L.lines) {
      const P = FW.points(L, l), a = L.at[l.a], b = L.at[l.b], end = P[P.length - 1];
      assert.equal(l.far, by.get(l.a).field !== by.get(l.b).field);
      assert.ok(a.x < b.x && end[0] === b.x && end[1] === b.y, `${l.a} → ${l.b}`);
      for (let i = 1; i < P.length; i++) {
        const [p, q] = [P[i - 1], P[i]], x0 = Math.min(p[0], q[0]) - 3.5, x1 = Math.max(p[0], q[0]) + 3.5, y0 = Math.min(p[1], q[1]) - 3.5, y1 = Math.max(p[1], q[1]) + 3.5;
        assert.ok(q[0] >= p[0] && (p[0] === q[0] || p[1] === q[1]), `${l.a} → ${l.b}: 되돌아가거나 비스듬하다`);
        for (const [id, t] of B) assert.ok(!(x0 < t.x + t.w && x1 > t.x && y0 < t.y + t.h && y1 > t.y), `${l.a} → ${l.b} 선이 ${id} 의 글자를 지나간다`);
      }
    }
  });

  test(`전체(임용 ${name}): 서로 다른 공식에서 나온 세로 선은 포개지지 않는다`, () => {
    const V = new Map();
    for (const l of L.lines) { const P = FW.points(L, l); for (let i = 1; i < P.length; i++) if (P[i][0] === P[i - 1][0]) { const k = P[i][0]; if (!V.has(k)) V.set(k, []); V.get(k).push([l.a, Math.min(P[i][1], P[i - 1][1]), Math.max(P[i][1], P[i - 1][1])]); } }
    for (const [x, S] of V) for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (S[i][0] !== S[j][0]) assert.ok(S[i][2] < S[j][1] || S[j][2] < S[i][1], `${S[i][0]} 와 ${S[j][0]} 의 선이 x = ${x} 에서 포개진다`);
    assert.ok(FW.crossings(L).every(c => c.a), '건너는 곳');
  });
}
