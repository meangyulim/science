// 성취기준마다 있는 실험과 만들 실험(physics/data/concepts_2022.json) 확인: node --test tests/concepts-2022.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'physics', 'data', f), 'utf8'));
const T = read('concepts_2022.json'), A = read('concepts_advanced.json'), F = read('formulas.json'), labs = read('labs.json').labs.map(x => x.id).filter(c => c[0] !== 'X');   // 임용 물리(X)는 concepts-exam.test.cjs 가 본다
const areas = T.subjects.flatMap(s => s.areas.map(a => ({...a, s})));
const units = areas.flatMap(a => a.units.map(u => ({plan: [], also: [], ...u, a, s: a.s})));
const high = units.filter(u => u.s.id !== 'G'), adv = units.filter(u => u.s.id === 'G');
const high0 = new Set(high.flatMap(u => u.labs));
const own = adv.map(u => [u, u.labs.filter(c => !high0.has(c))]);   // 고급 물리학에서 새로 만든 실험. 나머지는 앞 과목의 것을 이어서 쓴다
const home = new Map([...high.flatMap(u => u.labs.map(c => [c, u])), ...own.flatMap(([u, L]) => L.map(c => [c, u]))]);
const plans = units.flatMap(u => u.plan.map(x => ({...x, u})));
const twice = list => list.filter((c, i) => list.indexOf(c) !== i);

test('실험은 빠짐없이 딱 한 성취기준이 제자리다', () => {
  const all = [...high.flatMap(u => u.labs), ...own.flatMap(([, L]) => L)];
  assert.deepEqual(twice(all), [], '두 번 넣은 실험');
  assert.deepEqual(labs.filter(c => !home.has(c)), [], '자리가 없는 실험');
  assert.deepEqual(all.filter(c => !labs.includes(c)), [], '없는 실험 번호');
  for (const c of labs) assert.ok(fs.existsSync(path.join(__dirname, '..', 'physics', ...c.split('-'), 'index.html')), c);
});

test('실험이 없는 성취기준에는 만들 실험이 적혀 있다', () => {
  assert.deepEqual(units.filter(u => !u.labs.length && !u.plan.length).map(u => u.std), []);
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

test('과목 · 영역 · 성취기준 이름이 공식 지도와 같다', () => {
  for (const f of F.subjects) {
    const s = T.subjects.find(x => x.id === f.id);
    assert.ok(s, f.id);
    assert.deepEqual([s.name, s.kind], [f.name, f.kind]);
  }
  for (const b of F.bigUnits) assert.equal(areas.find(a => a.id === b.id).name, b.name);
  for (const u of units) {
    const f = F.units.find(x => x.std.includes(u.std));
    assert.ok(f, `${u.std}: 공식 지도에 없음`);
    if (f.std.length === 1) assert.deepEqual([u.code, u.name], [f.code, f.name]);   // 공식 지도가 두 기준을 묶은 곳(P15·P25)은 여기서 나눈다
  }
});

test('성취기준마다 고시의 문장이 있다', () => {
  for (const u of units) assert.match(u.text, /^[^\[\]\n]{19,}있다\.$/, u.std);
  assert.deepEqual(twice(units.map(u => u.text)), []);
});

test('만들 실험은 번호가 성취기준을 따르고 이름 · 질문 · 있는 공식이 적혀 있다', () => {
  const known = new Set([...F.nodes, ...read('formulas-exam.json').nodes].map(n => n.id)), more = new Set(A.concepts.map(c => c.id));
  assert.deepEqual(twice(plans.map(x => x.id)), []);
  assert.deepEqual(plans.filter(x => labs.includes(x.id)).map(x => x.id), [], '이미 만든 실험은 plan 에서 뺀다');
  for (const x of plans) {
    if (x.u.s.id === 'G') { assert.ok(more.has(x.id) || (x.name && /\?$/.test(x.ask)), x.id); continue; }
    assert.match(x.id, new RegExp(`^${x.u.code}-\\d\\d$`));
    for (const k of ['name', 'from', 'to', 'ask']) assert.ok(x[k] && x[k] === x[k].trim(), `${x.id}: ${k}`);
    assert.match(x.ask, /\?$/, x.id);
    for (const f of x.formulas) assert.ok(known.has(f), `${x.id}: 공식 ${f} 이 없다`);
  }
  assert.deepEqual(twice(plans.filter(x => x.name).map(x => x.name)), []);
});

test('함께 볼 실험은 있는 실험이고 다른 성취기준의 것이다', () => {
  for (const u of units) {
    assert.deepEqual(twice(u.also), [], u.std);
    for (const c of u.also) assert.ok(home.has(c) && !u.labs.includes(c), `${u.std}: ${c}`);
  }
});

test('고급 물리학은 앞 과목의 실험을 이어서 쓰고, 새 개념은 빠짐없이 한 번씩 만든 실험이나 만들 실험에 있다', () => {
  assert.deepEqual(twice(adv.flatMap(u => u.labs)), []);
  for (const [u, L] of own) assert.ok(u.plan.length + L.length > 0, `${u.std}: 새 개념이 없다`);
  const at = new Map([...plans.map(x => [x.id, x.u]), ...own.flatMap(([u, L]) => L.map(c => [c, u]))]);
  for (const c of A.concepts) assert.equal(at.get(c.id) && at.get(c.id).a.id, c.unit_code, c.id);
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
    assert.match(c.question, /\?$/, c.id);
    assert.ok(c.concept.length > 1 && !/undefined/.test(c.concept + c.question), c.id);
  }
  assert.deepEqual(twice(A.concepts.map(c => c.concept)), []);
});

test('「공식」 링크는 공식 지도에 있는 공식으로, 고급 물리학의 새 개념에만 단다', () => {
  const known = new Set([...F.nodes, ...read('formulas-exam.json').nodes].map(n => n.id));
  const G = new Set(adv.flatMap(u => u.plan.map(x => x.id)));
  for (const [c, f] of Object.entries(A.formula)) {
    assert.ok(G.has(c) || labs.includes(c), c);
    assert.ok(known.has(f), `${c}: 공식 ${f} 이 없다`);
  }
});

test('과목이 분명한 실험은 제자리에 있다', () => {
  const at = {
    'A1-02': 'P11', 'II2-06': 'P25', 'III1-04': 'P32', 'III2-09': 'P33', 'A1-08': 'M12', 'A1-11': 'M13', 'A1-12': 'M14', 'A1-16': 'M16', 'A2-09': 'M23', 'A1-14': 'M31',
    'B1-04': 'E11', 'B2-13': 'E15', 'B2-06': 'E17', 'III2-03': 'E24',
  };
  for (const [c, u] of Object.entries(at)) assert.equal(home.get(c).code, u, c);
});
