// 공식 지도의 노선 배치(physics/formulas/nets.js): 과목 한 장(단원별)과 공식 하나의 길.
// 겹치지 않는지 · 선이 글자를 지나가지 않는지 · 교육과정 차례인지 · 선이 부모에서 자식으로 가는지 · 언제나 같은 자리인지
const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../physics/data/formulas.json'), X = require('../physics/data/formulas-exam.json'), SIZES = require('../physics/formulas/sizes.json');
const FG = require('../physics/formulas/formulas-graph.js'), FN = require('../physics/formulas/nets.js');
const D = FG.compose(H, null), DX = FG.compose(H, X), R = FN.ruler(SIZES);      // 임용 키 끔 · 켬
const {sound, hit, unitsOf, WIDTHS} = require('./formulas-sound.test.cjs');

test('크기 파일(sizes.json)이 데이터와 맞는다: 수식 · 이름을 고쳤으면 node physics/formulas/build-glyphs.cjs 를 다시 돌린다', () => {
  for (const n of DX.nodes) {
    const t = SIZES.tex[n.id];
    assert.ok(t && t[0] === FG.texKey(n), `${n.id}: 크기가 옛것이다`);
    const P = FN.pieces(n.tex);
    for (const [i, , hs] of t.slice(1)) assert.ok(P[i] && P[i].length === hs.length, `${n.id}: 나누는 방법 ${i}`);
    for (const c of n.name) assert.ok(/[가-힣]/.test(c) || SIZES.adv[c], `${n.id}: 「${c}」 글자의 폭이 없다`);
  }
  assert.equal(Object.keys(SIZES.tex).length, DX.nodes.length, '지운 공식이 남아 있다');
});

test('수식 나누기: 괄호와 분수 안은 나누지 않고, 나눈 조각을 이으면 처음 수식이다', () => {
  assert.deepEqual(FN.pieces('v = v_0 + at'), [['v = v_0 + at'], ['v', '= v_0 + at']]);
  assert.deepEqual(FN.pieces('a = \\dfrac{b = c}{d},\\quad e = f')[1], ['a = \\dfrac{b = c}{d}', 'e = f']);
  const plain = s => s.replace(/\\[;,: ]|\\q?quad|[\s,]/g, '');
  for (const n of DX.nodes) for (const p of FN.pieces(n.tex)) {
    assert.equal(plain(p.join('')), plain(n.tex), n.id);
    for (const q of p) assert.ok(!/\\not\s*$/.test(q), `${n.id}: 부정 기호가 화살표와 떨어졌다`);
  }
  assert.deepEqual(FN.pieces('a \\;\\not\\Rightarrow\\; b')[1], ['a', '\\not\\Rightarrow\\; b']);
});

test('지름길 빼기: 다른 공식을 거쳐 가는 길이 있는 선만 빠지고, 이어진 관계는 그대로다', () => {
  assert.deepEqual(FN.reduce([['a', 'b'], ['b', 'c'], ['a', 'c']]), [['a', 'b'], ['b', 'c']]);
  assert.deepEqual(FN.reduce([['a', 'b'], ['b', 'c'], ['a', 'c']], e => e[1] === 'c').length, 3);
  const all = DX.edges.map(e => [e.from, e.to]), less = FN.reduce(all), reach = E => { const o = new Map(); for (const [a, b] of E) o.set(a, (o.get(a) || []).concat(b)); return id => { const s = new Set([id]); for (const k of s) for (const c of o.get(k) || []) s.add(c); return s.size; }; };
  const p = reach(all), q = reach(less);
  assert.ok(less.length < all.length);
  for (const n of DX.nodes) assert.equal(p(n.id), q(n.id), n.id);
});

