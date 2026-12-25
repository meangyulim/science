/* 공식 지도: 노선 배치(순수 함수). 화면(map.js)과 테스트(tests/formulas-nets.test.cjs)가 같이 쓴다.
   공식 = 정거장, 유도 = 굵은 선. 선은 언제나 부모에서 자식으로 간다. 넓은 화면은 왼쪽 → 오른쪽(wide), 좁은 화면은 위 → 아래(tall).
     unitNets()   과목 하나의 단원마다 이을 것: 단원의 공식, 다른 단원에서 온 공식(갈아타는 곳), 선
     routeNet()   공식 하나의 길: 출발점부터 그 공식까지의 모든 조상과 바로 이어지는 공식
     wide() tall() 노선 하나를 놓는다. 글자표와 글자표, 글자표와 선이 겹치지 않는다
     page()       단원들을 폭에 맞춰 줄로 나눈다(작은 단원은 나란히)
   글자와 수식의 크기는 sizes.json(build-glyphs.cjs 가 잰다)에서 읽는다. 그래서 화면에 그리기 전에 자리가 정해지고, 같은 데이터면 언제나 같은 자리다. */
(function (root) {
  'use strict';
  const FG = root.FormulaGraph || (typeof require === 'function' ? require('./formulas-graph.js') : null);
  const sum = a => a.reduce((x, y) => x + y, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const random = s => () => (s = s * 16807 % 2147483647) / 2147483647;

  /* ───────── 수식 나누기 ─────────
     긴 수식을 줄로 나누는 방법들. 앞에 있을수록 덜 나눈다. 괄호나 분수 안은 나누지 않고, \not 은 뒤의 화살표와 떼지 않는다(뜻이 뒤집힌다) */
  function tops(tex) {
    const out = [];
    let d = 0, lr = 0, pn = 0;      // 중괄호, \left…\right, 소괄호의 깊이
    for (let i = 0; i < tex.length;) {
      const c = tex[i], cmd = c === '\\' ? (/^\\(?:not\s*\\[a-zA-Z]+|[a-zA-Z]+|.)/.exec(tex.slice(i)) || [c])[0] : c;
      if (c === '{') d++; else if (c === '}') d--;
      else if (cmd === '\\left' || cmd === '\\begin') lr++; else if (cmd === '\\right' || cmd === '\\end') lr--;
      if (c === ')') pn = Math.max(0, pn - 1);
      out.push([cmd, i, d === 0 && lr === 0, pn === 0]);
      if (c === '(') pn++;
      i += cmd.length;
    }
    return out;
  }
  const tidy = s => s.replace(/^(?:\\[;,: ]|\\quad|\\qquad|\s)+/, '').replace(/(?:\\[;,: ]|\\quad|\\qquad|\s|,)+$/, '');
  /** at(토막들, i) 가 참인 곳 앞에서 자른다 */
  function cut(tex, at) {
    const T = tops(tex), cuts = [0];
    T.forEach((t, i) => { if (t[2] && t[1] > 0 && at(T, i)) cuts.push(t[1]); });
    return cuts.map((c, i) => tidy(tex.slice(c, cuts[i + 1]))).filter(Boolean);
  }
  const REL = new Set(['=', '\\approx', '\\propto', '\\ge', '\\geq', '\\le', '\\leq', '\\equiv', '>', '<']);
  const ARROW = new Set(['\\Rightarrow', '\\not\\Rightarrow', '\\rightarrow', '\\to', '\\longrightarrow']);
  function pieces(tex) {
    const bracket = (T, i) => T[i][0] === '(' && i > 1 && T[i - 1][0] === '\\ ' && !(/^\\text$/.test(T[i - 2][0]));
    const space = (T, i) => T[i][0] === '\\quad', quad = (T, i) => space(T, i) || bracket(T, i), arrow = (T, i) => T[i][3] && ARROW.has(T[i][0]);
    /* 「식,\ 식」: 뒤에도 등호가 오는 쉼표에서만(「m = 1, 2」 같은 늘어놓기는 두고) */
    const list = (T, i) => T[i][0] === '\\ ' && T[i][3] && T[i - 1][0] === ',' && T.slice(i).some(t => t[2] && t[3] && REL.has(t[0]));
    const a = cut(tex, quad), l = a.flatMap(p => cut(p, list)), b = l.flatMap(p => cut(p, arrow));
    const last = p => { const T = tops(p), k = T.map((t, i) => (t[2] && t[3] && REL.has(t[0]) && t[1] > 0 ? i : -1)).filter(i => i > 0).pop(); return k === undefined ? [p] : cut(p, (U, i) => i === k); };
    const every = p => cut(p, (T, i) => T[i][3] && REL.has(T[i][0]));
    const out = [[tex]];
    for (const o of [cut(tex, space), a, l, b, b.flatMap(last), b.flatMap(every)]) if (o.length > out[out.length - 1].length) out.push(o);
    return out;
  }

  /* ───────── 글자표 ─────────
     정거장 아래(폰에서는 오른쪽)에 붙는 이름과 수식. 크기는 sizes.json 으로 계산한다.
     fs 이름 크기, lh 줄 높이, wt 굵기(0 = 600, 1 = 400), em 수식 크기(0 이면 수식 없음), r 동그라미 반지름 */
  const STYLE = {
    basis: {fs: 15, lh: 20, wt: 0, em: 17, r: 11},
    derived: {fs: 15, lh: 20, wt: 0, em: 17, r: 11},
    applied: {fs: 15, lh: 20, wt: 0, em: 17, r: 8},
    via: {fs: 14, lh: 18, wt: 1, em: 0, r: 6},           // 다른 단원에서 온 공식
    far: {fs: 14, lh: 18, wt: 0, em: 0, r: 9},           // 길에서 멀리 있는 조상(이름만)
    end: {fs: 22, lh: 29, wt: 0, em: 28, r: 17},         // 길의 끝: 고른 공식
    farther: {fs: 14, lh: 18, wt: 0, em: 0, r: 7},       //   그 가운데 응용
    ending: {fs: 20, lh: 27, wt: 0, em: 25, r: 15},      // 길의 끝(폰)
    kid: {fs: 14, lh: 18, wt: 1, em: 0, r: 7},           // 여기에서 더 나오는 공식
    next: {fs: 15, lh: 20, wt: 1, em: 16, r: 8},          // 출발점의 길에서는 나오는 공식이 주인공이라 수식까지
    more: {fs: 14, lh: 18, wt: 1, em: 0, r: 5},          // 접어 둔 공식을 펼치는 자리
  };
  const FGAP = 6, FLINE = 8;                             // 이름과 수식 사이, 나눈 수식의 줄 사이
  function ruler(sizes) {
    const {adv, tex} = sizes, memo = new Map();
    const width = (t, fs, wt) => fs * 1.016 * sum([...t].map(c => (adv[c] || adv['가'])[wt]));      // 작은 글자는 화면에서 조금 넓어진다
    /** 이름을 1~3줄로. 가운뎃점은 앞말에 붙이고, 괄호 안은 되도록 끊지 않는다 */
    function split(name, fs, wt) {
      const W = [];
      for (const w of name.split(' ')) if (/^[·–]$/.test(w) && W.length) W[W.length - 1] += ' ' + w; else W.push(w);
      let depth = 0;
      const inside = W.map(w => { depth += (w.match(/\(/g) || []).length - (w.match(/\)/g) || []).length; return depth > 0; });
      const w = (i, j) => width(W.slice(i, j).join(' '), fs, wt), out = [[width(name, fs, wt), [name]]];
      let two = null, three = null;
      for (let i = 1; i < W.length; i++) {
        const a = Math.max(w(0, i), w(i)), c = a + (inside[i - 1] ? fs : 0);
        if (!two || c < two[2] - .01) two = [a, [W.slice(0, i).join(' '), W.slice(i).join(' ')], c];
        for (let j = i + 1; j < W.length; j++) { const b = Math.max(w(0, i), w(i, j), w(j)); if (!three || b < three[0] - .01) three = [b, [W.slice(0, i).join(' '), W.slice(i, j).join(' '), W.slice(j).join(' ')]]; }
      }
      if (two) out.push(two);
      if (three && three[0] < two[0] - 6) out.push(three);
      return out;
    }
    /** 공식 n 의 글자표를 폭 cap 안에. 들어가지 않으면 가장 좁게 만든 것을 돌려준다(w > cap). tight 면 수식을 .52 배까지 더 줄여서라도 넣는다 */
    function tag(n, st, cap, tight) {
      const key = n.id + '|' + st.fs + '|' + st.em + '|' + st.wt + (tight ? '|t' : '');
      let m = memo.get(key);
      if (!m) memo.set(key, m = {names: split(n.name, st.fs, st.wt), at: new Map()});
      cap = Math.floor(cap);
      if (m.at.has(cap)) return m.at.get(cap);
      const nm = m.names.find(q => q[0] <= cap) || m.names.reduce((a, b) => (b[0] < a[0] ? b : a));
      let w = nm[0], h = nm[1].length * st.lh, f = null;
      if (st.em) {
        const O = tex[n.id].slice(1);
        let em = st.em, o = O.find(q => q[1] * em <= cap);
        if (o !== O[0] && O[0][1] * em * .92 <= cap) { em *= .92; o = O[0]; }      // 조금만 줄이면 한 줄에 들어갈 때
        for (const k of [.92, .84]) if (!o) { em = st.em * k; o = O.find(q => q[1] * em <= cap); }
        if (!o) { o = O.reduce((a, b) => (b[1] < a[1] ? b : a)); if (tight) em = Math.max(st.em * .52, Math.min(em, (cap - .5) / o[1])); }
        const hs = o[2].map(v => Math.ceil(v * em));
        f = {o: o[0], em, w: o[1] * em, hs};
        w = Math.max(w, f.w);
        h += FGAP + sum(hs) + FLINE * (hs.length - 1);
      }
      const out = {w: Math.ceil(w), h, name: nm[1], f, st};
      m.at.set(cap, out);
      return out;
    }
    return {width, tag};
  }

  /* ───────── 이을 것 ───────── */
  /** 다른 공식을 거쳐 가는 길이 있으면 지름길은 뺀다. keep(선) 이 참인 선은 남긴다 */
  function reduce(edges, keep) {
    const out = new Map();
    for (const [a, b] of edges) { if (!out.has(a)) out.set(a, []); out.get(a).push(b); }
    const memo = new Map(), below = a => { if (!memo.has(a)) { const s = new Set(); memo.set(a, s); for (const b of out.get(a) || []) { s.add(b); for (const c of below(b)) s.add(c); } } return memo.get(a); };
    return edges.filter(e => (keep && keep(e)) || !out.get(e[0]).some(k => k !== e[1] && below(k).has(e[1])));
  }

  /** 단원 대신 분야로 묶은 과목: 분야 하나를 단원처럼 놓는다(설명 about 한 문장과 함께) */
  const byField = V => ({...V, by: 'field', bigUnits: [{id: 'fields', name: ''}], units: V.fields.map(f => ({code: f.id, big: 'fields', name: f.name, about: f.about}))});
  /** 단원마다: {code, nodes: [{id, kind, n}], edges: [[from, to]]}. V = pick() 의 결과, D = 모든 과목 */
  function unitNets(V, D) {
    const byId = new Map(D.nodes.map(n => [n.id, n]));
    return V.units.map(u => {
      const own = V.nodes.filter(n => n[V.by || 'unit'] === u.code), here = new Set(own.map(n => n.id)), into = D.edges.filter(e => here.has(e.to)), via = [...new Set(into.map(e => e.from))].filter(id => !here.has(id));
      return {code: u.code, u, edges: reduce(into.map(e => [e.from, e.to])), nodes: [...via.map(id => ({id, kind: 'via', n: byId.get(id)})), ...own.map(n => ({id: n.id, kind: n.role, n}))]};
    });
  }

  /** 공식 하나의 길. far = 고른 공식까지 남은 역 수(고른 공식 0, 나온 공식 −1) */
  function routeNet(D, ix, id) {
    const up = FG.ancestors(ix, id), all = new Set(up).add(id), E = reduce(D.edges.filter(e => all.has(e.to)).map(e => [e.from, e.to]), e => e[1] === id);
    const far = new Map([[id, 0]]), get = k => { if (!far.has(k)) far.set(k, 1 + Math.max(...E.filter(e => e[0] === k).map(e => get(e[1])))); return far.get(k); };
    const direct = new Set(ix.inE.get(id).map(e => e.from)), kids = [...new Set(ix.outE.get(id).map(e => e.to))];
    const nodes = D.nodes.filter(n => all.has(n.id)).map(n => ({id: n.id, n, far: get(n.id), direct: direct.has(n.id), kind: n.id === id ? 'end' : n.role}));
    return {id, nodes, edges: E, kids: D.nodes.filter(n => kids.includes(n.id)).map(n => ({id: n.id, n, far: -1, kind: 'kid'}))};
  }

  /**
   * 엉킨 노선 풀기: 다른 단원에서 온 공식 하나가 여러 곳에 쓰여 선이 자꾸 엇갈리면, 쓰는 곳마다 하나씩 따로 둔다(id 뒤에 ~쓰는 곳).
   * 많이 쓰이는 것부터 하나씩 나누어 보고, 엇갈림이 줄어들 때만 받아들인다
   */
  const baseId = id => id.split('~')[0];
  function loosen(net) {
    const tangle = N => sum(parts(N).map(p => { p.cols = columns(p); return plan(p, {...WIDE, tries: 8}).ord[0].x; }));
    let N = net, x = tangle(N);
    const kids = id => N.edges.filter(e => e[0] === id).map(e => e[1]);
    const vias = net.nodes.filter(n => n.kind === 'via' && kids(n.id).length > 1).sort((a, b) => kids(b.id).length - kids(a.id).length).map(n => n.id);
    for (const id of vias) {
      if (x < 2) break;
      const k = kids(id), M = {...N, nodes: N.nodes.flatMap(n => (n.id === id ? k.map(q => ({...n, id: id + '~' + q})) : [n])), edges: N.edges.map(e => (e[0] === id ? [id + '~' + e[1], e[1]] : e))}, v = tangle(M);
      if (v < x) { N = M; x = v; }
    }
    return N;
  }

  /** 이어진 것끼리 묶는다(데이터 차례) */
  function parts(net) {
    const g = new Map(net.nodes.map(n => [n.id, n.id])), top = a => (g.get(a) === a ? a : top(g.get(a)));
    for (const [a, b] of net.edges) g.set(top(a), top(b));
    const out = new Map();
    for (const n of net.nodes) { const t = top(n.id); if (!out.has(t)) out.set(t, {nodes: [], edges: []}); out.get(t).nodes.push(n); }
    for (const e of net.edges) out.get(top(e[0])).edges.push(e);
    return [...out.values()];
  }

  /* ───────── 왼쪽에서 오른쪽으로 ───────── */
  const WIDE = {
    cap: 205, chan: 46, chanPref: 84, chanMax: 128,      // 글자표의 폭, 칸과 칸 사이(가장 좁게 · 보통 · 가장 넓게)
    gap: 20, line: 8, clear: 7,                          // 글자표 아래 틈, 지나가는 선의 반 폭, 선과 글자 사이
    tries: 48,
  };

  /** 칸: 부모보다 오른쪽. 출발점은 처음 쓰이는 곳 바로 앞으로 당기고, 나머지는 선이 짧아지는 쪽으로 */
  function columns(net) {
    const inn = new Map(net.nodes.map(n => [n.id, []])), out = new Map(net.nodes.map(n => [n.id, []])), col = new Map();
    for (const [a, b] of net.edges) { inn.get(b).push(a); out.get(a).push(b); }
    const get = k => { if (!col.has(k)) col.set(k, 1 + Math.max(-1, ...inn.get(k).map(get))); return col.get(k); };
    net.nodes.forEach(n => get(n.id));
    const lay = net.nodes.map(n => n.id).sort((a, b) => col.get(b) - col.get(a));
    for (let turn = 0; turn < 4; turn++) for (const k of lay) {
      if (!out.get(k).length) continue;
      const lo = 1 + Math.max(-1, ...inn.get(k).map(p => col.get(p))), hi = Math.min(...out.get(k).map(c => col.get(c))) - 1;
      let best = null;
      for (let c = lo; c <= hi; c++) {
        /* 한 공식에서 나온 선들은 한 줄기를 같이 쓰므로 가장 먼 자식까지의 길이만 센다 */
        const v = Math.max(...out.get(k).map(x => col.get(x))) - c + sum(inn.get(k).map(p => Math.max(c, ...out.get(p).filter(x => x !== k).map(x => col.get(x))) - col.get(p)));
        if (!best || v < best[0]) best = [v, c];
      }
      col.set(k, best[1]);
    }
    return {col, inn, out};
  }

  /**
   * 칸마다 위에서 아래로의 차례. 칸을 건너뛰는 선은 사이 칸마다 「지나가는 자리」를 하나씩 차지하고, 한 공식에서 나온 선들은 그 자리를 같이 쓴다.
   * 여러 번 섞어 보고 덜 엉키는 차례 몇 개를 남긴다. 돌려주는 것: {items: id → 자리, segs: [[자리, 다음 칸의 자리]…], ord: [{x: 엇갈림 수, L: 칸마다 자리들}]}
   */
  function plan(net, o) {
    if (net.plan) return net.plan;
    const {col, out} = net.cols, nC = 1 + Math.max(...col.values()), items = new Map(), colI = Array.from({length: nC}, () => []), segs = [];
    for (const n of net.nodes) { const it = {id: n.id, n, c: col.get(n.id), y: 0}; items.set(n.id, it); colI[it.c].push(it); }
    for (const n of net.nodes) {
      const kids = out.get(n.id), a = col.get(n.id), far = Math.max(a, ...kids.map(k => col.get(k)));
      let prev = items.get(n.id);
      for (let c = a + 1; c < far; c++) { const it = {id: n.id + '@' + c, p: n.id, c, up: o.line, down: o.line + 2, y: 0}; items.set(it.id, it); colI[c].push(it); segs.push([prev, it]); prev = it; }
      for (const k of kids) segs.push([col.get(k) === a + 1 ? items.get(n.id) : items.get(n.id + '@' + (col.get(k) - 1)), items.get(k)]);
    }
    for (const it of items.values()) { it.L = []; it.R = []; }
    for (const [a, b] of segs) { a.R.push(b); b.L.push(a); }
    const between = colI.map((_, c) => segs.filter(s => s[0].c === c)), rnd = random(7), rank = L => L.forEach((it, i) => { it.i = i; });
    const crossAt = S => { let t = 0; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if ((S[i][0].i - S[j][0].i) * (S[i][1].i - S[j][1].i) < 0) t++; return t; };
    /* 이웃한 두 자리를 바꾸면 엇갈림이 몇 개 늘어나는가 */
    const swap = (p, q) => { let t = 0; for (const s of ['L', 'R']) for (const a of p[s]) for (const b of q[s]) t += a.i < b.i ? 1 : a.i > b.i ? -1 : 0; return t; };
    /* 이어진 곳이 똑같은 역들은 서로 바꾸어도 엇갈림이 같다. 이런 것들은 배우는 차례대로 */
    const nth = new Map(net.nodes.map((n, i) => [n.id, i])), tidy = I => {
      const G = new Map();
      I.forEach((it, i) => { if (it.p) return; const k = it.L.map(q => q.id).sort().join() + '>' + it.R.map(q => q.id).sort().join(); if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
      for (const at of G.values()) if (at.length > 1) { const L = at.map(i => I[i]).sort((a, b) => nth.get(a.id) - nth.get(b.id)); at.forEach((i, j) => { I[i] = L[j]; }); }
      rank(I);
    };
    const found = new Map(), tries = segs.length < 2 ? 1 : clamp(Math.round(2400 / segs.length), 10, o.tries);
    for (let turn = 0; turn < tries; turn++) {
      const ord = colI.map(I => (turn ? I.map(it => [rnd(), it]).sort((p, q) => p[0] - q[0]).map(p => p[1]) : I.slice()));
      ord.forEach(rank);
      const bary = (c, side) => { const I = ord[c], v = new Map(I.map(it => [it, it[side].length ? sum(it[side].map(q => q.i)) / it[side].length : it.i])); I.sort((p, q) => v.get(p) - v.get(q) || p.i - q.i); rank(I); };
      for (let k = 0; k < 5; k++) { for (let c = 1; c < nC; c++) bary(c, 'L'); for (let c = nC - 2; c >= 0; c--) bary(c, 'R'); }
      for (let again = true, k = 0; again && k < 8; k++) {
        again = false;
        for (let c = 0; c < nC; c++) for (let i = 1; i < ord[c].length; i++) if (swap(ord[c][i - 1], ord[c][i]) < 0) { const I = ord[c]; [I[i - 1], I[i]] = [I[i], I[i - 1]]; rank(I); again = true; }
      }
      ord.forEach(tidy);
      const key = ord.map(I => I.map(it => it.id).join()).join('|');
      if (!found.has(key)) found.set(key, {x: sum(between.map(crossAt)), L: ord});
    }
    const ord = [...found.values()].sort((a, b) => a.x - b.x), few = ord[0].x;
    return net.plan = {items, segs, ord: ord.filter(q => q.x <= few + 2).slice(0, segs.length > 120 ? 4 : 14)};
  }

  /** 가운데값(L1)으로 끌어당기며 차례와 간격을 지킨다. items: [{want: [[y, w]…], y, up, down}] */
  function settle(items) {
    let d = 0, prev = null;
    const B = [];
    const mid = b => {
      const L = b.t.slice().sort((p, q) => p[0] - q[0]), all = sum(L.map(q => q[1]));
      let a = 0;
      for (const [y, w] of L) { a += w; if (a >= all / 2 - 1e-9) return y; }
      return 0;
    };
    for (const it of items) {
      if (prev) d += prev.down + it.up - (it.p && !prev.p ? 9 : 0);        // 지나가는 선은 글자표에 조금 더 가까워도 된다
      prev = it; it.d = d;
      const b = {t: (it.want.length ? it.want : [[it.y, .01]]).map(([y, w]) => [y - d, w]), its: [it]};
      b.v = mid(b); B.push(b);
      while (B.length > 1 && B[B.length - 2].v > B[B.length - 1].v) { const q = B.pop(), p = B[B.length - 1]; p.t.push(...q.t); p.its.push(...q.its); p.v = mid(p); }
    }
    for (const b of B) for (const it of b.its) it.y = b.v + it.d;
  }

  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  /** 굽은 토막 (x1,y1)→(x2,y2) 의 점들. 가로로 떠나 가로로 닿는다 */
  function bend(x1, y1, x2, y2, n) { const q = (x2 - x1) * .52, P = []; for (let i = 0; i <= n; i++) P.push([bez(x1, x1 + q, x2 - q, x2, i / n), bez(y1, y1, y2, y2, i / n)]); return P; }

  /**
   * 노선 하나(이어진 것 하나)를 왼쪽에서 오른쪽으로. tagOf(node, cap) → 글자표.
   * 자리가 넉넉하면 글자표를 넓게 두어 이름과 수식을 덜 나눈다.
   * 돌려주는 것: {w, h, at: {id: {x, y(동그라미 가운데), r, tag, box(글자표)}}, lines: [{a, b, d(SVG 길), pts}], fit}
   */
  function wide(net, W, tagOf, opt) {
    const caps = opt && opt.cap ? [opt.cap] : [250, 225, 205];
    for (const cap of caps) { const L = lay(net, W, tagOf, {...opt, cap}, cap !== caps[caps.length - 1]); if (L) return L; }
  }
  function lay(net, W, tagOf, opt, easy) {
    const o = Object.assign({}, WIDE, opt || {}), {col} = net.cols || (net.cols = columns(net)), nC = 1 + Math.max(...col.values());
    const colN = Array.from({length: nC}, () => []);
    for (const n of net.nodes) colN[col.get(n.id)].push(n);

    /* 1) 칸의 폭: 보기 좋은 폭에서 시작해, 넘치면 가장 넓은 칸부터 좁힌다 */
    const widthAt = (c, cap) => Math.max(...colN[c].map(n => Math.max(n.min || 0, tagOf(n, Math.max(cap, n.cap || 0)).w)));
    const cap = colN.map(N => Math.max(o.cap, ...N.map(n => n.max || 0))), wid = colN.map((_, c) => widthAt(c, cap[c])), stuck = new Set(), room = W - o.chan * (nC - 1);
    if (easy && sum(wid) + 70 * (nC - 1) > W) return null;
    while (sum(wid) > room && stuck.size < nC) {
      let c = -1;
      for (let i = 0; i < nC; i++) if (!stuck.has(i) && (c < 0 || wid[i] > wid[c])) c = i;
      let to = Math.min(cap[c], wid[c]) - 6, w = widthAt(c, to);
      while (w >= wid[c] && to > 50) { to -= 6; w = widthAt(c, to); }
      if (w >= wid[c]) stuck.add(c); else { wid[c] = w; cap[c] = to; }
    }
    const fit = sum(wid) <= room + .5, chan = nC > 1 ? clamp((W - sum(wid)) / (nC - 1), o.chan, o.chanPref) : 0;
    if (!fit && o.quick) return {fit, w: W, h: 1e9, at: {}, lines: []};      // 폭을 넘으면 더 볼 것 없다
    const L = [];
    wid.reduce((x, w, c) => { L[c] = x; return x + w + chan; }, 0);

    /* 2) 차례는 글자표의 크기와 상관없이 한 번만 찾는다 */
    const {items, ord: plans, segs} = plan(net, o);
    for (const n of net.nodes) { const t = tagOf(n, Math.max(cap[col.get(n.id)], n.cap || 0)), it = items.get(n.id); it.t = t; it.up = t.st.r + 6; it.down = t.st.r + 5 + t.h + o.gap; }

    /* 3) 칸 안의 높이: 가장 반듯한 것. 멀리 가는 선일수록 곧게 */
    let best = null;
    for (const {x, L: ord} of plans) {
      for (const I of ord) { let y = 0; for (const it of I) { y += it.up; it.y = y; y += it.down; } for (const it of I) it.y -= y / 2; }
      const pull = (c, sides) => { for (const it of ord[c]) it.want = sides.flatMap(s => it[s].map(q => [q.y, (it.p && q.p ? 5 : it.p || q.p ? 2.5 : 1) / (s === 'R' ? Math.sqrt(it.R.length) : 1)])); settle(ord[c]); };
      for (let k = 0; k < 4; k++) { for (let c = 1; c < nC; c++) pull(c, ['L']); for (let c = nC - 2; c >= 0; c--) pull(c, ['R']); }
      for (let k = 0; k < 6; k++) { for (let c = 0; c < nC; c++) pull(c, ['L', 'R']); for (let c = nC - 1; c >= 0; c--) pull(c, ['L', 'R']); }
      const I = [...items.values()], lo = Math.min(...I.map(it => it.y - it.up)), hi = Math.max(...I.map(it => it.y + it.down)), len = sum(segs.map(([a, b]) => Math.abs(a.y - b.y))), bent = segs.filter(([a, b]) => Math.abs(a.y - b.y) > 1).length;
      const cost = x * 70 + len + (hi - lo) * 1.2 + bent * 14;
      if (!best || cost < best.cost) best = {cost, x, y: new Map(I.map(it => [it, it.y - lo])), h: hi - lo - o.gap + 2};
    }
    for (const [it, y] of best.y) it.y = Math.round(y * 2) / 2;

    /* 4) 글자표와 선 */
    const at = {}, boxes = [];
    for (const it of items.values()) if (it.n) {
      const r = it.t.st.r, x = L[it.c] + r;
      at[it.id] = {x, y: it.y, r, tag: it.t, kind: it.n.kind, box: {x: L[it.c], y: it.y + r + 5, w: it.t.w, h: it.t.h}};
      it.x = x;
      boxes.push({it, x: L[it.c], y: it.y + r + 5, w: it.t.w, h: it.t.h}, {it, ring: 1, x: x - r, y: it.y - r, w: 2 * r, h: 2 * r});
    }
    const R = c => L[c] + wid[c], hits = (P, a, b, near = o.clear) => P.some(([x, y]) => boxes.some(q => !(q.ring && (q.it === a || q.it === b)) && (q.it.c === a.c || q.it.c === b.c) && x > q.x - near && x < q.x + q.w + near && y > q.y - near && y < q.y + q.h + near));
    /* 굽는 곳: 같은 칸에서 떠난 선은 모두 같은 자리에서 끝난다. 떠나는 자리는 정거장마다 하나를 고른다.
       칸 사이에서만 굽으면 가파르므로 글자에 닿지 않는 만큼 일찍 떠나고, 엇갈릴 까닭이 없는 선끼리 꼬이는 자리는 피한다 */
    const shape = new Map();
    for (let c = 0; c < nC - 1; c++) for (const end of [4, -2, -8, -14]) {      // 가파르게 올라와 글자를 스치면 조금 일찍 끝낸다
      const S = segs.filter(s => s[0].c === c && Math.abs(s[0].y - s[1].y) >= .6), x2 = L[c + 1] + end, from = [...new Set(S.map(s => s[0]))], yAt = (s, x1, x) => {
        if (x <= x1) return s[0].y;
        let lo = 0, hi = 1;
        for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (bez(x1, x1 + (x2 - x1) * .52, x2 - (x2 - x1) * .52, x2, m) < x) lo = m; else hi = m; }
        return bez(s[0].y, s[0].y, s[1].y, s[1].y, (lo + hi) / 2);
      };
      const N = 14, options = new Map(), pick = new Map();
      for (const a of from) {
        const mine = S.filter(s => s[0] === a), lo = a.n ? a.x + a.t.st.r + 4 : L[c] + 20, O = [];
        for (let i = 0; i <= 10; i++) {
          const x1 = R(c) - (R(c) - lo) * i / 10;
          if (i && mine.some(s => hits(bend(x1, a.y, x2, s[1].y, 24), a, s[1]))) continue;
          O.push({x1, cost: sum(mine.map(s => Math.abs(x2 - x1 - clamp(Math.abs(a.y - s[1].y) * 1.15 + 40, 60, 210)))), y: mine.map(s => Array.from({length: N}, (_, k) => yAt(s, x1, L[c] + (x2 - L[c]) * (k + 1) / (N + 1))))});
        }
        options.set(a, O); pick.set(a, O.reduce((p, q) => (q.cost < p.cost ? q : p)));
      }
      const ends = new Map(from.map(a => [a, S.filter(s => s[0] === a).map(s => s[1].y)]));
      /* 순서가 그대로인 두 선이 도중에 자리를 바꾸면 꼬인 것이다 */
      const knots = (a, p, b, q) => { let t = 0; ends.get(a).forEach((e, i) => ends.get(b).forEach((f, j) => { const d = a.y - b.y; if (d * (e - f) < 0) return; for (let k = 0; k < N; k++) if ((p.y[i][k] - q.y[j][k]) * d < -4 * Math.abs(d)) { t++; break; } })); return t; };
      for (let turn = 0; turn < 3; turn++) for (const a of from) {
        let best = null;
        for (const o of options.get(a)) { const v = o.cost + 90 * sum(from.map(b => (b === a ? 0 : knots(a, o, b, pick.get(b))))); if (!best || v < best[0] - .01) best = [v, o]; }
        pick.set(a, best[1]);
      }
      for (const s of S) shape.set(s, [pick.get(s[0]).x1, x2]);
      if (!S.some(s => hits(bend(pick.get(s[0]).x1, s[0].y, x2, s[1].y, 60), s[0], s[1], 4))) break;
    }
    const seg = new Map();
    for (const s of segs) { const k = s[0].id + '>' + s[1].id; seg.set(k, s); }
    const lines = net.edges.map(([a, b]) => {
      const A = items.get(a), Z = items.get(b), P = [A];
      for (let c = A.c + 1; c < Z.c; c++) P.push(items.get(a + '@' + c));
      P.push(Z);
      let d = `M${r1(A.x)} ${r1(A.y)}`, y = A.y, pts = [[A.x, A.y]];
      for (let i = 1; i < P.length; i++) {
        const q = shape.get(seg.get(P[i - 1].id + '>' + P[i].id));
        if (!q) { P[i].y = y; continue; }
        const k = (q[1] - q[0]) * .52;
        d += `H${r1(q[0])}C${r1(q[0] + k)} ${r1(y)} ${r1(q[1] - k)} ${r1(P[i].y)} ${r1(q[1])} ${r1(P[i].y)}`;
        pts.push(...bend(q[0], y, q[1], P[i].y, 24));
        y = P[i].y;
      }
      pts.push([Z.x, Z.y]);
      return {a, b, d: d + `H${r1(Z.x)}`, pts};
    });
    return {w: L[nC - 1] + wid[nC - 1], h: best.h, at, lines, fit, cross: best.x, cols: nC};
  }
  const r1 = v => Math.round(v * 10) / 10;

  /* ───────── 위에서 아래로 ───────── */
  const TALL = {pitch: 20, x0: 12, text: 23, gap: 17, turn: 36, row: 44};      // 선과 선 사이, 첫 선의 자리, 마지막 선에서 글자까지, 역 사이 틈, 굽는 높이, 한 역의 가장 낮은 높이(손가락으로 누를 수 있게)

  /** 역의 차례: 부모가 먼저. 동시에 내려가는 선이 적고 짧아지도록 조금씩 옮겨 본다 */
  function queue(net) {
    const ids = net.nodes.map(n => n.id), inn = new Map(ids.map(i => [i, []])), out = new Map(ids.map(i => [i, []]));
    for (const [a, b] of net.edges) { inn.get(b).push(a); out.get(a).push(b); }
    const N = ids.length, long = new Map(), deep = k => { if (!long.has(k)) long.set(k, 1 + Math.max(0, ...inn.get(k).map(deep))); return long.get(k); };
    /* 처음 차례: 끝에서 거슬러 올라가며 긴 가지부터 */
    const first = [], done = new Set(), down = k => { if (done.has(k)) return; done.add(k); [...inn.get(k)].sort((a, b) => deep(b) - deep(a)).forEach(down); first.push(k); };
    ids.filter(k => !out.get(k).length).sort((a, b) => deep(a) - deep(b)).forEach(down);
    const cost = L => {
      const at = new Map(L.map((k, i) => [k, i]));
      const live = new Array(N).fill(0);
      let v = 0;
      for (const k of L) { const O = out.get(k); if (!O.length) continue; const a = at.get(k), e = Math.max(...O.map(c => at.get(c))); v += e - a; for (let i = a + 1; i < e; i++) live[i]++; for (const c of O) v += (at.get(c) - a) * .25; }
      return v + Math.max(...live) * N * .22 + sum(live.map(q => q * q)) * .12;
    };
    const rnd = random(11);
    let best = first, bc = cost(first);
    for (let turn = 0; turn < 3; turn++) {
      let L = (turn ? best : first).slice(), c = cost(L);
      for (let k = 0; k < Math.min(2600, N * 150); k++) {
        const i = Math.floor(rnd() * N), id = L[i], M = L.slice();
        M.splice(i, 1);
        let lo = 0, hi = N - 1;
        M.forEach((q, j) => { if (inn.get(id).includes(q)) lo = Math.max(lo, j + 1); });
        for (let j = M.length - 1; j >= 0; j--) if (out.get(id).includes(M[j])) hi = j;
        if (lo >= hi) continue;
        M.splice(lo + Math.floor(rnd() * (hi - lo + 1)), 0, id);
        const v = cost(M);
        if (v < c || (turn < 2 && rnd() < Math.exp((c - v) / (1.2 * (1 - k / (N * 150)) + .05)) * .5)) { L = M; c = v; if (c < bc - 1e-9) { best = L; bc = c; } }
      }
    }
    return {order: best, inn, out};
  }

  /** 노선 하나를 위에서 아래로. 글자표는 모든 선의 오른쪽에 있다. tagOf(node, cap, tight) */
  function tall(net, W, tagOf, opt) {
    /* 선이 많아 글자 자리가 모자라면 선 사이를 먼저 좁히고, 그래도 모자라면 수식을 줄인다 */
    const small = L => Object.values(L.at).some(s => s.tag.f && s.tag.f.em < s.tag.st.em * .83);
    let L = null;
    for (const pitch of [TALL.pitch, 16, 13]) { L = rails(net, W, tagOf, {...opt, pitch}); if (L.rails < 2 || (L.fit && !small(L))) break; }
    return L;
  }
  function rails(net, W, tagOf, opt) {
    const o = Object.assign({}, TALL, opt || {}), {order, inn, out} = net.queue || (net.queue = queue(net)), pos = new Map(order.map((k, i) => [k, i])), byId = new Map(net.nodes.map(n => [n.id, n]));
    const last = new Map(order.map(k => [k, Math.max(pos.get(k), ...out.get(k).map(c => pos.get(c)))])), track = new Map(), busy = [];      // busy[t] = 그 자리를 쓰는 역
    order.forEach((k, i) => {
      for (let t = 0; t < busy.length; t++) if (busy[t] && last.get(busy[t]) < i) busy[t] = null;
      const mine = inn.get(k).filter(p => last.get(p) === i).map(p => track.get(p));
      let t = mine.length ? Math.min(...mine) : busy.findIndex(q => !q);
      if (t < 0) t = busy.length;
      for (const p of inn.get(k)) if (last.get(p) === i) busy[track.get(p)] = null;
      track.set(k, t); busy[t] = k;
    });
    const wide = Math.max(...track.values()), x0 = Math.max(o.x0, ...order.filter(k => !track.get(k)).map(k => tagOf(byId.get(k), W).st.r)), left = x0 + wide * o.pitch + o.text, at = {};
    let y = 0;
    order.forEach((k, i) => {
      const n = byId.get(k), t = tagOf(n, W - left), r = t.st.r, up = Math.max(r, t.st.lh / 2) + (t.st.em ? 0 : 6);
      y += i ? up : Math.max(r + 1, t.st.lh / 2);
      at[k] = {x: x0 + track.get(k) * o.pitch, y, r, tag: t, kind: n.kind, box: {x: left, y: y - t.st.lh / 2, w: t.w, h: t.h}};
      y += Math.max(r + o.gap, t.h - t.st.lh / 2 + o.gap, o.row - up);
    });
    const prev = k => (pos.get(k) ? at[order[pos.get(k) - 1]].y : 0);
    const lines = net.edges.map(([a, b]) => {
      const A = at[a], B = at[b];
      if (A.x === B.x) return {a, b, d: `M${A.x} ${r1(A.y)}V${r1(B.y)}`, pts: [[A.x, A.y], [B.x, B.y]]};
      const h = Math.min(o.turn + Math.abs(A.x - B.x) * .12, B.y - prev(b) - 13), y0 = B.y - h, q = h * .6, P = [];
      for (let i = 0; i <= 16; i++) P.push([bez(A.x, A.x, B.x, B.x, i / 16), bez(y0, y0 + q, B.y - q, B.y, i / 16)]);
      return {a, b, d: `M${A.x} ${r1(A.y)}V${r1(y0)}C${A.x} ${r1(y0 + q)} ${B.x} ${r1(B.y - q)} ${B.x} ${r1(B.y)}`, pts: [[A.x, A.y], ...P]};
    });
    return {w: Math.max(...order.map(k => left + at[k].tag.w)), h: y, at, lines, fit: order.every(k => left + at[k].tag.w <= W + .5), rails: wide + 1, order};
  }

  /* ───────── 쪽지: 단원들을 폭에 맞춰 ───────── */
  const PAGE = {unitGap: 72, partGap: 56, partGapY: 40, two: 700, wide: 960, col: 44};
  /** 깊은 노선을 가운데 칸에서 둘로. 뒤쪽은 앞쪽의 공식을 갈아타는 역으로 받아 시작한다 */
  function halves(p) {
    const {col} = columns(p), at = Math.ceil((1 + Math.max(...col.values())) / 2), first = new Set(p.nodes.filter(n => col.get(n.id) < at && (n.kind !== 'via' || p.edges.some(e => e[0] === n.id && col.get(e[1]) < at))).map(n => n.id)), rest = p.nodes.filter(n => col.get(n.id) >= at), later = new Set(rest.map(n => n.id)), E = p.edges.filter(e => later.has(e[1])), via = new Set(E.map(e => e[0]).filter(id => !later.has(id)));
    return [{nodes: p.nodes.filter(n => first.has(n.id)), edges: p.edges.filter(e => first.has(e[0]) && first.has(e[1]))}, {nodes: [...p.nodes.filter(n => via.has(n.id)).map(n => ({...n, kind: 'via'})), ...rest], edges: E}].flatMap(parts);
  }
  /** 단원 하나: 이어진 것들을 왼쪽부터 놓고, 넘치면 다음 줄로. 가장 큰 것이 먼저 */
  function block(net, W, tagOf, down) {
    const P = parts(net), L = [];
    if (down) {
      let y = 0, w = 0;
      while (P.length) { const p = P.shift(), q = tall(p, W, tagOf); if (!q.fit && p.nodes.length > 12) { P.unshift(...halves(p)); continue; } L.push({...q, x: 0, y}); y += q.h + 14; w = Math.max(w, q.w); }
      return {w, h: Math.max(0, y - 14), parts: L, fit: L.every(q => q.fit)};
    }
    const big = P.map((p, i) => [p, i]).sort((a, b) => b[0].nodes.length - a[0].nodes.length || a[1] - b[1]).map(q => q[0]);
    /* 큰 것부터, 들어갈 수 있는 가장 위의 자리에 */
    let fit = true;
    while (big.length) {
      const p = big.shift(), q = wide(p, W, tagOf);
      if (!q.fit && p.nodes.length > 8) { big.unshift(...halves(p)); continue; }      // 너무 긴 노선은 둘로 나누어 위아래로
      let best = null;
      for (const x of [0, ...L.map(k => k.x + k.w + PAGE.partGap)]) {
        if (x && x + q.w > W) continue;
        const y = Math.max(0, ...L.filter(k => k.x < x + q.w + PAGE.partGap && x < k.x + k.w + PAGE.partGap).map(k => k.y + k.h + PAGE.partGapY));
        if (!best || y < best.y - 1) best = {x, y};
      }
      L.push({...q, ...best});
      fit = fit && q.fit;
    }
    return {w: Math.max(0, ...L.map(k => k.x + k.w)), h: Math.max(0, ...L.map(k => k.y + k.h)), parts: L, fit};
  }
  /**
   * 과목 하나. W = 글이 놓이는 폭. 돌려주는 것: {down, bigs: [{id, rows: [[{code, x, w, h, parts}]…]}]}
   *   넓은 화면: 왼쪽 → 오른쪽 노선. 작은 단원은 차례대로 한 줄에 나란히
   *   아이패드 세로: 위 → 아래 노선을 두 줄로(rows 대신 cols), 폰: 한 줄로
   */
  function page(V, D, W, R) { const bigs = []; for (const b of steps(V, D, W, R)) if (b) bigs.push(b); return {down: W < PAGE.wide, bigs}; }
  /** page() 를 조금씩: 단원 하나를 놓을 때마다 null, 영역이 다 되면 그 영역을 내놓는다(첫 화면이 멈추지 않게 map.js 가 나누어 부른다) */
  function* steps(V, D, W, R) {
    const down = W < PAGE.wide, small = (n, cap) => R.tag(n.n, STYLE[n.kind], cap, down), large = (n, cap) => R.tag(n.n, STYLE[n.kind].em ? {...STYLE[n.kind], em: 18} : STYLE[n.kind], cap, down), nets = new Map(unitNets(V, D).map(n => [n.code, n]));
    const make = (u, w) => { const N = loosen(nets.get(u.code)), K = block(N, w, large, down); return K.fit ? K : block(N, w, small, down); };
    const head = u => Math.ceil(R.width(u.name, 20, 0)) + 4;
    for (const b of V.bigUnits) {
      const us = V.units.filter(u => u.big === b.id);
      if (down) {
        const n = W >= PAGE.two ? 2 : 1, w = Math.floor((W - PAGE.col * (n - 1)) / n), cols = Array.from({length: n}, () => ({h: 0, units: []}));
        for (const u of us) { const c = cols.reduce((a, q) => (q.h < a.h - .5 ? q : a)), k = make(u, w); c.units.push({code: u.code, u, y: c.h, w, ...{h: k.h, parts: k.parts, fit: k.fit}}); c.h += k.h + (u.about ? 150 : 110); yield null; }
        yield {id: b.id, b, cols};
        continue;
      }
      const made = [];
      for (const u of us) { const k = make(u, W); made.push({code: u.code, u, ...k, w: Math.max(k.w, u.about ? 420 : u.note ? 320 : Math.min(W, head(u)))}); yield null; }
      /* 줄 나누기: 전체 높이가 가장 낮게, 차례는 그대로 */
      const best = [{cost: 0}];
      for (let i = 1; i <= made.length; i++) for (let j = i - 1; j >= 0; j--) {
        const row = made.slice(j, i), w = sum(row.map(q => q.w)) + PAGE.unitGap * (row.length - 1);
        if (w > W && row.length > 1) break;
        const c = best[j].cost + 100 + Math.max(...row.map(q => q.h));
        if (!best[i] || c < best[i].cost - .5) best[i] = {cost: c, j};
      }
      const rows = [];
      for (let i = made.length; i > 0; i = best[i].j) rows.unshift(made.slice(best[i].j, i));
      for (const row of rows) { let x = 0; for (const q of row) { q.x = x; x += q.w + PAGE.unitGap; } }
      yield {id: b.id, b, rows};
    }
  }

  /* ───────── 공식표: 이름과 수식만 ───────── */
  /** 묶음들을 차례대로 n 줄에 고르게 나눈다. 짧은 묶음은 쪼개지 않고, 긴 것은 양쪽에 셋 넘게 남겨 나눈다(뒤쪽은 on = 이어서) */
  function level(G, n, tall) {
    if (n < 2) return [G];
    const HEAD = 40, GAP = 34, all = sum(G.map(g => HEAD + GAP + sum(g.rows.map(tall))));
    for (let cap = Math.ceil(all / n); ; cap += 16) {
      const C = [[]];
      let y = 0, ok = true;
      for (const g of G) for (let i = 0; i < g.rows.length && ok;) {
        const left = g.rows.slice(i), H = left.map(tall), whole = HEAD + sum(H), put = k => { C[C.length - 1].push({id: g.id, name: g.name, on: i > 0, rows: left.slice(0, k)}); i += k; };
        if (y + whole <= cap) { put(left.length); y += whole + GAP; continue; }
        let k = 0, h = y + HEAD;
        while (k < left.length && h + H[k] <= cap) h += H[k++];
        k = Math.min(k, left.length - 3);
        if (k >= 3 && g.rows.length > 7) put(k);
        else if (!y) { ok = false; break; }
        if (C.length === n) { ok = false; break; }
        C.push([]);
        y = 0;
      }
      if (ok) return C;
    }
  }
  /** W = 글이 놓이는 폭, tint = 색 다섯의 이름(전체를 분야 차례로 볼 때. 없으면 단원 차례).
      돌려주는 것 {n 줄 수, gap, nameW, room(수식의 폭), parts: [{id, name, only(묶음이 하나뿐이라 name 이 그 묶음의 이름), cols: [[{id, name, on, rows: [{n, f(수식을 나누는 방법과 크기), long}]}]]}]} */
  function sheet(V, W, R, tint) {
    const n = W >= 1120 ? 3 : W >= 700 ? 2 : 1, gap = 56, w = Math.floor((W - gap * (n - 1)) / n), nameW = Math.round(clamp(w * .36, 116, 168)), room = w - nameW - 40, st = {fs: 16, lh: 22, wt: 1, em: 17.5, r: 0};
    /* 옆 칸에 두면 글자가 너무 작아지는 긴 수식은 이름 아랫줄에 길게(long) */
    const row = q => { const f = R.tag(q, st, room, true).f, long = f.em < 14; return {n: q, long, f: long ? R.tag(q, st, room + nameW + 13, true).f : f}; };
    const tall = r => { const h = sum(r.f.hs) + 8 * (r.f.hs.length - 1), t = R.tag(r.n, {...st, em: 0}, r.long ? w : nameW).h; return 15 + Math.max(31, r.long ? t + 5 + h : Math.max(t, h)); };
    /* 큰 묶음(영역, 전체는 색 다섯)마다 줄을 따로 세운다. 그래야 위에서 아래로 한 번만 읽는다 */
    const group = (id, name, k) => ({id, name, rows: V.nodes.filter(q => q[k] === id).map(row)}), full = L => L.filter(g => g.rows.length);
    const P = tint ? FG.HUES.map(h => ({id: h, name: tint[h], groups: full(V.fields.filter(f => FG.hueOf(f.id) === h).map(f => group(f.id, f.name, 'field')))}))
      : V.bigUnits.map(b => ({id: b.id, name: b.name, groups: full(V.units.filter(u => u.big === b.id).map(u => group(u.code, u.name, 'unit')))}));
    return {n, gap, nameW, room, parts: P.filter(p => p.groups.length).map(p => ({id: p.id, name: tint && p.groups.length < 2 ? p.groups[0].name : p.name, only: !!tint && p.groups.length < 2, cols: level(p.groups, n, tall)}))};
  }

  /* ───────── 길: 공식 하나가 나오기까지 ───────── */
  const ROUTE = {kids: 7, fold: 10, end: 330, wide: 640, note: 118, rich: 4, tall: 620, lots: 66};      // 나오는 공식을 몇 개까지 · 폰에서 조상을 몇 개까지 펼쳐 둘지, 고른 공식의 폭, 「여기에서 이어져요」의 폭, 출발점에서 나오는 공식이 이만큼 이하면 수식까지, 이보다 높은 길은 접는다, 한 번에 펼치는 역의 수
  const grow = (st, g) => ({...st, fs: Math.round(st.fs * g), lh: Math.round(st.lh * g), em: Math.round(st.em * g), r: Math.round(st.r * Math.sqrt(g))});
  const more = (key, name) => ({id: key, n: {id: key + name, name}, far: 0, kind: 'more'});
  /**
   * W × H = 노선을 놓을 자리. o = {open(접은 조상을 펼침), all(나오는 공식을 모두)}
   * 넓으면 왼쪽 → 오른쪽: 조상 → 고른 공식(크게) → 나오는 공식. 자리가 모자라면 멀리 있는 조상부터 수식을 빼고 이름만 둔다
   * 좁으면 위 → 아래: 조상이 많으면 가까운 것만 두고 나머지는 한 역으로 접는다. 나오는 공식은 kids 로 따로 돌려준다
   */
  function route(D, ix, id, W, H, R, o) {
    o = o || {};
    const net = routeNet(D, ix, id), K = net.kids, shown = o.all || K.length <= ROUTE.kids ? K : K.slice(0, ROUTE.kids - 1), rest = K.length - shown.length;
    const kids = (rest ? shown.concat(more('+kids', `그 밖에 ${rest}개 더 보기`)) : shown).map(k => ({...k, min: ROUTE.note})), deep = Math.max(...net.nodes.map(n => n.far));
    const style = (n, d) => (n.kind === 'end' || STYLE[n.kind].em === 0 ? (n.kind === 'kid' && !deep && K.length <= ROUTE.rich ? STYLE.next : STYLE[n.kind]) : n.far <= d || n.direct ? STYLE[n.kind] : n.kind === 'applied' ? STYLE.farther : STYLE.far);
    /** 고른 공식에서 d 역보다 먼 조상을 한 역으로 접는다 */
    const fold = d => {
      const keep = new Set(net.nodes.filter(n => n.far <= d || n.direct).map(n => n.id)), rest = net.nodes.length - keep.size, m = o.open ? more('+far', `더 앞선 공식 ${rest}개 보러 가기`) : more('+up', `앞선 공식 ${rest}개 펼치기`);
      return {nodes: [m, ...net.nodes.filter(n => keep.has(n.id))], edges: net.edges.filter(e => keep.has(e[0]) && keep.has(e[1])).concat([...new Set(net.edges.filter(e => !keep.has(e[0]) && keep.has(e[1])).map(e => e[1]))].map(k => [m.id, k]))};
    };
    if (W >= ROUTE.wide) {
      const N = {nodes: net.nodes.map(n => (n.kind === 'end' ? {...n, max: ROUTE.end, cap: W < 1000 ? 180 : 235} : n)).concat(kids), edges: net.edges.concat(kids.map(k => [id, k.id]))};
      let L = null;
      /* 짧은 길은 글자도 칸 사이도 크게: 폭을 채워 한눈에 읽히게 */
      const span = 1 + deep + (kids.length ? 1 : 0), plain = wide(N, W, (n, cap) => R.tag(n.n, style(n, deep), cap), {cap: 210, quick: true}), room = Math.max(H, Math.min(ROUTE.tall, plain.h + 20));
      if (plain.fit) for (const g of [1.45, 1.35, 1.25, 1.15, 1.06]) {
        const big = n => (n.kind === 'end' ? grow(STYLE.end, Math.sqrt(g)) : n.kind === 'kid' || n.kind === 'more' ? (deep ? style(n, deep) : grow(style(n, deep), Math.min(g, 1.2))) : grow(style(n, deep), g));
        const M = wide(N, W, (n, cap) => R.tag(n.n, big(n), cap), {chanPref: span < 4 ? 300 : 200, chan: 46 + 20 * g, cap: 210, quick: true});
        if (M.fit && M.h <= room && Object.values(M.at).every(q => q.tag.name.length < 3 && (!q.tag.f || q.tag.f.em > q.tag.st.em * .9))) { L = M; break; }
      }
      if (!L) for (let d = Math.max(1, deep); d >= 1; d--) {
        L = wide(N, W, (n, cap) => R.tag(n.n, style(n, d), cap), {chanPref: deep ? 96 : 150, chan: deep > 6 ? 32 : 44, cap: deep < 4 ? 0 : d > 1 ? 190 : 170, quick: true});
        /* 수식이 작아져야만 들어가면 차라리 이름만 둔다 */
        if (L.fit && L.h <= H && !(d > 1 && Object.values(L.at).some(q => q.tag.f && q.tag.f.em < q.tag.st.em * .9))) break;
      }
      /* 화면에 담기지 않는 긴 길: 먼 조상은 접어 둔다. 펼치면 다 보이고, 폭을 넘으면 옆으로 넘겨 본다 */
      const long = L => Object.values(L.at).filter(q => q.tag.name.length > 2).length, good = L => L.fit && L.h <= ROUTE.tall && !long(L), cost = L => (L.fit ? L.h + 150 * long(L) : 1e9);
      if (!o.open) for (let d = Math.min(deep - 1, Math.floor(W / 140)); d >= 1 && !good(L); d--) {
        const F = fold(d), M = wide({nodes: F.nodes.map(n => (n.kind === 'end' ? {...n, max: ROUTE.end, cap: W < 1000 ? 180 : 235} : n)).concat(kids), edges: F.edges.concat(kids.map(k => [id, k.id]))}, W, (n, cap) => R.tag(n.n, style(n, 1), cap), {chanPref: 96, chan: 32, cap: 170, quick: true});
        if (cost(M) < cost(L)) L = M;
      }
      if (L.fit) {
        /* 나오는 공식들 위에 붙는 한마디의 자리 */
        const first = kids.length ? L.at[kids.map(k => k.id).reduce((a, b) => (L.at[b].y < L.at[a].y ? b : a))] : null, y = first ? first.y - first.r - 32 : 0, up = Math.max(0, -y);
        return {...L, net, down: false, note: first ? {x: first.box.x, y: y + up} : null, up};
      }
    }
    let N = net;
    if (!o.open && net.nodes.length - 1 > ROUTE.fold) {
      /* 가까운 조상부터 펼쳐 둘 만큼 */
      let d = 1;
      while (net.nodes.filter(n => n.far <= d + 1 || n.direct).length - 1 <= ROUTE.fold) d++;
      N = fold(d);
    }
    const st = n => (n.kind === 'end' ? STYLE.ending : style(n, 1)), tg = (n, cap) => R.tag(n.n, st(n), cap, true);
    const lots = N => N.nodes.length > ROUTE.lots;
    let T = lots(N) ? {fit: false} : tall(N, W, tg);
    /* 선이 아주 많은 길: 폭에 들어갈 만큼만 펼치고, 더 앞은 그 공식의 길로 이어 준다(deeper) */
    let deeper = null;
    for (let d = deep - 1; !T.fit && d >= 1; d--) {
      const F = fold(d);
      if (lots(F) && d > 1) continue;
      const M = tall(F, W, tg);
      if (!M.fit) continue;
      T = M;
      deeper = F.edges.filter(e => e[0][0] === '+').map(e => [FG.ancestors(ix, e[1]).size, e[1]]).reduce((a, b) => (b[0] > a[0] ? b : a))[1];
    }
    if (!T.at) T = tall(N, W, tg);
    const k = kids.length ? tall({nodes: [{...net.nodes.find(n => n.id === id), kind: 'self'}, ...kids], edges: kids.map(q => [id, q.id])}, W, (n, cap) => R.tag(n.n, n.kind === 'self' ? STYLE.far : STYLE[n.kind], cap, true)) : null;
    return {...T, net, kids: k, down: true, deeper};
  }

  const api = {pieces, ruler, STYLE, reduce, byField, unitNets, loosen, baseId, routeNet, parts, columns, wide, tall, page, steps, sheet, route, settle};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FormulaNets = api;
})(typeof self !== 'undefined' ? self : this);
