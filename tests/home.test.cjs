// 첫 화면 목록(index.html)과 학습지 목록(worksheets/worksheets-data.js)이 어긋나지 않았는지 확인: node --test tests/home.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ICONS = require('../home/icons.js');

// index.html 안의 자료 부분만 꺼내 읽는다 (currentClass, subjects, simulations, NEW_COUNT)
const page = read('index.html');
const START = 'const pinnedItem', END = '// 카드에 그릴 값';
const box = vm.createContext({});
vm.runInContext(`${page.slice(page.indexOf(START), page.indexOf(END))}
  this.home = JSON.parse(JSON.stringify({ currentClass, subjects, simulations, NEW_COUNT }));`, box);
const { currentClass, subjects, simulations, NEW_COUNT } = JSON.parse(JSON.stringify(box.home));
const ids = simulations.map(s => s.id);
const placed = subjects.flatMap(s => s.items.map(it => it.id));
const twice = list => list.filter((x, i) => list.indexOf(x) !== i);
const ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];

test('시뮬레이션 id 는 겹치지 않고, 여는 파일이 있다', () => {
  assert.deepEqual(twice(ids), []);
  for (const s of simulations) {
    assert.ok(s.name && s.desc && s.url, `${s.id}: name, desc, url 을 모두 적는다`);
    const file = path.join(ROOT, s.url, s.url.endsWith('/') ? 'index.html' : '');
    assert.ok(fs.existsSync(file), `${s.id}: ${s.url} 이 없다`);
  }
  assert.ok(NEW_COUNT <= simulations.length);
});

test('시뮬레이션은 빠짐없이 딱 한 과목에 들어 있다', () => {
  assert.deepEqual(ids.filter(id => !placed.includes(id)), [], 'subjects 에 안 적은 시뮬레이션');
  assert.deepEqual(placed.filter(id => !ids.includes(id)), [], 'subjects 에 적었지만 없는 시뮬레이션');
  assert.deepEqual(twice(placed), [], '두 과목에 적은 시뮬레이션');
  assert.deepEqual(subjects.map(s => s.name), ['지구과학', '지구시스템과학', '행성우주과학', '그 밖의 것']);
});

test('단원 표시는 그 과목에 있는 단원이고, 단원 순서대로 적혀 있다', () => {
  for (const s of subjects.filter(s => s.units.length)) {
    const order = s.items.map(it => {
      const m = /^([Ⅰ-Ⅳ])(?:-(\d{2}))?$/.exec(it.tag || '');
      assert.ok(m, `${it.id}: 단원 표시가 이상하다 (${it.tag})`);
      const unit = ROMAN.indexOf(m[1]);
      assert.ok(unit < s.units.length, `${it.id}: ${s.name}에는 ${m[1]}단원이 없다`);
      return unit * 100 + (m[2] ? +m[2] : 99); // 소단원 번호가 없는 것은 그 단원 맨 뒤
    });
    assert.deepEqual(order, [...order].sort((a, b) => a - b), s.name);
  }
});

test('시험 범위 묶음은 있는 시뮬레이션이고, 단원 표시가 과목 목록과 같다', () => {
  const tag = new Map(subjects.flatMap(s => s.items.map(it => [it.id, it.tag])));
  assert.deepEqual(twice(currentClass.items.map(it => it.id)), []);
  for (const it of currentClass.items) {
    assert.ok(ids.includes(it.id), `${it.id} 가 없다`);
    assert.equal(it.tag, tag.get(it.id), it.id);
  }
});

test('시뮬레이션마다 카드 그림이 있다', () => {
  assert.deepEqual(ids.filter(id => !ICONS.ids.includes(id)), [], 'home/icons.js 에 그림이 없는 시뮬레이션');
  for (const id of ICONS.ids) {
    const svg = ICONS.scene(id);
    assert.ok(!/NaN|undefined/.test(svg), id);
    assert.equal((svg.match(/<g\b/g) || []).length, (svg.match(/<\/g>/g) || []).length, id);
  }
  for (const key of [...subjects.map(s => s.id), 'activity', 'pin', 'change', 'notice', 'phone']) assert.ok(ICONS.glyph(key), key);
  assert.equal(ICONS.scene('없는 이름'), '');
  assert.equal(ICONS.scene(undefined), '');
});

test('학습지마다 PDF 가 있고, 적어 둔 그림이 있다', () => {
  const data = vm.createContext({});
  vm.runInContext(read('worksheets/worksheets-data.js'), data);
  const list = JSON.parse(JSON.stringify(data.worksheets));
  // 시험이 끝나 다음 범위가 없을 때는 '' 로 비워 둔다. 이름을 적었으면 그 시험의 학습지가 있어야 한다.
  assert.equal(typeof data.CURRENT_EXAM, 'string');
  if (data.CURRENT_EXAM) assert.ok(list.some(w => w.exam === data.CURRENT_EXAM), 'CURRENT_EXAM 과 같은 exam 이 하나도 없다');
  assert.deepEqual(twice(list.map(w => w.file)), []);
  for (const w of list) {
    assert.ok(fs.existsSync(path.join(ROOT, 'worksheets', w.file)), w.file);
    if (w.pic) assert.ok(ICONS.ids.includes(w.pic), `${w.file}: ${w.pic} 그림이 없다`);
  }
});

test('두 화면이 같은 번호의 home/ 파일을 부른다', () => {
  const versions = f => [...read(f).matchAll(/home\/(look\.css|icons\.js)\?v=(\d+)/g)].map(m => `${m[1]} ${m[2]}`).sort();
  assert.equal(versions('index.html').length, 2);
  assert.deepEqual(versions('index.html'), versions('worksheets/index.html'));
});
