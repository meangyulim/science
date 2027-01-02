// 물리 실험 목록(physics/data/labs.json)과 새 틀로 만든 실험의 짜임 확인: node --test tests/physics-labs.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'physics');
const text = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const read = f => JSON.parse(text('data/' + f));
const {labs, fields, areas} = read('labs.json');
const dir = id => id.split('-').join('/');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const isNew = x => fs.existsSync(path.join(ROOT, dir(x.id), `${x.id}-scene.js`));

/* ── 브라우저 흉내: 엔진과 장면 파일을 그대로 불러온다 ── */
const bad = [];
const check = (k, a) => {
  if (a.some(v => typeof v === 'number' && !Number.isFinite(v))) bad.push(`${k}(${a.map(v => (typeof v === 'number' ? +v.toFixed(2) : typeof v))})`);
  const r = {arc: a[2], ellipse: Math.min(a[2], a[3]), roundRect: Array.isArray(a[4]) ? Math.min(...a[4]) : a[4], createRadialGradient: Math.min(a[2], a[5])}[k];
  if (r < 0) bad.push(`${k}: 반지름이 음수 ${r}`);
};
const pencil = () => {
  const grad = {addColorStop(k) { if (!(k >= 0 && k <= 1)) bad.push('addColorStop ' + k); }};
  return new Proxy({globalAlpha: 1, font: '', canvas: {width: 0, height: 0}}, {
    get: (t, k) => {
      if (k in t || typeof k === 'symbol') return t[k];
      if (k === 'measureText') return s => ({width: String(s).length * 9});
      if (/^create(Linear|Radial|Conic)Gradient$/.test(k)) return (...a) => { check(k, a); return grad; };
      if (k === 'createPattern') return () => ({setTransform() {}});
      if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [w, h] = a.slice(-2); return {width: w, height: h, data: new Uint8ClampedArray(4 * w * h)}; };
      return (...a) => check(String(k), a);
    },
    set: (t, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${String(k)} = ${v}`); t[k] = v; return true; },
  });
};
const node = () => ({style: {setProperty() {}}, setAttribute() {}, append() {}, addEventListener() {}, width: 0, height: 0, getContext: k => (k === '2d' ? pencil() : null)});
Object.assign(globalThis, {
  window: globalThis, matchMedia: () => ({matches: false, addEventListener() {}}), devicePixelRatio: 1,
  document: {createElement: node, createElementNS: node, getElementById: () => null, addEventListener() {}, fonts: {ready: Promise.resolve()}},
  Path2D: globalThis.Path2D || class { constructor() { return new Proxy(this, {get: (t, k) => (k in t ? t[k] : (...a) => check('Path2D.' + String(k), a))}); } },
});
for (const f of ['flow', 'water', 'photon', 'fig']) require(path.join(ROOT, 'kit', f + '.js'));
const fresh = labs.filter(isNew);
for (const x of fresh) for (const k of ['model', 'scene']) {
  const f = path.join(ROOT, dir(x.id), `${x.id}-${k}.js`);
  if (!fs.existsSync(f)) continue;
  const api = require(f);   // 모형은 module.exports 로 나오므로 브라우저에서처럼 window.A1_08 로 이어 준다
  if (k === 'model') globalThis[x.id.replace('-', '_')] = api;
}
const Flow = globalThis.Flow;

test('실험마다 이름 · 바꾸는 것 · 변하는 것 · 질문이 있고 분야가 맞다', () => {
  assert.equal(new Set(labs.map(x => x.id)).size, labs.length, '같은 실험이 두 번 있다');
  for (const x of labs) {
    assert.ok(fields[x.f], `${x.id}: 분야 ${x.f}`);
    for (const k of ['name', 'from', 'to', 'ask']) assert.ok(x[k] && x[k] === x[k].trim(), `${x.id}: ${k}`);
    assert.match(x.ask, /\?$/, x.id);
  }
  assert.equal(new Set(labs.map(x => x.name)).size, labs.length, '이름이 같은 실험이 있다');
});

test('영역마다 분야 색이 정해져 있다', () => {
  const want = [...read('concepts_2022.json').subjects, read('concepts_exam.json').subject].flatMap(s => s.areas.map(a => a.id));
  assert.deepEqual(Object.keys(areas).sort(), want.sort());
  for (const [a, f] of Object.entries(areas)) assert.ok(fields[f], a);
});

test('페이지의 이름 · 질문 · 분야가 목록과 같다 (다르면 build_index.py 를 돌린다)', () => {
  assert.deepEqual(read('built.json').built.slice().sort(), labs.map(x => x.id).sort());
  for (const x of labs) {
    const s = text(`${dir(x.id)}/index.html`);
    assert.ok(s.includes(`<title>${esc(x.name)} · 물리 실험실</title>`), `${x.id}: 제목`);
    if (isNew(x)) {
      assert.ok(s.includes(`id: "${x.id}"`) && s.includes(`${x.id}-scene.js`), x.id);
      for (const [, f] of s.matchAll(/<script src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, dir(x.id), f)), `${x.id}: ${f}`);
    } else {
      assert.ok(s.includes(`data-f="${x.f}"`) && s.includes(`<h1>${esc(x.ask)}</h1>`), `${x.id}: 분야나 질문`);
    }
    for (const [, h] of s.matchAll(/(?:href="|"href": ")(\.\.\/[^"#]*\/)"/g)) assert.ok(fs.existsSync(path.join(ROOT, dir(x.id), h, 'index.html')), `${x.id}: 없는 곳으로 가는 링크 ${h}`);
  }
});

test('카드 그림이 실험마다 하나씩 있다', () => {
  assert.deepEqual(Object.keys(Flow.fig.all).sort(), labs.map(x => x.id).sort());
  for (const x of labs) {
    bad.length = 0;
    const c = node();
    Object.assign(c, {clientWidth: 220, clientHeight: 147});
    Flow.fig(c, x.id, {ink: '#000', hot: '#f00'});
    assert.deepEqual(bad, [], x.id);
  }
});

test('예전 틀의 분야 색이 목록과 같다', () => {
  const css = text('kit/lab.css');
  for (const [f, {c}] of Object.entries(fields)) assert.ok(css.includes(`[data-f="${f}"]{--f:${c[0]};--fl:${c[1]};--fb:${c[2]};--fp:${c[3]};`), f);
});

test('첫 화면의 장면과 공식 길은 있는 실험 · 있는 공식을 쓴다', () => {
  const s = text('home.js'), known = new Set(read('formulas.json').nodes.map(n => n.id));
  const part = (name, end) => { const a = s.indexOf(`const ${name} = `); assert.ok(a > 0, name); return s.slice(a, s.indexOf(end, a)); };
  const tile = [...part('TILE', '\n  };').matchAll(/^ {4}'([^']+)': \{/gm)].map(k => k[1]), way = [...part('ROUTE', ']];').matchAll(/\['([^']+)',/g)].map(k => k[1]);
  assert.equal(tile.length, 5);
  assert.deepEqual([...new Set(tile.map(i => labs.find(x => x.id === i).f))].sort(), Object.keys(fields).sort(), '첫 화면 장면은 분야마다 하나');
  for (const i of tile) assert.ok(isNew(labs.find(x => x.id === i)), i);
  assert.ok(way.length >= 5);
  for (const f of way) assert.ok(known.has(f), f);
});

test('첫 화면의 과목 문이 자료의 과목과 같고, 문마다 색과 그림이 있다', () => {
  const s = text('home.js'), art = text('home-art.js'), want = [...read('concepts_2022.json').subjects, read('concepts_exam.json').subject].map(x => [x.id, x.name]);
  const door = [...text('index.html').matchAll(/<a class="door" href="#(\w)" data-s="(\w)"><canvas[^>]*><\/canvas><h2>([^<]+)<\/h2>/g)];
  assert.deepEqual(door.map(d => [d[1], d[3]]), want);
  for (const d of door) assert.equal(d[1], d[2]);
  assert.deepEqual([...s.matchAll(/^ {4}(\w): \{bg: '#/gm)].map(k => k[1]), want.map(w => w[0]), '과목의 색');
  for (const [id] of want) assert.ok(new RegExp(`function ${id}\\(|const ${id} = `).test(art), `과목 그림 ${id}`);
});

test('모든 실험이 첫 화면의 과목 목록 어딘가에 나온다', () => {
  const seen = new Set([...read('concepts_2022.json').subjects, read('concepts_exam.json').subject].flatMap(s => s.areas.flatMap(a => a.units.flatMap(u => u.labs || []))));
  assert.deepEqual(labs.map(x => x.id).filter(i => !seen.has(i)), []);
});

/* ── 새 틀로 만든 실험 ── */
const str = (v, m, n) => (typeof v === 'function' ? v(m) : Array.isArray(v) ? v[n] : v);
const clean = (t, where) => {
  assert.equal(typeof t, 'string', where);
  assert.ok(t.trim().length > 1, `${where}: 빈 글`);
  assert.doesNotMatch(t, /undefined|NaN|Infinity|\[object/, where);
  assert.doesNotMatch(t, /—| {2}/, `${where}: 줄표(—)나 띄어쓰기 두 번`);
};
/* 화면 크기: 넓은 화면(글 옆에 그린다), 아이패드 세로, 폰 */
const SIZE = [[1280, 520, 500], [820, 430, 0], [390, 236, 0]];
const paint = (P, m, where) => {
  for (const [w, h, say] of SIZE) {
    const l = P.say !== 'r';
    Object.assign(m, {w, h, q: 1, small: w < 700, fs: w > 700 ? 16 : 13.5, say: say ? {x: l ? 40 : w - say, y: 330, w: 400} : null});
    m.A = say ? {x0: l ? say : 0, y0: 64, x1: w, y1: h, tx: l ? 0 : w - say} : {x0: 0, y0: 8, x1: w, y1: h};
    bad.length = 0;
    P.draw(pencil(), w, h, m);
    if (P.knobs) for (const k of P.knobs(m)) assert.ok(k.id && Number.isFinite(k.x) && Number.isFinite(k.y), `${where}: 손잡이 ${k.id}`);
    assert.deepEqual(bad.slice(0, 3), [], `${where} ${w}×${h}`);
  }
};
/* 막대마다 처음 · 끝 · 가운데, 고르개는 하나하나 */
const range = n => (n.opts ? n.opts.map((_, i) => i) : [n.min, n.max, n.min + Math.round((n.max - n.min) / 2 / (n.step || 1)) * (n.step || 1)]);

for (const x of fresh) Flow.lab[x.id].parts.forEach((P, k) => {
  const at = `${x.id}${P.k ? ' ' + P.k : ''}`, ins = Object.keys(P.n).filter(i => P.n[i].i);
  const known = (list, where) => { for (const i of [].concat(list || [])) if (typeof i === 'string') assert.ok(P.n[i], `${where}: 없는 정거장 ${i}`); };

  test(`${at}: 노선이 이어져 있고 처음 값이 막대 안에 있다`, () => {
    assert.ok(ins.length && ins.length < Object.keys(P.n).length);
    known([P.act, P.fork].filter(Boolean), at);
    assert.ok(P.n[P.act].i, `${at}: act 는 바꾸는 값이어야 한다`);
    for (const [a, b] of P.l) { known([a, b], at); assert.ok(!P.n[b].i, `${at}: 바꾸는 값 ${b} 로 들어가는 선`); }
    for (const i in P.n) if (!P.n[i].i) assert.ok(P.l.some(l => l[1] === i), `${at}: ${i} 로 들어가는 선이 없다`);
    const cell = Object.values(P.n).map(n => n.at.join());
    assert.equal(new Set(cell).size, cell.length, `${at}: 같은 자리에 정거장이 둘`);
    for (const s of [P.s, {...P.s, ...P.b}]) for (const i of ins) {
      const n = P.n[i];
      assert.ok(n.opts ? n.opts[s[i]] != null : s[i] >= n.min && s[i] <= n.max, `${at}: ${i} = ${s[i]}`);
    }
  });

  test(`${at}: 막대를 어디로 옮겨도 값과 장면이 깨지지 않는다`, () => {
    const m = Flow.mount(P);
    m.ui = {};
    if (P.enter) P.enter(m, P.steps.find(s => s.free));
    for (const i of ins) for (const v of range(P.n[i])) {
      m.set({...P.s, [i]: v}, i);
      const where = `${at} ${i}=${v}`;
      for (const o in P.n) {
        const n = P.n[o];
        assert.ok(Number.isFinite(+m.val(o)), `${where}: ${o}`);
        for (const f of ['fmt', 'e', 'un', 'col']) if (n[f]) assert.doesNotMatch(String(f === 'fmt' ? n.fmt(m.val(o), m.s) : n[f](m.s, m)), /undefined|NaN|Infinity/, `${where}: ${o}.${f}`);
        m.dep(o);
      }
      for (let q = 0; q < 40; q++) m.tick(.05);
      paint(P, m, where);
    }
  });

  test(`${at}: 이해하는 순서가 예상에서 시작해 문제로 끝난다`, () => {
    const S = P.steps;
    assert.ok(S.some(s => s.free), `${at}: 마음대로 바꿔 보는 단계`);
    assert.ok(S.at(-1).tasks && S.at(-1).tasks.length > 1, `${at}: 끝에 문제`);
    S.forEach((base, i) => (base.tasks || [0]).forEach((q, j) => {
      const st = base.tasks ? {...q, task: 1} : base, where = `${at} ${base.k}${base.tasks ? ' ' + (j + 1) : ''}`, m = Flow.mount(P);
      assert.ok(base.k, where);
      Object.assign(m, {b: {...P.b, ...st.b}, act: st.act || P.act, ui: {...st.ui}, show: st.show || null, lit: st.lit || null, fix: st.fix || 0, task: !!st.task});
      known(st.show, where); known(st.lit, where); known(st.fix === 1 ? [] : st.fix, where); known(st.act, where);
      if (st.s) m.set(st.s);
      if (P.enter) P.enter(m, st);
      clean(str(st.h, m), where);
      if (st.p) clean(str(st.p, m), where);
      const run = (n, w) => { for (let t = 0; t < n; t++) { m.tick(.05); if (t % 9 === 0) paint(P, m, w); } };
      run(60, where);
      if (st.ask) {
        assert.ok(st.ask.length > 1, where);
        st.ask.forEach(t => clean(t, where));
        if (st.task) {
          assert.ok(st.ask[st.ok], `${where}: 정답 번호`);
          st.ask.forEach((_, n) => { if (n !== st.ok) clean(str(st.why[n], m), `${where}: 틀렸을 때 ${n + 1}`); });
        }
      }
      if (st.task) {
        clean(str(st.yes, m), where);
        if (st.yp) clean(str(st.yp, m), where);
        assert.ok(st.ask || (st.btn && st.ok && st.no), `${where}: 고르거나 해 보는 문제`);
        if (st.btn) {
          if (!st.ok(m)) clean(st.no(m), `${where}: 틀렸을 때`);
          if (st.throw) assert.ok(st.throw(m) > 0 && st.throw(m) < 12, `${where}: 던진 뒤 기다리는 시간`);
        }
        Object.assign(m.ui, st.after || {});
        if (st.then) st.then(m);
        run(30, `${where} 맞힌 뒤`);
      } else if (st.a) {
        m.ui = {...st.a.ui};
        m.show = st.a.show || null;
        known(st.a.show, where);
        if (st.a.enter) st.a.enter(m);
        clean(str(st.a.h, m), `${where} 결과`);
        (st.ask || [0]).forEach((_, n) => { if (st.a.p) clean(str(st.a.p, m, n), `${where} 결과`); });
        if (st.a.s) m.set(st.a.s);
        run(60, `${where} 결과`);
      }
    }));
  });
});
