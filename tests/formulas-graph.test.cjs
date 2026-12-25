// 공식 지도 그래프 계산(physics/formulas/formulas-graph.js): 찾기 · 순환 찾기 · 조상. 배치는 formulas-nets · formulas-field · formulas-whole.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../physics/data/formulas.json'), X = require('../physics/data/formulas-exam.json');
const FG = require('../physics/formulas/formulas-graph.js');
const D = FG.compose(H, null), DX = FG.compose(H, X);         // 임용 키 끔 · 켬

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
