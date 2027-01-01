// 임용 물리의 단원마다 있는 실험과 만들 실험(physics/data/concepts_exam.json) 확인: node --test tests/concepts-exam.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'physics', 'data', f), 'utf8'));
const S = read('concepts_exam.json').subject, X = read('formulas-exam.json'), {labs, areas: tone} = read('labs.json');
const lab = new Map(labs.map(x => [x.id, x]));
const units = S.areas.flatMap(a => a.units.map(u => ({...u, a})));
const twice = list => list.filter((c, i) => list.indexOf(c) !== i);

test('영역과 단원이 공식 지도의 임용 물리와 같다', () => {
  assert.deepEqual([S.id, S.name, S.kind], [X.subjects[0].id, X.subjects[0].name, X.subjects[0].kind]);
  assert.deepEqual(S.areas.map(a => [a.id, a.name, tone[a.id]]), X.bigUnits.map(b => [b.id, b.name, b.tone]));
  assert.deepEqual(units.map(u => [u.code, u.name, u.a.id]), X.units.map(u => [u.code, u.name, u.big]));
});

test('임용 실험은 빠짐없이 딱 한 단원에 있고, 번호가 그 단원에서 차례대로다', () => {
  assert.deepEqual(units.flatMap(u => u.labs).sort(), labs.map(x => x.id).filter(c => c[0] === 'X').sort());
  for (const u of units) {
    const ids = [...u.labs, ...u.plan.map(x => x.id)].sort();
    assert.ok(ids.length, `${u.code}: 실험도 만들 실험도 없다`);
    assert.deepEqual(ids, ids.map((_, i) => `${u.code}-${String(i + 1).padStart(2, '0')}`), u.code);
    for (const c of u.labs) assert.ok(fs.existsSync(path.join(__dirname, '..', 'physics', ...c.split('-'), 'index.html')), c);
  }
});

test('실험과 만들 실험에 이름 · 바꾸는 것 · 변하는 것 · 질문 · 있는 공식이 적혀 있다', () => {
  const known = new Set([...read('formulas.json').nodes, ...X.nodes].map(n => n.id));
  const all = units.flatMap(u => [...u.labs.map(c => lab.get(c)), ...u.plan].map(x => [u, x]));
  for (const [u, x] of all) {
    assert.equal(x.f, tone[u.a.id], x.id);
    for (const k of ['name', 'from', 'to', 'ask']) assert.ok(x[k] && x[k] === x[k].trim(), `${x.id}: ${k}`);
    assert.match(x.ask, /\?$/, x.id);
    assert.ok(x.formulas.length, `${x.id}: 공식이 없다`);
    for (const f of x.formulas) assert.ok(known.has(f), `${x.id}: 공식 ${f} 이 없다`);
  }
  assert.deepEqual(twice([...labs.map(x => x.name), ...units.flatMap(u => u.plan.map(x => x.name))]), []);
});

test('먼저 볼 실험은 앞 과목의 있는 실험이다', () => {
  for (const u of units) {
    assert.deepEqual(twice(u.also), [], u.code);
    for (const c of u.also) assert.ok(lab.has(c) && c[0] !== 'X', `${u.code}: ${c}`);
  }
});
