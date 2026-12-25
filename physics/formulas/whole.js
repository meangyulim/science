/* 공식 지도 「전체」: 모든 과목의 공식을 하나로 이은 노선도의 배치(순수 함수). build-glyphs.cjs 가 미리 돌려 whole.json 에 적어 두고, 화면(plane.js)은 그 자리만 읽는다.
     칸(왼쪽 → 오른쪽) = 유도의 깊이. 공식은 언제나 부모보다 오른쪽 칸에 있다
     띠(위 → 아래)     = 분야. 이어진 분야끼리 가깝게 놓는다
     선                = 자기 띠 안에서 옆으로 가다가, 자식이 있는 칸 바로 앞의 「세로 길」에서 꺾어 그 띠로 간다. 세로 길마다 줄을 나누어 선끼리 겹치지 않는다
   글자는 칸 안에만 있고 세로 선은 칸과 칸 사이에만 있으므로, 선이 글자를 지나가지 않는다 */
(function (root) {
  'use strict';
  const FN = root.FormulaNets || (typeof require === 'function' ? require('./nets.js') : null);
  const FG = root.FormulaGraph || (typeof require === 'function' ? require('./formulas-graph.js') : null);
  const sum = a => a.reduce((x, y) => x + y, 0);
  const random = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const O = {
    fs: 15, lh: 19, em: 17, cap: 196, capF: 250,                 // 이름과 수식의 크기, 이름과 수식의 폭
    r: {basis: 11, derived: 11, applied: 8}, gapY: 24, line: 9,  // 동그라미, 역 아래 틈, 지나가는 선의 반 폭
    side: 30, track: 15,                                         // 세로 길의 양옆 틈, 줄과 줄 사이
    left: 90, head: 64, foot: 14, gap: 16,                       // 왼쪽 틈, 띠의 위(이름 자리) · 아래 틈, 띠와 띠 사이
    bend: 20,                                                    // 굽는 곳에서 이만큼 안쪽은 「건너는 곳」으로 치지 않는다
  };

  /** 글자표: 이름은 1~3줄, 수식은 한 덩어리(폭을 넘으면 줄인다) */
  function tagger(R, sizes) {
    const memo = new Map();
    return n => {
      if (memo.has(n.id)) return memo.get(n.id);
      const st = {fs: O.fs, lh: O.lh, wt: 0, em: 0, r: O.r[n.role]}, t = R.tag(n, st, O.cap), f = sizes.tex[n.id][1], em = Math.min(O.em, O.capF / f[1]), fh = f[2][0] * em, h = t.name.length * O.lh + 6 + fh;
      const out = {name: t.name, w: Math.ceil(Math.max(t.w, f[1] * em)), h: Math.ceil(h), em: Math.round(em * 100) / 100, r: O.r[n.role]};
      memo.set(n.id, out);
      return out;
    };
  }

  /** 띠의 차례: 색(역학 · 열 · 전자기 · 파동 · 현대)이 같은 분야는 붙여 두고, 그 안에서 많이 이어진 분야끼리 가깝게. 역학이 맨 위, 그 가운데서도 「물체의 운동」이 처음이다. 고교 공식의 선만 보고 정하므로 임용을 켜도 그대로다 */
  const {HUES, hueOf} = FG;
  function order(D) {
    const F = D.fields, at = new Map(F.map((f, i) => [f.id, i])), by = new Map(D.nodes.map(n => [n.id, n])), w = F.map(() => F.map(() => 0));
    for (const e of D.edges) { const a = by.get(e.from), b = by.get(e.to); if (a.ext || b.ext || a.field === b.field) continue; const i = at.get(a.field), j = at.get(b.field); w[i][j]++; w[j][i]++; }
    const cost = P => { let t = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) t += w[P[i]][P[j]] * (j - i); return t; };
    const perms = L => (L.length < 2 ? [L] : L.flatMap((x, i) => perms([...L.slice(0, i), ...L.slice(i + 1)]).map(q => [x, ...q])));
    const G = HUES.map(h => F.map((f, i) => i).filter(i => hueOf(F[i].id) === h));
    let best = null;
    for (const gs of perms([1, 2, 3, 4])) {
      let Q = [G[0], ...gs.map(i => G[i])], c = cost(Q.flat());
      for (let again = true; again;) { again = false; Q.forEach((L, i) => { for (const M of perms(L)) { const T = Q.map((q, j) => (j === i ? M : q)), v = cost(T.flat()); if (v < c && T[0][0] === 0) { Q = T; c = v; again = true; } } }); }
      if (!best || c < best[0]) best = [c, Q.flat()];
    }
    return best[1].map(i => F[i].id);
  }

  /** 칸: 부모보다 오른쪽이면서, 띠마다 칸이 고르게 차고 선이 짧아지게(담금질) */
  function columns(D, E, C, tag, bandOf) {
    const id = D.nodes.map(n => n.id), ix = new Map(id.map((k, i) => [k, i])), inn = id.map(() => []), out = id.map(() => []);
    for (const [a, b] of E) { inn[ix.get(b)].push(ix.get(a)); out[ix.get(a)].push(ix.get(b)); }
    const col = id.map(() => -1), get = i => { if (col[i] < 0) col[i] = 1 + Math.max(-1, ...inn[i].map(get)); return col[i]; };
    id.forEach((_, i) => get(i));
    const B = D.fields.length, h = D.nodes.map(n => { const t = tag(n); return 2 * t.r + 5 + t.h + O.gapY; }), band = D.nodes.map(n => bandOf.get(n.field)), occ = Array.from({length: B}, () => new Float64Array(C));
    const far = i => out[i].reduce((m, k) => Math.max(m, col[k]), col[i]);
    const put = (i, s) => { const q = occ[band[i]], z = far(i); q[col[i]] += s * h[i]; for (let c = col[i] + 1; c < z; c++) q[c] += s * 2 * O.line; };
    const high = b => { let m = 0, s = 0; for (const v of occ[b]) { if (v > m) m = v; s += v * v; } return m + s / 9000; };
    const lone = i => (out[i].length ? 0 : inn[i].length ? 0 : col[i] * 60) + col[i] * 5;            // 혼자인 공식은 왼쪽 끝에, 나머지도 되도록 왼쪽에
    const long = i => { const l = far(i) - col[i]; return l > 1 ? (l - 1) * 60 + (l > 3 ? (l - 3) * 40 : 0) : 0; };
    id.forEach((_, i) => put(i, 1));
    const rnd = random(5), N = id.length * 900;
    let H = Array.from({length: B}, (_, b) => high(b));
    for (let k = 0; k < N; k++) {
      const i = Math.floor(rnd() * id.length), lo = 1 + Math.max(-1, ...inn[i].map(p => col[p])), hi = Math.min(C, ...out[i].map(c => col[c])) - 1;
      if (hi <= lo) continue;
      const to = lo + Math.floor(rnd() * (hi - lo + 1)), was = col[i];
      if (to === was) continue;
      const T = [i, ...inn[i]], bs = [...new Set(T.map(j => band[j]))], before = sum(bs.map(b => H[b])) + sum(T.map(long)) + lone(i);
      T.forEach(j => put(j, -1));
      col[i] = to;
      T.forEach(j => put(j, 1));
      const nh = bs.map(high), d = sum(nh) + sum(T.map(long)) + lone(i) - before;
      if (d <= 0 || rnd() < Math.exp(-d / (90 * (1 - k / N) + .5))) bs.forEach((b, j) => { H[b] = nh[j]; });
      else { T.forEach(j => put(j, -1)); col[i] = was; T.forEach(j => put(j, 1)); }
    }
    return new Map(id.map((k, i) => [k, col[i]]));
  }

  /** 띠 하나: 칸마다 위아래 차례와 높이. 다른 띠로 가는 선은 위 끝(−) · 아래 끝(+)으로 나가는 것으로 본다 */
  function band(items, colI, C) {
    const rank = L => L.forEach((it, i) => { it.i = i; }), pos = q => (q === 'T' ? -1 : q === 'B' ? 1e3 : q.i);
    const segs = Array.from({length: C}, () => []);
    for (const it of items) for (const q of it.R) segs[it.c].push([it, q]);
    for (const it of items) for (const q of it.L) if (typeof q === 'string' && it.c) segs[it.c - 1].push([q, it]);
    const crossAt = S => { let t = 0; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if ((pos(S[i][0]) - pos(S[j][0])) * (pos(S[i][1]) - pos(S[j][1])) < 0) t++; return t; };
    const swap = (p, q) => { let t = 0; for (const s of ['L', 'R']) for (const a of p[s]) for (const b of q[s]) t += Math.sign(pos(b) - pos(a)); return t; };
    const nth = new Map(items.map((it, i) => [it, i])), rnd = random(7), found = new Map();
    for (let turn = 0; turn < 160; turn++) {
      const ord = colI.map(I => (turn ? I.map(it => [rnd(), it]).sort((p, q) => p[0] - q[0]).map(p => p[1]) : I.slice()));
      ord.forEach(rank);
      const bary = (c, s) => { const I = ord[c], n = I.length, m = q => (q === 'T' ? -1 : q === 'B' ? 12 : q.i), v = new Map(I.map(it => [it, it[s].length ? sum(it[s].map(m)) / it[s].length : it.i])); I.sort((p, q) => v.get(p) - v.get(q) || p.i - q.i); rank(I); return n; };
      for (let k = 0; k < 5; k++) { for (let c = 1; c < C; c++) bary(c, 'L'); for (let c = C - 2; c >= 0; c--) bary(c, 'R'); }
      for (let again = true, k = 0; again && k < 8; k++) {
        again = false;
        for (let c = 0; c < C; c++) for (let i = 1; i < ord[c].length; i++) if (swap(ord[c][i - 1], ord[c][i]) < 0) { const I = ord[c]; [I[i - 1], I[i]] = [I[i], I[i - 1]]; rank(I); again = true; }
      }
      const key = ord.map(I => I.map(it => nth.get(it)).join()).join('|');
      if (!found.has(key)) found.set(key, {x: sum(segs.map(crossAt)), L: ord});
    }
    const all = [...found.values()].sort((a, b) => a.x - b.x), few = all[0].x;
    let best = null;
    for (const {x, L: ord} of all.filter(q => q.x <= few + 2).slice(0, 30)) {
      for (const I of ord) { let y = 0; for (const it of I) { it.y = y + it.up; y = it.y + it.down; } }
      const pull = (c, sides) => { for (const it of ord[c]) it.want = sides.flatMap(s => it[s].filter(q => typeof q !== 'string').map(q => [q.y, (it.p && q.p ? 6 : it.p || q.p ? 3 : 1) / (s === 'R' ? Math.sqrt(it.R.length) : 1)])); FN.settle(ord[c]); };
      for (let k = 0; k < 4; k++) { for (let c = 1; c < C; c++) pull(c, ['L']); for (let c = C - 2; c >= 0; c--) pull(c, ['R']); }
      for (let k = 0; k < 6; k++) { for (let c = 0; c < C; c++) pull(c, ['L', 'R']); for (let c = C - 1; c >= 0; c--) pull(c, ['L', 'R']); }
      const lo = Math.min(...items.map(it => it.y - it.up)), hi = Math.max(...items.map(it => it.y + it.down)), E = items.flatMap(it => it.R.filter(q => typeof q !== 'string').map(q => Math.abs(it.y - q.y)));
      const cost = x * 60 + sum(E) * .6 + E.filter(v => v > 1).length * 12 + (hi - lo) * 2.2;
      if (!best || cost < best.cost) best = {cost, h: hi - lo, y: new Map(items.map(it => [it, it.y - lo]))};
    }
    for (const [it, y] of best.y) it.y = Math.round(y);
    return best.h;
  }

  /** 세로 길 하나: 선마다 줄 번호. nets = [{y0, ys}] (왼쪽에서 들어오는 높이, 오른쪽으로 나가는 높이들) */
  function tracks(nets, seed) {
    if (!nets.length) return 0;
    for (const n of nets) { const Y = [n.y0, ...n.ys]; n.a = Math.min(...Y); n.b = Math.max(...Y); }
    const inside = (y, n) => y > n.a - 6 && y < n.b + 6, near = (p, q) => p.a < q.b + 30 && q.a < p.b + 30;
    const pair = (p, q) => {      // p 와 q 를 이 줄에 두었을 때의 값
      let v = 0;
      if (p.t === q.t) return near(p, q) ? 1e4 : 0;
      const [l, r] = p.t < q.t ? [p, q] : [q, p];
      for (const y of l.ys) { if (inside(y, r) && !r.ys.some(z => Math.abs(z - y) < 1)) v += 10; if (Math.abs(y - r.y0) < 12) v += 900; for (const z of r.ys) if (z !== y && Math.abs(z - y) < 12) v += 40; }      // 왼쪽 줄이 오른쪽으로 나가며 r 을 건넌다
      if (inside(r.y0, l) && Math.abs(r.y0 - l.y0) > 1) v += 10;                                                                                                              // r 이 들어오며 l 을 건넌다
      return v;
    };
    const total = () => { let t = 0; for (let i = 0; i < nets.length; i++) for (let j = i + 1; j < nets.length; j++) t += pair(nets[i], nets[j]); return t; };
    const Y = nets.flatMap(n => [n.a, n.b]);
    let T = Math.max(...Y.map(y => nets.filter(n => y >= n.a && y <= n.b).length));
    for (;; T++) {
      let best = null;
      for (let turn = 0; turn < 8; turn++) {
        const rnd = random(seed * 31 + turn + 1);
        nets.forEach(n => { n.t = Math.floor(rnd() * T); });
        let c = total();
        for (let k = 0, N = nets.length * 260; k < N; k++) {
          const n = nets[Math.floor(rnd() * nets.length)], m = rnd() < .5 ? null : nets[Math.floor(rnd() * nets.length)], was = n.t;
          if (m === n) continue;
          const mt = m ? m.t : 0, now = () => { let v = m ? pair(n, m) : 0; for (const q of nets) if (q !== n && q !== m) v += pair(n, q) + (m ? pair(m, q) : 0); return v; }, a = now();
          if (m) { n.t = mt; m.t = was; } else n.t = Math.floor(rnd() * T);
          const b = now();
          if (b <= a || rnd() < Math.exp((a - b) / (12 * (1 - k / N) + .1))) c += b - a; else { n.t = was; if (m) m.t = mt; }
        }
        c = total();
        if (!best || c < best[0]) best = [c, nets.map(n => n.t)];
      }
      if (best[0] < 1e4 || T > 40) { nets.forEach((n, i) => { n.t = best[1][i]; }); const used = [...new Set(nets.map(n => n.t))].sort((a, b) => a - b); nets.forEach(n => { n.t = used.indexOf(n.t); }); return used.length; }
    }
  }

  /**
   * D = 합친 데이터, sizes = sizes.json. 돌려주는 것
   * {w, h, bands: [{id, y, h}], at: {id: {x, y, r, w, h, em, name, big}}, lines: [{a, b, far(다른 분야로 가는가), p: [x, y, x, y, …](꺾이는 점: 옆으로 x 까지, 위아래로 y 까지를 번갈아)}]}
   */
  function layout(D, sizes, C) {
    const R = FN.ruler(sizes), tag = tagger(R, sizes), names = order(D), bandOf = new Map(names.map((k, i) => [k, i])), by = new Map(D.nodes.map(n => [n.id, n]));
    const E = FN.reduce(D.edges.map(e => [e.from, e.to])), col = columns(D, E, C, tag, bandOf), out = new Map(D.nodes.map(n => [n.id, []]));
    for (const [a, b] of E) out.get(a).push(b);
    const items = new Map(), bandI = names.map(() => []);
    for (const n of D.nodes) { const t = tag(n), it = {id: n.id, n, c: col.get(n.id), b: bandOf.get(n.field), up: t.r + 6, down: t.r + 5 + t.h + O.gapY, L: [], R: [], y: 0}; items.set(n.id, it); bandI[it.b].push(it); }
    for (const n of D.nodes) {
      const s = items.get(n.id), K = out.get(n.id), far = Math.max(s.c, ...K.map(k => col.get(k)));
      let prev = s;
      const chain = [s];
      for (let c = s.c + 1; c < far; c++) { const it = {id: n.id + '@' + c, p: n.id, c, b: s.b, up: O.line, down: O.line, L: [prev], R: [], y: 0}; prev.R.push(it); items.set(it.id, it); bandI[s.b].push(it); chain.push(it); prev = it; }
      for (const k of K) { const q = items.get(k), p = chain[q.c - 1 - s.c]; if (q.b === s.b) { p.R.push(q); q.L.push(p); } else { p.R.push(q.b < s.b ? 'T' : 'B'); q.L.push(s.b < q.b ? 'T' : 'B'); } }
    }
    let y = 0;
    const bands = names.map((id, b) => {
      const I = bandI[b], h = I.length ? band(I, Array.from({length: C}, (_, c) => I.filter(it => it.c === c)), C) : 0, top = y;
      for (const it of I) it.y += top + O.head;
      y += O.head + h - O.gapY + O.foot + O.gap;
      return {id, y: top, h: y - O.gap - top};
    });
    /* 칸의 폭과 세로 길 */
    const cols = 1 + Math.max(...col.values()), wid = Array.from({length: cols}, (_, c) => Math.max(60, ...D.nodes.filter(n => col.get(n.id) === c).map(n => tag(n).w))), X = [O.left], shaft = [];
    for (let c = 0; c < cols - 1; c++) {
      const nets = [];
      for (const n of D.nodes) {
        const s = items.get(n.id), p = c === s.c ? s : items.get(n.id + '@' + c);
        if (!p || c < s.c) continue;
        const next = items.get(n.id + '@' + (c + 1)), ends = [...(next ? [next.y] : []), ...out.get(n.id).filter(k => col.get(k) === c + 1).map(k => items.get(k).y)], ys = [...new Set(ends)].filter(v => Math.abs(v - p.y) > .5);
        if (ys.length) nets.push({id: n.id, y0: p.y, ys});
      }
      const T = tracks(nets, c + 1);
      shaft.push(new Map(nets.map(n => [n.id, X[c] + wid[c] + O.side + n.t * O.track])));
      X.push(X[c] + wid[c] + 2 * O.side + Math.max(0, T - 1) * O.track);
    }
    const at = {}, lines = [];
    for (const n of D.nodes) { const it = items.get(n.id), t = tag(n); at[n.id] = {x: X[it.c] + 11, y: it.y, r: t.r, w: t.w, h: t.h, em: t.em, name: t.name, big: grown(R, n, t, wid[it.c])}; }
    for (const [a, b] of E) {
      const s = items.get(a), q = items.get(b), p = [];
      let v = s.y;
      for (let c = s.c; c < q.c; c++) { const to = c + 1 === q.c ? q.y : items.get(a + '@' + (c + 1)).y; if (Math.abs(to - v) > .5) { p.push(shaft[c].get(a), to); v = to; } }
      lines.push({a, b, far: s.b !== q.b, p});
    }
    return {w: X[X.length - 1] + wid[X.length - 1] + 60, h: y - O.gap, bands, at, lines};
  }
  /** 조금 멀리서는 수식 대신 이름을 크게 쓴다. 이름과 수식이 있던 자리에 들어가는 가장 큰 글자 → {fs, name} */
  function grown(R, n, t, w) {
    for (const fs of [27, 25, 23, 21, 19, 17]) { const lh = Math.round(fs * 1.22), q = R.tag(n, {fs, lh, wt: 0, em: 0, r: t.r}, w); if (q.name.length * lh <= t.h + 6 && q.w <= w + 2) return {fs, name: q.name}; }
    return {fs: O.fs, name: t.name};
  }

  /* ── whole.json: 자리를 짧게 적고 다시 푼다 ── */
  const cuts = (name, L) => { const out = []; let i = 0; for (const l of L.slice(0, -1)) { i = name.indexOf(l, i) + l.length; while (name[i] === ' ') i++; out.push(i); } return out; };
  const slices = (name, C) => [0, ...C].map((i, k) => name.slice(i, C[k]).trim());
  /** 배치 → 적어 둘 모양. nodes {id: [x, y, w, h, 수식 크기, 이름을 나누는 자리, 큰 글자, 큰 글자일 때 나누는 자리]}, lines [부모 번호, 자식 번호, 다른 분야로 가면 1, 꺾이는 점…] */
  function pack(D, L) {
    const i = new Map(D.nodes.map((n, k) => [n.id, k]));
    return {w: L.w, h: L.h, bands: L.bands.map(b => [b.id, b.y, b.h]), nodes: Object.fromEntries(D.nodes.map(n => { const a = L.at[n.id]; return [n.id, [a.x, a.y, a.w, a.h, a.em, cuts(n.name, a.name), a.big.fs, cuts(n.name, a.big.name)]]; })), lines: L.lines.map(l => [i.get(l.a), i.get(l.b), +l.far, ...l.p])};
  }
  function unpack(D, J) {
    const id = Object.keys(J.nodes), by = new Map(D.nodes.map(n => [n.id, n]));
    return {w: J.w, h: J.h, bands: J.bands.map(([id, y, h]) => ({id, y, h})), at: Object.fromEntries(id.map(k => { const [x, y, w, h, em, c, fs, d] = J.nodes[k], n = by.get(k); return [k, {x, y, w, h, em, r: O.r[n.role], name: slices(n.name, c), big: {fs, name: slices(n.name, d)}}]; })), lines: J.lines.map(([a, b, far, ...p]) => ({a: id[a], b: id[b], far: !!far, p}))};
  }
  /** 선 → 지나는 점들 [[x, y], …] */
  function points(L, l) {
    const a = L.at[l.a], b = L.at[l.b], P = [[a.x, a.y]];
    let y = a.y;
    for (let i = 0; i < l.p.length; i += 2) { P.push([l.p[i], y]); y = l.p[i + 1]; P.push([l.p[i], y]); }
    P.push([b.x, y]);
    return P;
  }
  /** 세로 선이 다른 공식의 가로 선을 곧게 건너는 곳 [{x, y, a(세로 선이 나온 공식), far(다른 분야로 가는 선인가)}] */
  function crossings(L) {
    const V = new Map(), H = new Map(), out = [];
    for (const l of L.lines) { const P = points(L, l); for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]]; if (p[0] === q[0]) V.set([l.a, p[0], p[1], q[1], l.far].join(), {a: l.a, far: l.far, x: p[0], lo: Math.min(p[1], q[1]), hi: Math.max(p[1], q[1])}); else { const k = [l.a, p[1], p[0]].join(), h = H.get(k); if (!h || h.hi < q[0]) H.set(k, {a: l.a, y: p[1], lo: p[0], hi: q[0]}); } } }
    const seen = new Map();
    for (const v of V.values()) for (const h of H.values()) if (v.a !== h.a && v.x > h.lo + O.bend && v.x < h.hi - O.bend && h.y > v.lo + O.bend && h.y < v.hi - O.bend) { const k = v.x + ',' + h.y, was = seen.get(k); if (was) was.far = was.far && v.far; else { const c = {x: v.x, y: h.y, a: v.a, far: v.far}; seen.set(k, c); out.push(c); } }
    return out;
  }

  const api = {O, COLS: 16, hueOf, order, layout, pack, unpack, points, crossings};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FormulaWhole = api;
})(typeof self !== 'undefined' ? self : this);