for (const [name, d] of [['끔', D], ['켬', DX]]) for (const s of d.subjects) {
  test(`단원별(${s.name}, 임용 ${name}): 빠진 공식과 선이 없고, 단원이 교육과정 차례이며, 다른 단원의 공식은 갈아타는 역으로 온다`, () => {
    const V = FG.pick(d, s.id), unit = new Map(d.nodes.map(n => [n.id, n.unit])), ix = FG.index(d);
    for (const W of [350, 780, 1200]) {
      const P = FN.page(V, d, W, R);
      assert.equal(P.down, W < 960);
      assert.deepEqual(P.bigs.map(b => b.id), V.bigUnits.map(b => b.id));
      for (const b of P.bigs) {
        const want = V.units.filter(u => u.big === b.id).map(u => u.code), got = unitsOf(b);
        assert.deepEqual(b.cols && b.cols.length > 1 ? got.map(u => u.code).sort() : got.map(u => u.code), b.cols && b.cols.length > 1 ? want.slice().sort() : want, `${b.id}: 단원의 차례`);
        if (b.cols) for (const c of b.cols) assert.deepEqual(c.units.map(u => u.code), want.filter(k => c.units.some(u => u.code === k)), `${b.id}: 한 줄 안의 차례`);
        for (const u of got) {
          const at = u.parts.flatMap(q => Object.entries(q.at)), own = at.filter(q => q[1].kind !== 'via').map(q => q[0]), via = [...new Set(at.filter(q => q[1].kind === 'via').map(q => FN.baseId(q[0])))];
          assert.deepEqual(own.slice().sort(), V.nodes.filter(n => n.unit === u.code).map(n => n.id).sort(), `${u.code}: 공식`);
          const into = d.edges.filter(e => unit.get(e.to) === u.code), short = FN.reduce(into.map(e => [e.from, e.to])), out = [...new Set(into.map(e => e.from))].filter(id => unit.get(id) !== u.code);
          assert.deepEqual(via.sort(), out.sort(), `${u.code}: 갈아타는 역`);
          assert.deepEqual(u.parts.flatMap(q => q.lines.map(l => FN.baseId(l.a) + '>' + l.b)).sort(), short.map(e => e.join('>')).sort(), `${u.code}: 선`);
          for (const [id, q] of at) assert.equal(q.kind === 'via' ? 'via' : ix.byId.get(id).role, q.kind, id);
        }
      }
    }
  });

  for (const W of WIDTHS) test(`단원별(${s.name}, 임용 ${name}, 폭 ${W}): 글자가 겹치지 않고, 선이 글자를 지나가지 않으며, 폭을 넘지 않는다`, () => {
    const P = FN.page(FG.pick(d, s.id), d, W, R);
    for (const b of P.bigs) {
      for (const u of unitsOf(b)) {
        for (const [i, q] of u.parts.entries()) {
          sound(q, P.down, `${u.code} 폭 ${W}`);
          assert.ok(q.fit && q.x + q.w <= W + 1, `${u.code}: 폭 ${W} 를 넘는다`);
          for (const p of u.parts.slice(0, i)) assert.ok(!hit(p, q), `${u.code}: 노선끼리 겹친다`);
          if (!P.down) assert.ok(q.cols <= 6 || name === '켬', `${u.code}: ${q.cols}칸`);
        }
      }
      if (b.rows) for (const r of b.rows) assert.ok(r[r.length - 1].x + r[r.length - 1].w <= W + 1 && r.every((u, i) => !i || r[i - 1].x + r[i - 1].w < u.x), `${b.id}: 나란히 놓인 단원이 겹치거나 넘친다`);
    }
  });
}

test('이어진 곳이 똑같은 공식들은 배우는 차례대로 위에서 아래로 놓인다', () => {
  const nth = new Map(DX.nodes.map((n, i) => [n.id, i]));
  for (const s of DX.subjects) for (const b of FN.page(FG.pick(DX, s.id), DX, 1200, R).bigs) for (const u of unitsOf(b)) for (const q of u.parts) {
    const same = new Map();
    for (const id of Object.keys(q.at)) { if (q.at[id].kind === 'via') continue; const k = q.lines.filter(l => l.b === id).map(l => l.a).sort().join() + '>' + q.lines.filter(l => l.a === id).map(l => l.b).sort().join() + '@' + Math.round(q.at[id].x - q.at[id].r); same.set(k, (same.get(k) || []).concat(id)); }
    for (const L of same.values()) for (const a of L) for (const c of L) if (nth.get(a) < nth.get(c)) assert.ok(q.at[a].y < q.at[c].y, `${u.code}: ${a} 가 ${c} 보다 아래에 있다`);
  }
});

