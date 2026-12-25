// 개념 실험 목록의 2022 개정 자리(physics/data/concepts_2022.json) 확인: node --test tests/concepts-2022.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'physics', 'data', f), 'utf8'));
const T = read('concepts_2022.json'), C = read('physics_concepts.json').concepts, A = read('concepts_advanced.json'), F = read('formulas.json'), built = read('built.json').built;
const ids = new Set([...C, ...A.concepts].map(c => c.id));
const areas = T.subjects.flatMap(s => s.areas.map(a => ({...a, s})));
const units = areas.flatMap(a => a.units.map(u => ({...u, a, s: a.s})));
const home = new Map(units.flatMap(u => u.concepts.map(c => [c, u])));
const twice = list => list.filter((c, i) => list.indexOf(c) !== i);

test('개념은 빠짐없이 딱 한 성취기준이 제자리다', () => {
  const all = units.flatMap(u => u.concepts);
  assert.equal(ids.size, C.length + A.concepts.length, '두 파일에 같은 개념 번호가 있다');
  assert.deepEqual(twice(all), [], '두 번 넣은 개념');
  assert.deepEqual([...ids].filter(c => !home.has(c)), [], '자리가 없는 개념');
  assert.deepEqual(all.filter(c => !ids.has(c)), [], '없는 개념 번호');
});

test('실험이 있는 개념은 모두 목록에서 찾을 수 있다', () => {
  assert.deepEqual(built.filter(c => !home.has(c)), []);
  for (const c of built) {
    const [u, n] = c.split('-');
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'physics', u, n, 'index.html')), c);
  }
});

test('성취기준은 고시 차례 그대로 하나씩 있다', () => {
  const want = {P: ['12물리', [6, 6, 6]], M: ['12역학', [6, 5, 5]], E: ['12전자', [7, 5, 5]], G: ['12고물', [6, 6, 4, 6]]};
  assert.deepEqual(T.subjects.map(s => s.id), ['P', 'M', 'E', 'G']);
  for (const s of T.subjects) {
    const [pre, ns] = want[s.id];
    assert.equal(s.areas.length, ns.length, s.name);
    s.areas.forEach((a, i) => {
      assert.equal(a.id, s.id + (i + 1));
      assert.deepEqual(a.units.map(u => u.std), Array.from({length: ns[i]}, (_, k) => `${pre}0${i + 1}-0${k + 1}`), a.name);
      a.units.forEach((u, k) => assert.equal(u.code, `${a.id}${k + 1}`));
    });
  }
});

test('물리학 · 역학과 에너지 · 전자기와 양자는 과목·영역·성취기준 이름과 색이 공식 지도와 같다', () => {
  for (const f of F.subjects) {
    const s = T.subjects.find(x => x.id === f.id);
    assert.deepEqual([s.name, s.kind, s.color], [f.name, f.kind, f.color]);
  }
  for (const b of F.bigUnits) assert.equal(areas.find(a => a.id === b.id).name, b.name);
  for (const u of units.filter(u => u.s.id !== 'G')) {
    const f = F.units.find(x => x.std.includes(u.std));
    assert.ok(f, `${u.std}: 공식 지도에 없음`);
    if (f.std.length === 1) assert.deepEqual([u.code, u.name], [f.code, f.name]);   // 공식 지도가 두 기준을 묶은 곳(P15·P25)은 여기서 나눈다
  }
});

test('함께 볼 개념은 다른 과목의 것이거나, 같은 과목이면 빈 성취기준을 채울 때만 쓴다', () => {
  for (const u of units) {
    const also = u.also || [];
    assert.deepEqual(twice(also), [], u.std);
    for (const c of also) {
      const h = home.get(c);
      assert.ok(h, `${u.std}: 없는 개념 ${c}`);
      assert.notEqual(h.code, u.code, `${u.std}: ${c} 는 이미 여기에 있다`);
      if (h.s.id === u.s.id) assert.equal(u.concepts.length, 0, `${u.std}: ${c} 는 같은 과목 ${h.std} 에 있다`);
    }
  }
});

