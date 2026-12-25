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

  for (const w of [360, 464, 820, 1366]) test(`공식표(임용 ${name}, 폭 ${w}): 모든 공식이 폭 안에 겹치지 않게, 분야 차례·출발점 → 유도 → 응용 → 고급 물리학 → 임용 차례로`, () => {
    const order = d.fields.map(f => f.id), S = FG.sheetLayout(d, size, w, order), tier = FG.tierOf(d), t = new Map(d.nodes.map(n => [n.id, tier(n)]));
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

// 과목 하나 · 단원별(쪽지). 폭 464 = 휴대폰
const nameOf = new Map(DX.nodes.map(n => [n.id, n.name])), names = id => nameOf.get(id);
for (const s of DX.subjects) for (const W of [464, 820, 1180, 1366, 1800]) test(`과목별 쪽지(${s.name}, 폭 ${W}): 성취기준 상자가 차례대로 놓이고, 카드 · 이름표가 상자 안에서 겹치지 않으며, 선은 아래로만 내려간다`, () => {
  const V = FG.pick(DX, s.id), L = FG.pageLayout(V, size, W, W === 464 ? {names, ...FG.GP_PHONE} : {names}), unit = new Map(V.nodes.map(n => [n.id, n.unit]));
  assert.deepEqual(Object.keys(L.nodes).sort(), V.nodes.map(n => n.id).sort(), '빠진 공식');
  for (const b of V.bigUnits) { const q = L.bigs[b.id]; assert.ok(q.x >= 0 && q.x + q.w <= W + .01 && q.y + q.h <= L.bounds.h, `${b.name}: 쪽지 밖`); }
  let prev = null;
  for (const u of V.units) {                            // 공식이 없는 성취기준도 상자는 있다. 읽는 차례 = 교육과정 차례
    const q = L.units[u.code]; assert.ok(q, `${u.code}: 상자 없음`); assert.ok(inside(q, L.bigs[u.big]), `${u.code}: 영역 밖`);
    if (prev) assert.ok(q.y > prev.y || (q.y === prev.y && q.x > prev.x), `${u.code}: 차례`);
    prev = q;
    const cards = V.nodes.filter(n => n.unit === u.code).map(n => [n.id, L.nodes[n.id]]), refs = L.refs.filter(r => r.unit === u.code).map(r => ['이름표 ' + r.id, r]);
    for (const [id, p] of cards.concat(refs)) assert.ok(inside(p, q), `${id}: 상자 ${u.code} 밖`);
    noOverlap(cards.concat(refs), u.code);
    // 이름표 = 상자 밖에서 온 부모 공식 전부
    const want = new Set(DX.edges.filter(e => unit.get(e.to) === u.code && unit.get(e.from) !== u.code).map(e => e.from));
    assert.deepEqual(refs.map(r => r[1].id).sort(), [...want].sort(), `${u.code}: 이름표`);
  }
  noOverlap(V.units.map(u => [u.code, L.units[u.code]])); noOverlap(V.bigUnits.map(b => [b.id, L.bigs[b.id]]));
  assert.equal(L.links.length, DX.edges.filter(e => unit.has(e.to)).length, '선이 빠졌다');
  for (const l of L.links) assert.ok(l.a.y + l.a.h < l.b.y, `${l.from} → ${l.to}: 아래로 내려가지 않는다`);
});

test('과목별 쪽지: 길쭉하고 좁은 상자가 없다(데스크톱 폭)', () => {
  for (const s of DX.subjects) { const L = FG.pageLayout(FG.pick(DX, s.id), size, 1366, {names}); for (const [c, q] of Object.entries(L.units)) assert.ok(q.h / q.w < 2.6, `${c}: ${Math.round(q.w)}×${Math.round(q.h)}`); }
});

test('공식표(과목 하나): 성취기준 차례로 묶는다', () => {
  for (const s of DX.subjects) for (const w of [464, 1366]) {
    const V = FG.pick(DX, s.id), S = FG.sheetLayout(V, size, w, V.units.map(u => u.code), {by: 'unit'});
    assert.deepEqual(S.heads.map(h => h.id), V.units.map(u => u.code).filter(c => V.nodes.some(n => n.unit === c)));
    noOverlap(V.nodes.map(n => [n.id, S.nodes[n.id]]));
    for (const n of V.nodes) { const h = S.heads.find(q => q.id === n.unit), p = S.nodes[n.id]; assert.ok(p.y > h.y && p.y + p.h <= h.y + h.h && p.x >= 0 && p.x + p.w <= w, n.id); }
  }
});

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