/** 공식 하나의 길이 지켜야 할 것. open = 접은 조상까지 펼쳤는가 */
function way(d, ix, n, W, open) {
  const L = FN.route(d, ix, n.id, W, 380, R, {open, all: open}), why = `${n.id} 의 길, 폭 ${W}${open ? ', 펼침' : ''}`, up = FG.ancestors(ix, n.id), kids = new Set(ix.outE.get(n.id).map(e => e.to));
  sound(L, L.down, why);
  assert.ok(L.fit && L.w <= W + .5, `${why}: 폭을 넘는다`);      // 옆으로 넘겨 보는 길은 없다
  const ids = Object.keys(L.at), K = L.kids ? Object.keys(L.kids.at) : ids;
  assert.ok(L.at[n.id].kind === 'end', why);
  for (const p of new Set(ix.inE.get(n.id).map(e => e.from))) assert.ok(L.lines.some(l => l.a === p && l.b === n.id), `${why}: 바로 앞 공식 ${p} 의 선이 없다`);
  for (const id of ids) assert.ok(id[0] === '+' || id === n.id || up.has(id) || kids.has(id), `${why}: ${id} 는 이 길에 없다`);
  if (open) { if (L.at['+far']) assert.ok(up.has(L.deeper) && L.at[L.deeper], `${why}: 더 앞선 공식을 보러 갈 곳`); else for (const a of up) assert.ok(L.at[a], `${why}: 조상 ${a} 가 없다`); for (const k of kids) assert.ok(K.includes(k), `${why}: 나오는 공식 ${k} 가 없다`); }
  else if (!L.at['+up']) for (const a of up) assert.ok(L.at[a], `${why}: 조상 ${a} 가 없다`);
  if (!L.down) assert.ok(ids.every(id => kids.has(id) || id[0] === '+' || id === n.id || L.at[id].x < L.at[n.id].x), `${why}: 고른 공식이 가장 오른쪽에 있지 않다`);
  if (L.kids) sound(L.kids, true, why + ' (나오는 공식)');
  return L;
}
for (const W of [350, 780, 1200]) test(`공식의 길(폭 ${W}): 출발점부터 고른 공식까지 이어지고, 겹치지 않으며, 바로 앞 공식의 선은 모두 보인다`, () => {
  const ix = FG.index(D);
  let folded = 0;
  for (const n of D.nodes) if (way(D, ix, n, W).at['+up']) folded++;
  if (W === 1200) assert.ok(folded <= 12, `넓은 화면에서는 거의 모두 끝까지 보인다(접은 길 ${folded}개)`);
});
test('공식의 길: 접은 조상을 펼치면 조상과 나오는 공식이 모두 보인다', () => {
  const ix = FG.index(D);
  for (const n of D.nodes) for (const W of [350, 1200]) if (Object.keys(FN.route(D, ix, n.id, W, 380, R).at).some(k => k[0] === '+') || ix.outE.get(n.id).length > 7) way(D, ix, n, W, true);
});
test('공식의 길(임용 켬): 임용 공식은 폰에서 모두, 넓은 화면은 오래 걸려 셋에 하나', () => {
  const ix = FG.index(DX);
  DX.nodes.filter(q => q.ext).forEach((n, i) => { way(DX, ix, n, 350); if (i % 3 === 0) way(DX, ix, n, 1200); });
});
test('공식의 길(임용 켬): 접은 것을 펼쳐도 폰과 넓은 화면 모두 폭을 넘지 않는다', () => {
  const ix = FG.index(DX);
  for (const id of ['X25.refl', 'X25.maxwell', 'X33.photgas', 'X42.single', 'X54.spin', 'X55.two', 'X56.einstein']) for (const W of [320, 350, 1200]) { way(DX, ix, ix.byId.get(id), W); way(DX, ix, ix.byId.get(id), W, true); }
});

test('같은 데이터면 언제나 같은 자리다', () => {
  const flat = o => JSON.stringify(o, (k, v) => (['tag', 'n', 'u', 'b', 'net'].includes(k) && typeof v === 'object' ? undefined : v));
  for (const W of [350, 780, 1200]) {
    const make = () => FN.page(FG.pick(D, 'M'), D, W, FN.ruler(SIZES)), way = () => FN.route(D, FG.index(D), 'A1.range', W, 380, FN.ruler(SIZES));
    assert.equal(flat(make()), flat(make()));
    assert.equal(flat(way()), flat(way()));
  }
});