test('고급 물리학은 성취기준마다 새 개념이 있고, 다시 쓰는 개념은 앞 과목의 것이다', () => {
  for (const u of units) {
    if (u.s.id !== 'G') { assert.ok(!u.reuse, `${u.std}: 다시 쓰기는 고급 물리학에서만`); continue; }
    assert.ok(u.concepts.length > 0, `${u.std}: 새 개념이 없다`);
    for (const c of u.reuse || []) assert.ok(home.has(c) && home.get(c).s.id !== 'G', `${u.std}: ${c}`);
  }
  assert.deepEqual(twice(units.flatMap(u => u.reuse || [])), [], '고급 물리학에서 두 번 다시 쓴 개념');
});

test('고급 물리학 새 개념은 번호가 차례대로이고 영역 · 질문이 있다', () => {
  const seen = {};
  for (const c of A.concepts) {
    const a = areas.find(x => x.id === c.unit_code);
    assert.ok(a && a.s.id === 'G', c.id);
    seen[c.unit_code] = (seen[c.unit_code] || 0) + 1;
    assert.equal(c.no, seen[c.unit_code], c.id);
    assert.equal(c.id, `${c.unit_code}-${String(c.no).padStart(2, '0')}`);
    assert.deepEqual([c.subject, c.unit, c.big_unit.replace(/^[^.]*\.\s*/, '')], [a.s.name, a.name, a.name], c.id);
    assert.equal(home.get(c.id).a.id, c.unit_code, `${c.id}: 번호의 영역과 자리의 영역이 다르다`);
    assert.match(c.question, /\?$/, c.id);
    assert.ok(c.concept.length > 1 && !/undefined/.test(c.concept + c.question), c.id);
  }
  assert.deepEqual(twice(A.concepts.map(c => c.concept)), []);
});

test('「공식」 링크는 공식 지도에 있는 공식으로, 고급 물리학의 새 개념에만 단다', () => {
  const known = new Set([...F.nodes, ...read('formulas-exam.json').nodes].map(n => n.id));
  for (const [c, f] of Object.entries(A.formula)) {
    assert.ok(home.has(c) && home.get(c).s.id === 'G', c);
    assert.ok(known.has(f), `${c}: 공식 ${f} 이 없다`);
  }
});

test('과목이 분명한 개념은 제자리에 있다', () => {
  const at = {
    'A1-02': 'P11', 'I1-13': 'P13', 'I2-04': 'P14', 'B2-02': 'P22', 'II2-07': 'P24', 'II2-06': 'P25', 'III1-04': 'P32', 'III2-09': 'P33', 'II1-06': 'P34', 'II1-12': 'P35', 'I3-05': 'P36',
    'A1-08': 'M12', 'A1-11': 'M13', 'A1-12': 'M14', 'A1-16': 'M16', 'I2-09': 'M23', 'I2-12': 'M24', 'A1-14': 'M31', 'C1-03': 'M33',
    'B1-04': 'E11', 'B1-08': 'E12', 'B2-13': 'E15', 'B2-06': 'E17', 'C1-06': 'E21', 'C1-10': 'E22', 'III2-03': 'E24', 'C2-06': 'E34', 'I3-14': 'E35',
    'I3-04': 'G42', 'I3-09': 'G42', 'B1-12': 'G22', 'C1-09': 'G31', 'G1-09': 'G13', 'G2-01': 'G21', 'G3-04': 'G32', 'G3-07': 'G34', 'G4-06': 'G43', 'G4-10': 'G45', 'G4-12': 'G46',   // 앞의 넷은 세 과목 해설에서 다루지 않거나 없는 내용
  };
  for (const [c, u] of Object.entries(at)) assert.equal(home.get(c).code, u, c);
});
