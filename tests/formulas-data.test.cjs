// 공식 지도 데이터 검사: 2022 개정 단원 · 간선·순환·출발점·유도 단계·개념 ID · 임용 공식 · 그림 파일
//  physics/data/formulas.json       2022 개정 물리 세 과목(물리학 · 역학과 에너지 · 전자기와 양자). scope 없음 = 성취기준 안, deep = 심화
//  physics/data/formulas-exam.json  임용 물리. 화면에서 「임용」 키를 켜면 FG.compose 로 합친다. scope out = 예전 고교 공식인데 2022 세 과목에는 없는 것
const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../physics/data/formulas.json');
const X = require('../physics/data/formulas-exam.json');
const C = require('../physics/data/physics_concepts.json');
const FG = require('../physics/formulas/formulas-graph.js');

const OFF = FG.compose(H, null), D = FG.compose(H, X);        // 키를 끈 화면 · 켠 화면
const ids = new Set(D.nodes.map(n => n.id));
const ROLES = new Set(['basis', 'derived', 'applied']);
const BASIS_TYPES = new Set(['정의', '법칙', '실험 법칙', '원리', '모형', '측정값']);

// 교육부 고시 제2022-33호 [별책 9] 과학과 교육과정: 과목 → 영역 → 성취기준 수
const CURRICULUM = {
  P: ['물리학', '12물리', [['힘과 에너지', 6], ['전기와 자기', 6], ['빛과 물질', 6]]],
  M: ['역학과 에너지', '12역학', [['시공간과 운동', 6], ['열과 에너지', 5], ['탄성파와 소리', 5]]],
  E: ['전자기와 양자', '12전자', [['전자기적 상호작용', 7], ['빛과 정보 통신', 5], ['양자와 미시세계', 5]]],
};
test('고교 단원이 2022 개정 교육과정의 과목 · 영역 · 성취기준과 맞는다', () => {
  assert.deepEqual(H.subjects.map(s => s.id), Object.keys(CURRICULUM));
  for (const [sid, [name, code, areas]] of Object.entries(CURRICULUM)) {
    assert.equal(H.subjects.find(s => s.id === sid).name, name);
    const bigs = H.bigUnits.filter(b => b.subject === sid);
    assert.deepEqual(bigs.map(b => b.name), areas.map(a => a[0]), `${name} 영역`);
    bigs.forEach((b, i) => {
      const got = H.units.filter(u => u.big === b.id).flatMap(u => u.std);
      const want = Array.from({length: areas[i][1]}, (_, k) => `${code}${String(i + 1).padStart(2, '0')}-${String(k + 1).padStart(2, '0')}`);
      assert.deepEqual(got.slice().sort(), want, `${name} ${b.name} 성취기준이 빠지거나 겹쳤다`);
    });
  }
  for (const u of H.units) if (!H.nodes.some(n => n.unit === u.code)) assert.ok(u.note, `${u.code}: 공식이 없으면 까닭(note)을 적는다`);
});

test('과목: 공식마다 과목이 하나이고, 과목을 하나씩 뽑으면(pick) 빠짐없이 나뉜다. 색은 과목마다 다르다', () => {
  const seen = new Map();
  for (const s of D.subjects) {
    const V = FG.pick(D, s.id), ok = new Set(V.nodes.map(n => n.id));
    assert.ok(V.nodes.length > 50, `${s.name}: 공식이 너무 적다`);
    for (const n of V.nodes) { assert.ok(!seen.has(n.id), `${n.id}: 두 과목에 든다`); seen.set(n.id, s.id); }
    for (const e of V.edges) assert.ok(ok.has(e.from) && ok.has(e.to));
    for (const e of V.inherit) assert.ok(!ok.has(e.from) && ok.has(e.to));
    assert.equal(V.edges.length + V.inherit.length, D.edges.filter(e => ok.has(e.to)).length, `${s.name}: 들어오는 선이 빠졌다`);
    for (const b of V.bigUnits) assert.equal(b.color, s.color, `${b.id}: 영역 색 = 과목 색`);
  }
  assert.equal(seen.size, D.nodes.length);
  assert.equal(new Set(D.subjects.map(s => s.color)).size, D.subjects.length, '과목 색이 겹친다');
  const names = new Set(D.subjects.map(s => s.name).concat(D.bigUnits.map(b => b.name)));
  for (const g of D.fieldGroups) assert.ok(!names.has(g.name), `분야 묶음 이름 「${g.name}」이 과목 · 영역 이름과 같아 헷갈린다`);
});

