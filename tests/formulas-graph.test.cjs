// 공식 지도 그래프 계산(physics/formulas/formulas-graph.js): 배치가 겹치지 않는지, 찾기·순환 찾기가 맞는지
const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../physics/data/formulas.json'), X = require('../physics/data/formulas-exam.json');
const FG = require('../physics/formulas/formulas-graph.js');
const D = FG.compose(H, null), DX = FG.compose(H, X);         // 임용 키 끔 · 켬

// 카드 크기는 화면과 똑같이 그림 파일에서
const I = {...require('../physics/data/formulas.glyphs.json').items, ...require('../physics/data/formulas-exam.glyphs.json').items};
const size = id => ({w: I[id].w, h: I[id].h});
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a, b) => a.x >= b.x - 0.01 && a.y >= b.y - 0.01 && a.x + a.w <= b.x + b.w + 0.01 && a.y + a.h <= b.y + b.h + 0.01;

const noOverlap = (ps, why) => { for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) assert.ok(!overlap(ps[i][1], ps[j][1]), `${ps[i][0]} 와 ${ps[j][0]} 가 겹친다 ${why || ''}`); };

for (const [name, d] of [['끔', D], ['켬', DX]]) {
  test(`단원별(임용 ${name}): 카드끼리 겹치지 않고, 카드는 제 단원 상자 안, 단원은 제 영역 안에 있다`, () => {
    const L = FG.layout(d, size);
    for (const n of d.nodes) { assert.ok(L.nodes[n.id], `${n.id}: 자리 없음`); assert.ok(inside(L.nodes[n.id], L.units[n.unit]), `${n.id}: 단원 상자 밖`); }
    noOverlap(d.nodes.map(n => [n.id, L.nodes[n.id]]));
    const us = d.units.filter(u => L.units[u.code]);
    for (const u of us) assert.ok(inside(L.units[u.code], L.bigs[u.big]), `${u.code}: 영역 밖`);
    for (const u of d.units) assert.equal(!!L.units[u.code], d.nodes.some(n => n.unit === u.code), `${u.code}: 공식이 있을 때만 상자를 둔다`);
    noOverlap(us.map(u => [u.code, L.units[u.code]])); noOverlap(d.bigUnits.map(b => [b.id, L.bigs[b.id]]));
  });

  test(`단원별(임용 ${name}): 같은 단원 안에서는 부모 공식이 자식보다 위 줄에 있다`, () => {
    const L = FG.layout(d, size), byId = new Map(d.nodes.map(n => [n.id, n]));
    for (const e of d.edges) if (byId.get(e.from).unit === byId.get(e.to).unit) assert.ok(L.nodes[e.from].y < L.nodes[e.to].y, `${e.from} → ${e.to}`);
  });

  for (const w of [360, 464, 820, 1366]) test(`공식표(임용 ${name}, 폭 ${w}): 모든 공식이 폭 안에 겹치지 않게, 분야 차례·출발점 → 유도 → 응용 → 임용 차례로`, () => {
    const order = d.fields.map(f => f.id), S = FG.sheetLayout(d, size, w, order), t = new Map(d.nodes.map(n => [n.id, FG.tierOf(n)]));
    noOverlap(d.nodes.map(n => [n.id, S.nodes[n.id]]));
    for (const n of d.nodes) {
      const p = S.nodes[n.id], h = S.heads.find(q => q.id === n.field);
      assert.ok(p.x >= 15.9 && p.x + p.w <= w - 15.9, `${n.id}: 폭 밖`);
      assert.ok(p.w >= Math.min(size(n.id).w, w - 32) - .01, `${n.id}: 카드를 줄였다`);
      assert.ok(p.y > h.y && p.y + p.h <= h.y + h.h, `${n.id}: 다른 분야 칸`);
    }
    for (const f of order) { const ns = d.nodes.filter(n => n.field === f); for (const a of ns) for (const b of ns) if (t.get(a.id) < t.get(b.id)) assert.ok(S.nodes[a.id].y <= S.nodes[b.id].y, `${a.id} ${b.id}`); }
    assert.deepEqual(S.heads.map(h => h.id), order);
  });
}

test('뿌리 모아 보기: 조상 전부와 바로 이어지는 공식만, 선은 모두 아래로, 겹치지 않는다', () => {
  const ix = FG.index(DX);
  for (const n of DX.nodes) {
    const L = FG.chainLayout(DX, size, n.id), kids = ix.outE.get(n.id).map(e => e.to);
    assert.deepEqual(Object.keys(L.nodes).sort(), [...new Set([n.id, ...FG.ancestors(ix, n.id), ...kids])].sort(), n.id);
    for (const e of L.edges) assert.ok(L.nodes[e.from].y + L.nodes[e.from].h < L.nodes[e.to].y, `${n.id}: ${e.from} → ${e.to}`);
    noOverlap(Object.entries(L.nodes), n.id);
    for (const p of Object.values(L.nodes)) assert.ok(inside(p, L.bounds), `${n.id}: 밖`);
  }
});

test('순환 찾기: 일부러 고리를 만들면 찾아낸다', () => {
  const d = {nodes: [{id: 'X.a'}, {id: 'X.b'}, {id: 'X.c'}], edges: [{from: 'X.a', to: 'X.b'}, {from: 'X.b', to: 'X.c'}, {from: 'X.c', to: 'X.a'}],
    units: [], bigUnits: [], subjects: []};
  const cyc = FG.findCycle(d);
  assert.ok(cyc && cyc.length === 4 && cyc[0] === cyc[3]);
  d.edges.pop();
  assert.equal(FG.findCycle(d), null);
});

test('찾기: 이름이 딱 맞는 공식이 맨 앞, 찾기 낱말·수식 글자로도 찾는다', () => {
  assert.equal(FG.search(D, '운동량')[0], 'I1.momentum');
  assert.equal(FG.search(D, '열효율')[0], 'I2.eff');
  assert.ok(FG.search(D, 'F=ma').includes('I1.newton2'));
  assert.ok(FG.search(D, '에어백').includes('I1.avgF'));
  assert.deepEqual(FG.search(D, '   '), []);
});

test('찾기: 임용을 켜면 임용 공식도 찾고, 끄면 나오지 않는다', () => {
  assert.ok(FG.search(DX, '라그랑주', 20).some(id => id.startsWith('X')));
  assert.ok(FG.search(D, '라그랑주', 20).every(id => !id.startsWith('X')));
});

test('조상: 운동 에너지의 뿌리에 일·가속도 법칙·가속도가 있다', () => {
  const ix = FG.index(D);
  const anc = FG.ancestors(ix, 'I2.ek');
  for (const r of ['I2.work', 'I1.newton2', 'I1.accel']) assert.ok(anc.has(r), r);
  assert.ok(FG.descendants(ix, 'I1.newton2').has('I2.mcons'));
});

test('간선 곡선은 SVG 경로 글자다', () => {
  const a = {x: 0, y: 0, w: 100, h: 50}, b = {x: 200, y: 200, w: 100, h: 50};
  assert.match(FG.edgePath(a, b), /^M[\d.]+,[\d.]+ C/);
  assert.match(FG.edgePath(b, a), /^M[\d.]+,[\d.]+ C/);
});
