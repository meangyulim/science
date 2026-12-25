// 공식 지도 「분야별」: 분야 데이터와, 과목 하나를 분야로 묶은 노선 배치(nets.js byField)의 약속
//  · 모든 공식은 분야 하나에 들고, 분야는 묶음 하나에 든다
//  · 과목의 공식이 하나도 빠지지 않고, 분야는 데이터의 차례(교육과정에서 나오는 차례)대로 놓인다
//  · 다른 분야의 공식은 갈아타는 역으로 온다. 너무 긴 노선을 둘로 나누면 앞쪽의 공식도 갈아타는 역으로 온다
//  · 글자가 겹치지 않고, 선이 글자를 지나가지 않으며, 폭을 넘지 않는다
const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../physics/data/formulas.json'), X = require('../physics/data/formulas-exam.json');
const FG = require('../physics/formulas/formulas-graph.js'), FN = require('../physics/formulas/nets.js');
const {sound, hit, unitsOf, WIDTHS} = require('./formulas-sound.test.cjs');
const D = FG.compose(H, null), DX = FG.compose(H, X), R = FN.ruler(require('../physics/formulas/sizes.json'));         // 임용 키 끔 · 켬
const byId = new Map(D.nodes.map(n => [n.id, n]));

test('분야 데이터: 묶음·분야 id 가 겹치지 않고, 모든 공식이 있는 분야 하나에 든다', () => {
  const gIds = new Set(D.fieldGroups.map(g => g.id)), fIds = new Set(D.fields.map(f => f.id));
  assert.equal(gIds.size, D.fieldGroups.length, '묶음 id 중복');
  assert.equal(fIds.size, D.fields.length, '분야 id 중복');
  for (const g of D.fieldGroups) {
    assert.ok(g.name && g.name.trim(), `${g.id}: 이름`);
    assert.ok(D.fields.some(f => f.group === g.id), `${g.id}: 분야가 없는 묶음`);
  }
  for (const f of D.fields) {
    assert.match(f.id, /^[a-z]+$/, f.id);
    assert.ok(gIds.has(f.group), `${f.id}: 없는 묶음 ${f.group}`);
    assert.ok(f.name && f.name.trim() && f.about && f.about.trim(), `${f.id}: 이름·설명`);
    assert.ok(D.nodes.some(n => n.field === f.id), `${f.id}: 공식이 없는 분야`);
  }
  for (const n of D.nodes) assert.ok(fIds.has(n.field), `${n.id}: 분야(field) ${n.field} 없음`);
});

for (const [name, d] of [['끔', D], ['켬', DX]]) for (const s of d.subjects) test(`분야별(${s.name}, 임용 ${name}): 공식과 선이 빠지지 않고, 겹치지 않고, 선이 글자를 지나가지 않고, 폭을 넘지 않는다`, () => {
  const V = FG.pick(d, s.id), field = new Map(d.nodes.map(n => [n.id, n.field]));
  for (const W of WIDTHS) {
    const P = FN.page(FN.byField(V), d, W, R), got = P.bigs.flatMap(unitsOf), want = d.fields.map(f => f.id).filter(f => V.nodes.some(n => n.field === f));
    assert.deepEqual(got.map(u => u.code).sort(), want.slice().sort(), `폭 ${W}: 분야`);
    if (!P.bigs[0].cols || P.bigs[0].cols.length < 2) assert.deepEqual(got.map(u => u.code), want, `폭 ${W}: 분야의 차례`);
    for (const u of got) {
      assert.ok(u.u.about, `${u.code}: 설명`);
      const at = u.parts.flatMap(q => Object.entries(q.at)), own = at.filter(q => q[1].kind !== 'via').map(q => q[0]), via = at.filter(q => q[1].kind === 'via').map(q => FN.baseId(q[0]));
      assert.deepEqual(own.slice().sort(), V.nodes.filter(n => n.field === u.code).map(n => n.id).sort(), `${u.code}, 폭 ${W}: 공식`);
      const lines = new Set(u.parts.flatMap(q => q.lines.map(l => FN.baseId(l.a) + '>' + l.b))), here = new Set(own);
      assert.deepEqual([...lines].sort(), FN.reduce(d.edges.filter(e => here.has(e.to)).map(e => [e.from, e.to])).map(e => e.join('>')).sort(), `${u.code}, 폭 ${W}: 선`);
      for (const id of via) assert.ok(field.has(id) && [...lines].some(l => l.startsWith(id + '>')), `${u.code}: 갈아타는 역 ${id} 에서 나가는 선이 없다`);
      for (const [i, q] of u.parts.entries()) {
        sound(q, P.down, `${u.code} 폭 ${W}`);
        assert.ok(q.fit && q.x + q.w <= W + 1, `${u.code}: 폭 ${W} 를 넘는다`);
        for (const p of u.parts.slice(0, i)) assert.ok(!hit(p, q), `${u.code}: 노선끼리 겹친다`);
      }
    }
  }
});

for (const [name, d] of [['끔', D], ['켬', DX]]) test(`공식표(임용 ${name}): 모든 공식이 한 번씩, 과목은 단원 차례 · 전체는 분야 차례로, 수식이 칸을 넘지 않는다`, () => {
  const tint = Object.fromEntries(FG.HUES.map(h => [h, h])), uniq = L => [...new Set(L)];
  for (const [V, t] of [...d.subjects.map(s => [FG.pick(d, s.id), null]), [d, tint]]) for (const W of WIDTHS) {
    const T = FN.sheet(V, W, R, t), by = t ? 'field' : 'unit', G = T.parts.flatMap(p => p.cols.flat()), has = k => V.nodes.some(n => n[by] === k);
    const order = (t ? FG.HUES.flatMap(h => V.fields.filter(f => FG.hueOf(f.id) === h).map(f => f.id)) : V.units.map(u => u.code)).filter(has);
    assert.deepEqual(uniq(G.map(g => g.id)), order);
    assert.deepEqual(G.filter(g => !g.on).map(g => g.id), order, '묶음마다 첫 토막은 하나다(찾아가는 자리)');
    for (const id of order) assert.deepEqual(G.filter(g => g.id === id).flatMap(g => g.rows.map(r => r.n.id)), V.nodes.filter(n => n[by] === id).map(n => n.id));
    for (const p of T.parts) assert.ok(p.cols.length <= T.n && p.cols.every(c => c.length), `${p.id}: 폭 ${W} 에서 줄이 ${p.cols.length}`);
    for (const g of G) if (g.on) assert.ok(g.rows.length >= 3, `${g.id}: 이어지는 토막이 너무 짧다`);
    assert.ok(T.room >= 160 && T.n * (T.nameW + T.room + 40) + T.gap * (T.n - 1) <= W + 1, `폭 ${W}`);
    for (const g of G) for (const {n, f, long} of g.rows) { assert.ok(f.w <= T.room + (long ? T.nameW + 13 : 0) + .5, `${n.id}: 폭 ${W} 에서 수식이 넘친다`); assert.ok(f.em >= 12, `${n.id}: 폭 ${W} 에서 수식이 너무 작다(${f.em})`); }
  }
});

test('찾기: 분야 이름으로도 찾는다', () => {
  const hits = FG.search(D, '원운동과 진동', 20);
  assert.ok(hits.length > 0 && hits.every(id => byId.get(id).field === 'circular' || /원운동|진동/.test(byId.get(id).name)), hits.join(','));
  assert.ok(hits.includes('A1.cforce'));
});