test('노드: id 가 겹치지 않고, 있는 단원에 들며, 꼭 있어야 할 칸이 있다', () => {
  assert.equal(ids.size, H.nodes.length + X.nodes.length, 'id 중복');
  const units = new Set(D.units.map(u => u.code));
  for (const n of D.nodes) {
    assert.match(n.id, /^[A-Z0-9]+\.[A-Za-z0-9]+$/, n.id);
    assert.ok(units.has(n.unit), `${n.id}: 없는 단원`);
    assert.ok(ROLES.has(n.role), `${n.id}: role`);
    assert.ok(n.name && n.name.trim(), `${n.id}: 이름`);
    assert.ok(n.tex && n.tex.trim(), `${n.id}: 수식`);
    assert.ok(Array.isArray(n.concepts || []), `${n.id}: concepts`);
    assert.ok(!('scope' in n) || ['deep', 'out'].includes(n.scope), `${n.id}: scope`);
  }
});

test('2022 세 과목 밖의 공식은 임용 데이터에만 있고 까닭(why)을 적었다(심화는 적지 않으면 화면이 기본 문장을 쓴다)', () => {
  for (const n of H.nodes) { assert.notEqual(n.scope, 'out', `${n.id}: 2022 밖 공식은 formulas-exam.json 에 둔다`); assert.ok(!n.why || n.scope, `${n.id}: scope 없이 why 만 있다`); }
  for (const n of X.nodes) if (n.scope) { assert.equal(n.scope, 'out', `${n.id}: scope`); assert.ok(n.why && n.why.length > 10, `${n.id}: why`); }
});

test('임용 키: 끄면 2022 개정 세 과목만, 켜면 임용까지. 끈 화면의 공식은 숨은 공식에 기대지 않는다', () => {
  assert.equal(OFF, H);
  assert.ok(X.nodes.length > 100);
  assert.equal(D.nodes.length, H.nodes.length + X.nodes.length);
  const vis = new Set(OFF.nodes.map(n => n.id));
  for (const n of OFF.nodes) for (const s of n.steps || []) for (const u of s.uses || []) assert.ok(vis.has(u), `${n.id}: 숨은 공식 ${u} 를 쓴다`);
  for (const e of OFF.edges) assert.ok(vis.has(e.from) && vis.has(e.to));
  for (const n of D.nodes) assert.equal(!!n.ext, !vis.has(n.id), `${n.id}: ext`);
});

test('임용 공식은 고교 공식에서 이어진다: 고교 → 임용 선이 있고, 임용 → 고교 선은 없다', () => {
  const lv = new Map(D.nodes.map(n => [n.id, !!n.ext]));
  assert.ok(D.edges.filter(e => !lv.get(e.from) && lv.get(e.to)).length > 100);
  for (const e of D.edges) assert.ok(!(lv.get(e.from) && !lv.get(e.to)), `${e.from} → ${e.to}`);
  for (const n of X.nodes) for (const t of n.exam || []) assert.match(t, /^20(2[0-4])[AB]$/, `${n.id}: 기출 ${t}`);
});

test('수식의 글자 자리(glyphs)가 데이터와 맞는다: 수식·이름을 고쳤으면 node physics/formulas/build-glyphs.cjs 를 다시 돌린다', () => {
  for (const [name, d] of [['formulas', H], ['formulas-exam', X]]) {
    const G = require(`../physics/data/${name}.glyphs.json`);
    assert.deepEqual(Object.keys(G.items).sort(), d.nodes.map(n => n.id).sort(), `${name}: 공식 목록`);
    for (const n of d.nodes) {
      const it = G.items[n.id];
      assert.equal(it.k, FG.texKey(n), `${n.id}: 수식이나 이름이 바뀌었다`);
      assert.ok(it.t.length > 0 && it.t.every(g => g.length === 5 && g.slice(0, 4).every(isFinite)), `${n.id}: 글자 자리`);
    }
  }
});

