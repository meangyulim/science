// 개념 실험 목록의 2022 개정 자리(physics/data/concepts_2022.json) 확인: node --test tests/concepts-2022.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'physics', 'data', f), 'utf8'));
const T = read('concepts_2022.json'), C = read('physics_concepts.json').concepts, F = read('formulas.json'), built = read('built.json').built;
const ids = new Set(C.map(c => c.id));
const areas = T.subjects.flatMap(s => s.areas.map(a => ({...a, s})));
const units = areas.flatMap(a => a.units.map(u => ({...u, a, s: a.s})));
const home = new Map(units.flatMap(u => u.concepts.map(c => [c, u])));

test('개념은 빠짐없이 딱 한 성취기준에 들어 있다', () => {
  const all = units.flatMap(u => u.concepts);
  const twice = all.filter((c, i) => all.indexOf(c) !== i);
  assert.deepEqual(twice, [], '두 번 넣은 개념');
  assert.deepEqual([...ids].filter(c => !home.has(c)), [], '자리가 없는 개념');
  assert.deepEqual(all.filter(c => !ids.has(c)), [], '없는 개념 번호');
  assert.equal(all.length, C.length);
});

test('실험이 있는 개념은 모두 목록에서 찾을 수 있다', () => {
  assert.deepEqual(built.filter(c => !home.has(c)), []);
  for (const c of built) {
    const [u, n] = c.split('-');
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'physics', u, n, 'index.html')), c);
  }
});

test('성취기준은 고시 차례 그대로 하나씩 있다', () => {
  const want = {P: ['12물리', [6, 6, 6]], M: ['12역학', [6, 5, 5]], E: ['12전자', [7, 5, 5]]};
  assert.deepEqual(T.subjects.map(s => s.id), ['P', 'M', 'E']);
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

test('과목·영역·성취기준 이름과 색이 공식 지도와 같다', () => {
  for (const s of T.subjects) {
    const f = F.subjects.find(x => x.id === s.id);
    assert.deepEqual([s.name, s.kind, s.color], [f.name, f.kind, f.color]);
  }
  for (const a of areas) assert.equal(a.name, F.bigUnits.find(b => b.id === a.id).name);
  for (const u of units) {
    const f = F.units.find(x => x.std.includes(u.std));
    assert.ok(f, `${u.std}: 공식 지도에 없음`);
    if (f.std.length === 1) assert.deepEqual([u.code, u.name], [f.code, f.name]);   // 공식 지도가 두 기준을 묶은 곳(P15·P25)은 여기서 나눈다
  }
});

test('함께 볼 개념은 다른 과목의 것이거나, 같은 과목이면 빈 성취기준을 채울 때만 쓴다', () => {
  for (const u of units) {
    const also = u.also || [];
    assert.equal(new Set(also).size, also.length, u.std);
    for (const c of also) {
      const h = home.get(c);
      assert.ok(h, `${u.std}: 없는 개념 ${c}`);
      assert.notEqual(h.code, u.code, `${u.std}: ${c} 는 이미 여기에 있다`);
      if (h.s.id === u.s.id) assert.equal(u.concepts.length, 0, `${u.std}: ${c} 는 같은 과목 ${h.std} 에 있다`);
    }
  }
});

test('교육과정 밖 표시에는 근거가 있다', () => {
  for (const [c, why] of Object.entries(T.outside)) {
    assert.ok(home.has(c), c);
    const std = /\[(12(?:물리|역학|전자)\d\d-\d\d)\]/.exec(why);
    if (std) assert.equal(home.get(c).std, std[1], `${c}: 근거로 든 성취기준과 자리가 다르다`);
    else assert.ok(why.length > 10, c);
  }
});

test('과목이 분명한 개념은 제자리에 있다', () => {
  const at = {
    'A1-02': 'P11', 'I1-13': 'P13', 'I2-04': 'P14', 'B2-02': 'P22', 'II2-07': 'P24', 'II2-06': 'P25', 'III1-04': 'P32', 'III2-09': 'P33', 'II1-06': 'P34', 'II1-12': 'P35', 'I3-05': 'P36',
    'A1-08': 'M12', 'A1-11': 'M13', 'A1-12': 'M14', 'A1-16': 'M16', 'I2-09': 'M23', 'I2-12': 'M24', 'A1-14': 'M31', 'C1-03': 'M33',
    'B1-04': 'E11', 'B1-08': 'E12', 'B2-13': 'E15', 'B2-06': 'E17', 'C1-06': 'E21', 'C1-10': 'E22', 'III2-03': 'E24', 'C2-06': 'E34', 'I3-14': 'E35',
  };
  for (const [c, u] of Object.entries(at)) assert.equal(home.get(c).code, u, c);
});