test('간선: 있는 노드끼리만 잇고, 종류가 kinds 에 있고, 겹치거나 제자리로 돌지 않는다', () => {
  const seen = new Set();
  for (const e of D.edges) {
    assert.ok(ids.has(e.from), `없는 노드에서 출발: ${e.from} → ${e.to}`);
    assert.ok(ids.has(e.to), `없는 노드를 가리킴: ${e.from} → ${e.to}`);
    assert.ok(e.kind in D.kinds, `${e.from} → ${e.to}: 종류 ${e.kind}`);
    assert.notEqual(e.from, e.to, `제자리 간선 ${e.from}`);
    const k = e.from + '>' + e.to;
    assert.ok(!seen.has(k), `겹친 간선 ${k}`);
    seen.add(k);
  }
});

test('유도 관계에 순환이 없다', () => {
  assert.equal(FG.findCycle(D), null);
});

test('출발점: 들어오는 간선이 없고, 무엇을 정했는지·무엇으로 확인하는지를 적었다', () => {
  const ix = FG.index(D);
  for (const n of D.nodes.filter(n => n.role === 'basis')) {
    assert.equal(ix.inE.get(n.id).length, 0, `${n.id}: 출발점인데 유도 간선이 들어온다`);
    assert.ok(n.basis && BASIS_TYPES.has(n.basis.type), `${n.id}: basis.type`);
    assert.ok(n.basis.what && n.basis.what.length > 10, `${n.id}: basis.what`);
    assert.ok(n.basis.check && n.basis.check.length > 10, `${n.id}: basis.check`);
    assert.ok(!n.steps, `${n.id}: 출발점에는 유도 단계를 두지 않는다`);
  }
});

test('유도·응용: 단계가 비어 있지 않고, 단계에 쓴 앞 공식(uses)과 들어오는 간선이 정확히 같다', () => {
  const ix = FG.index(D);
  for (const n of D.nodes.filter(n => n.role !== 'basis')) {
    assert.ok(Array.isArray(n.steps) && n.steps.length > 0, `${n.id}: 유도 단계가 비어 있다`);
    for (const [i, s] of n.steps.entries()) {
      assert.ok(s.say && s.say.trim().length > 3, `${n.id} 단계 ${i + 1}: 설명`);
      for (const u of s.uses || []) assert.ok(ids.has(u), `${n.id} 단계 ${i + 1}: 없는 공식 ${u}`);
    }
    const used = new Set(n.steps.flatMap(s => s.uses || []));
    const inc = new Set(ix.inE.get(n.id).map(e => e.from));
    assert.ok(inc.size > 0, `${n.id}: 유도인데 들어오는 간선이 없다`);
    assert.deepEqual([...used].sort(), [...inc].sort(), `${n.id}: uses ≠ 들어오는 간선`);
  }
});

test('모든 유도는 거슬러 올라가면 출발점(정의·법칙)에 닿는다', () => {
  const ix = FG.index(D);
  for (const n of D.nodes.filter(n => n.role !== 'basis')) {
    const roots = [...FG.ancestors(ix, n.id)].filter(a => ix.byId.get(a).role === 'basis');
    assert.ok(roots.length > 0, `${n.id}: 출발점에 닿지 않는다`);
  }
  const d = FG.depths(D);
  for (const n of D.nodes) assert.equal(d.get(n.id) === 0, n.role === 'basis', `${n.id}: 깊이 0 ↔ 출발점`);
});

test('한 과목 안에서 유도 공식은 응용 공식에 기대지 않는다(응용에서 다시 나오는 공식이면 그 응용도 「유도」다)', () => {
  const ix = FG.index(D);
  for (const e of D.edges) if (ix.sidOf(e.from) === ix.sidOf(e.to)) assert.ok(!(ix.byId.get(e.from).role === 'applied' && ix.byId.get(e.to).role === 'derived'), `${e.from}(응용) → ${e.to}(유도)`);
});

test('관련 개념 ID 가 physics_concepts.json 에 있다', () => {
  const cids = new Set(C.concepts.map(c => c.id));
  for (const n of D.nodes) for (const c of n.concepts || []) assert.ok(cids.has(c), `${n.id}: 없는 개념 ${c}`);
});

test('「참고」(미적분)와 다른 꼴도 제대로 적었다', () => {
  for (const n of D.nodes) {
    for (const s of n.calc || []) assert.ok(s.tex && s.say, `${n.id}: calc`);
    for (const f of n.forms || []) assert.ok(typeof f === 'string' && f.trim(), `${n.id}: forms`);
  }
});
