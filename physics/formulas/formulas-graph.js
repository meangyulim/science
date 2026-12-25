/* 공식 지도 — 그래프 계산(순수 함수). 화면(map.js · paint.js), 첫 화면 입구, 테스트(tests/formulas-*.test.cjs)가 같이 쓴다.
   데이터
     compose(data/formulas.json, data/formulas-exam.json 또는 null)  2022 개정 네 과목 + (임용 키를 켜면) 임용 물리. 임용 공식에는 ext: true 가 붙는다
     pick(합친 것, 과목 id)  과목 하나만. 다른 과목에서 들어오는 선은 inherit 에 따로 담는다
   배치
     pageLayout()  과목 하나 · 단원별: 화면 폭에 맞춰 영역 → 성취기준 상자를 위아래로 늘어놓는다. 상자 밖에서 온 공식은 상자 맨 위에 작은 이름표(refs)로
     layout()      전체 · 단원별: 과목 = 세로 줄 → 영역 = 가로 띠(같은 번호끼리 같은 높이) → 성취기준 = 상자 → 상자 안에서 유도 깊이대로
     fieldLayout() 분야별: 분야 = 세로 레인. 위에서 아래로 출발점 띠 · 유도 · 응용. 전체를 볼 때는 그 아래에 고급 물리학 칸, 임용 칸. 임용 키를 켜도 다른 공식의 자리는 바뀌지 않는다
     sheetLayout() 공식표: 화면 폭에 맞춰 차례로 늘어놓는다(위아래로만 넘긴다)
     chainLayout() 한 공식의 뿌리(출발점까지)와 바로 이어지는 공식만 모은다 */
(function (root) {
  'use strict';

  const G = {
    cardGapX: 24, rowGapY: 58, maxRowW: 840, rowH: 130,
    unitPadTop: 86, unitPadX: 30, unitPadBottom: 36, unitGap: 44, shelfW: 2760,
    bigPadTop: 150, bigPadX: 40, bigPadBottom: 40, bigGap: 130,
    subjTop: 170, subjGap: 220,
  };

  /** 임용 키: 꺼짐(exam 없음) = 2022 개정 네 과목 / 켜짐 = 임용 물리까지 */
  function compose(data, exam) {
    if (!exam) return data;
    return Object.assign({}, data, {
      subjects: data.subjects.concat(exam.subjects), bigUnits: data.bigUnits.concat(exam.bigUnits), units: data.units.concat(exam.units),
      nodes: data.nodes.concat(exam.nodes.map(n => Object.assign({ext: true, level: 'exam'}, n))),
      edges: data.edges.concat(exam.edges),
    });
  }

  /** 여러 과목을 섞어 볼 때의 층: 0 고교 세 과목 · 1 고급 물리학(subjects[].adv) · 2 임용(ext). 과목 하나만 보면 모두 0. 층이 높은 공식은 낮은 층의 공식에만 기댄다 */
  function layerOf(data) {
    const adv = new Set(data.subjects.filter(s => s.adv).map(s => s.id)), bs = new Set(data.bigUnits.filter(b => adv.has(b.subject)).map(b => b.id)), us = new Set(data.units.filter(u => bs.has(u.big)).map(u => u.code));
    return data.subjects.length < 2 ? n => n.ext ? 2 : 0 : n => n.ext ? 2 : us.has(n.unit) ? 1 : 0;
  }

  /** 과목 하나(sid)만 뽑는다. edges = 과목 안의 선, inherit = 다른 과목의 공식에서 이 과목으로 들어오는 선 */
  function pick(data, sid) {
    const bigUnits = data.bigUnits.filter(b => b.subject === sid), bs = new Set(bigUnits.map(b => b.id));
    const units = data.units.filter(u => bs.has(u.big)), us = new Set(units.map(u => u.code));
    const nodes = data.nodes.filter(n => us.has(n.unit)).map(n => n.ext ? Object.assign({}, n, {ext: false}) : n), ok = new Set(nodes.map(n => n.id));
    const fs = new Set(nodes.map(n => n.field)), fields = data.fields.filter(f => fs.has(f.id)), gs = new Set(fields.map(f => f.group));
    return Object.assign({}, data, {subjects: data.subjects.filter(q => q.id === sid), bigUnits, units, nodes, fields, fieldGroups: data.fieldGroups.filter(g => gs.has(g.id)),
      edges: data.edges.filter(e => ok.has(e.from) && ok.has(e.to)), inherit: data.edges.filter(e => ok.has(e.to) && !ok.has(e.from))});
  }

  /** 찾아보기 표: id → 노드, 들어오는·나가는 간선 */
  function index(data) {
    const byId = new Map(), inE = new Map(), outE = new Map();
    for (const n of data.nodes) { byId.set(n.id, n); inE.set(n.id, []); outE.set(n.id, []); }
    for (const e of data.edges) {
      if (inE.has(e.to)) inE.get(e.to).push(e);
      if (outE.has(e.from)) outE.get(e.from).push(e);
    }
    const unitOf = new Map(data.units.map(u => [u.code, u]));
    const bigOf = new Map(data.bigUnits.map(b => [b.id, b]));
    const subjOf = new Map(data.subjects.map(s => [s.id, s]));
    const sidOf = id => bigOf.get(unitOf.get(byId.get(id).unit).big).subject;      // 공식 id → 과목 id
    return {byId, inE, outE, unitOf, bigOf, subjOf, sidOf};
  }

  /** 순환 찾기: 있으면 순환을 이루는 id 배열, 없으면 null */
  function findCycle(data) {
    const ix = index(data), state = new Map(), stack = [];
    let found = null;
    const visit = id => {
      if (found) return;
      state.set(id, 1); stack.push(id);
      for (const e of ix.outE.get(id) || []) {
        const s = state.get(e.to);
        if (s === 1) { found = stack.slice(stack.indexOf(e.to)).concat(e.to); return; }
        if (!s) visit(e.to);
        if (found) return;
      }
      stack.pop(); state.set(id, 2);
    };
    for (const n of data.nodes) if (!state.get(n.id)) visit(n.id);
    return found;
  }

  /** 위로 거슬러 올라간 모든 조상(출발점까지), 아래로 내려간 모든 자손 */
  function ancestors(ix, id) {
    const seen = new Set(), q = [id];
    while (q.length) for (const e of ix.inE.get(q.shift()) || []) if (!seen.has(e.from)) { seen.add(e.from); q.push(e.from); }
    return seen;
  }
  function descendants(ix, id) {
    const seen = new Set(), q = [id];
    while (q.length) for (const e of ix.outE.get(q.shift()) || []) if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); }
    return seen;
  }

  /** 출발점에서 이 공식까지 가장 긴 유도 사슬의 길이 (출발점 = 0) */
  function depths(data) {
    const ix = index(data), d = new Map();
    const get = id => {
      if (d.has(id)) return d.get(id);
      d.set(id, 0);
      let v = 0;
      for (const e of ix.inE.get(id)) v = Math.max(v, get(e.from) + 1);
      d.set(id, v);
      return v;
    };
    for (const n of data.nodes) get(n.id);
    return d;
  }

  /** 단원 안의 줄 번호: 출발점은 0줄, 나머지는 같은 단원 안 부모보다 한 줄 아래(최소 1줄) */
  function unitRows(data) {
    const ix = index(data), r = new Map();
    const get = id => {
      if (r.has(id)) return r.get(id);
      const n = ix.byId.get(id);
      r.set(id, 0);
      let v = n.role === 'basis' ? 0 : 1;
      for (const e of ix.inE.get(id)) {
        const p = ix.byId.get(e.from);
        if (p && p.unit === n.unit) v = Math.max(v, get(e.from) + 1);
      }
      r.set(id, v);
      return v;
    };
    for (const n of data.nodes) get(n.id);
    return r;
  }

  /**
   * 단원별 배치. size(id) → {w, h}.
   * 돌려주는 것: nodes{id:{x,y,w,h}}, units{code:{x,y,w,h}}(공식이 있는 단원만), bigs{id}, subjects{id}, bounds
   */
  function layout(data, size, opt) {
    const o = Object.assign({}, G, opt || {});
    const ix = index(data), rows = unitRows(data);
    const pos = {}, units = {}, bigs = {}, subjects = {};
    const order = new Map(data.nodes.map((n, i) => [n.id, i]));
    const byUnit = new Map(data.units.map(u => [u.code, []]));
    for (const n of data.nodes) byUnit.get(n.unit).push(n);

    // 1) 단원 상자 안 (왼쪽 위 = 0,0)
    const unitBox = {};
    for (const u of data.units) {
      const ns = byUnit.get(u.code);
      if (!ns.length) continue;
      const byRow = new Map();
      for (const n of ns) { const k = rows.get(n.id); if (!byRow.has(k)) byRow.set(k, []); byRow.get(k).push(n.id); }
      const local = {}, lines = [];
      let y = o.unitPadTop, maxW = 0;
      for (const k of [...byRow.keys()].sort((a, b) => a - b)) {
        // 같은 단원 안의 부모 가운데 x 로 정렬(교차 줄이기). 부모가 없으면 데이터 순서로 뒤에
        const key = new Map(byRow.get(k).map(id => {
          const xs = ix.inE.get(id).map(e => local[e.from]).filter(Boolean).map(p => p.x + p.w / 2);
          return [id, xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : Infinity];
        }));
        const ids = byRow.get(k).slice().sort((a, b) => (key.get(a) === key.get(b) ? 0 : key.get(a) - key.get(b)) || order.get(a) - order.get(b));
        let cur = [], curW = 0;
        const flush = () => {
          if (!cur.length) return;
          const h = Math.max(...cur.map(id => size(id).h));
          let x = 0;
          for (const id of cur) { const s = size(id); local[id] = {x, y: y + (h - s.h) / 2, w: s.w, h: s.h}; x += s.w + o.cardGapX; }
          lines.push({ids: cur, w: curW}); y += h + o.rowGapY; maxW = Math.max(maxW, curW); cur = []; curW = 0;
        };
        for (const id of ids) {
          const w = size(id).w;
          if (cur.length && curW + o.cardGapX + w > o.maxRowW) flush();
          curW += (cur.length ? o.cardGapX : 0) + w; cur.push(id);
        }
        flush();
      }
      const W = Math.max(maxW + 2 * o.unitPadX, 460);
      for (const ln of lines) for (const id of ln.ids) local[id].x += (W - ln.w) / 2;
      unitBox[u.code] = {w: W, h: y - o.rowGapY + o.unitPadBottom, local};
    }

    // 2) 영역: 단원 상자를 왼쪽부터 놓고 폭(shelfW)을 넘으면 다음 줄
    const bigBox = {};
    for (const b of data.bigUnits) {
      const us = data.units.filter(u => u.big === b.id && unitBox[u.code]), shelves = [];
      let cur = null;
      for (const u of us) {
        const w = unitBox[u.code].w;
        if (!cur || cur.w + o.unitGap + w > o.shelfW) shelves.push(cur = {us: [], w: -o.unitGap, h: 0});
        cur.us.push(u); cur.w += o.unitGap + w; cur.h = Math.max(cur.h, unitBox[u.code].h);
      }
      bigBox[b.id] = {shelves, w: Math.max(0, ...shelves.map(s => s.w)) + 2 * o.bigPadX,
        h: o.bigPadTop + shelves.reduce((a, s) => a + s.h + o.unitGap, -o.unitGap) + o.bigPadBottom};
    }

    // 3) 과목 = 세로 줄, 같은 번호의 영역은 같은 높이에서 시작. 상자는 줄 폭과 높이에 맞춰 늘린다
    const bySubj = data.subjects.map(s => data.bigUnits.filter(b => b.subject === s.id));
    const rowY = [], rowH = [];
    let yy = o.subjTop;
    for (let r = 0; r < Math.max(...bySubj.map(a => a.length)); r++) {
      rowY[r] = yy; rowH[r] = Math.max(...bySubj.map(a => a[r] ? bigBox[a[r].id].h : 0)); yy += rowH[r] + o.bigGap;
    }
    let sx = 0;
    data.subjects.forEach((s, si) => {
      const bs = bySubj[si], colW = Math.max(...bs.map(b => bigBox[b.id].w));
      bs.forEach((b, r) => {
        const bb = bigBox[b.id], inner = colW - 2 * o.bigPadX;
        bigs[b.id] = {x: sx, y: rowY[r], w: colW, h: bb.h};
        let y = rowY[r] + o.bigPadTop;
        for (const sh of bb.shelves) {
          const grow = (inner - sh.w) / sh.us.length;
          let x = sx + o.bigPadX;
          for (const u of sh.us) {
            const ub = unitBox[u.code], w = ub.w + grow;
            units[u.code] = {x, y, w, h: sh.h};
            for (const id in ub.local) { const p = ub.local[id]; pos[id] = {x: x + grow / 2 + p.x, y: y + p.y, w: p.w, h: p.h}; }
            x += w + o.unitGap;
          }
          y += sh.h + o.unitGap;
        }
      });
      const last = bs[bs.length - 1];
      subjects[s.id] = {x: sx, y: 0, w: colW, h: bigs[last.id].y + bigs[last.id].h};
      sx += colW + o.subjGap;
    });
    return {nodes: pos, units, bigs, subjects, bounds: {x: 0, y: 0, w: sx - o.subjGap, h: Math.max(...Object.values(subjects).map(q => q.h))}};
  }

  // ───────── 과목 하나 · 단원별 ─────────
  // 화면 폭(W)에 맞춘 한 장짜리 쪽지. 배율을 바꾸지 않고 위아래로만 넘겨 본다.
  //  · 영역 = 큰 상자, 성취기준 = 그 안의 상자. 상자들은 데이터 차례대로 한 줄에 1~maxBoxes 개씩, 전체 높이가 가장 낮아지게 나눈다(좁고 길쭉한 상자는 벌점).
  //  · 상자 안: 출발점이 맨 위, 나머지는 상자 안 부모보다 아래. 상자 밖의 공식을 쓰면 그 공식의 이름표(ref)를 상자 맨 위에 둔다.
  //    그래서 상자를 넘나드는 긴 선이 없고, 상자 하나만 봐도 무엇에서 나왔는지 알 수 있다.
  const GP = {
    pad: 16, titleH: 112, bigHead: 64, bigPadX: 14, bigPadBottom: 14, bigGap: 26, boxGap: 14, maxBoxes: 3,
    boxHead: 70, boxPadX: 18, boxPadBottom: 20, cardGapX: 22, lineGap: 44, rowGap: 18, sweeps: 4,
    refH: 28, refGapX: 8, refGapY: 7, refPad: 34, refBelow: 34, noteLine: 22, step: 56, slim: 1.35, slimCost: 0.8,
  };

  const GP_PHONE = {pad: 8, bigPadX: 8, boxPadX: 14, bigHead: 58, titleH: 130};      // 휴대폰에서 바꾸는 값

  /** 이름표들을 줄로 나누어 놓는다: 이어지는 카드들의 가운데(target) 가까이, 겹치지 않게. 돌려주는 것 [{id, row, x, w}] */
  function refRows(ids, wOf, target, x0, x1, gap) {
    const rows = [], out = [], w = id => Math.min(wOf(id), x1 - x0);
    let cur = null;
    for (const id of ids.slice().sort((a, b) => target(a) - target(b))) {
      if (!cur || cur.w + gap + w(id) > x1 - x0) rows.push(cur = {ids: [], w: -gap});
      cur.ids.push(id); cur.w += gap + w(id);
    }
    rows.forEach((r, i) => { for (const [id, x] of placeRow(r.ids, w, target, x0, x1, gap)) out.push({id, row: i, x, w: w(id)}); });
    return out;
  }

  /**
   * data = pick() 의 결과, size(id) → {w, h}, W = 쪽지 폭(세계), opt.names(밖 공식 id → 이름), opt.textW(글자, 크기, 굵기) → 폭
   * 돌려주는 것: nodes, units{code}, bigs{id}, refs[{id(밖 공식), unit, x, y, w, h}], links[{from, to, kind, a, b, ref}](선의 두 끝 상자), title, bounds
   */
  function pageLayout(data, size, W, opt) {
    const o = Object.assign({}, GP, opt || {}), textW = o.textW || ((t, px) => [...t].length * px * 0.95);
    const ord = new Map(data.nodes.map((n, i) => [n.id, i])), byId = new Map(data.nodes.map(n => [n.id, n])), names = o.names || (id => (byId.get(id) || {name: id}).name);
    const every = data.edges.concat(data.inherit || []);
    const inner = W - 2 * o.pad - 2 * o.bigPadX, tier = {basis: 0, derived: 1, applied: 2};
    const refW = id => Math.ceil(textW(names(id), 12.5, 600)) + o.refPad;

    // 1) 성취기준마다: 상자 안 부모·자식, 밖에서 온 공식, 놓는 차례
    const info = new Map();
    for (const u of data.units) {
      const ids = data.nodes.filter(n => n.unit === u.code).map(n => n.id), here = new Set(ids), par = new Map(ids.map(i => [i, []])), kid = new Map(ids.map(i => [i, []])), refs = new Map(), edges = [];
      for (const e of every) {
        if (!here.has(e.to)) continue;
        if (here.has(e.from)) { par.get(e.to).push(e.from); kid.get(e.from).push(e.to); }
        else { if (!refs.has(e.from)) refs.set(e.from, []); refs.get(e.from).push(e.to); }
        edges.push(e);
      }
      const dep = new Map(), get = id => { if (dep.has(id)) return dep.get(id); dep.set(id, 0); let v = 0; for (const p of par.get(id)) v = Math.max(v, get(p) + 1); dep.set(id, v); return v; };
      ids.forEach(get);
      const role = id => tier[byId.get(id).role], hasIn = new Set(edges.map(e => e.to));
      const seq = ids.slice().sort((a, b) => (role(a) ? 1 : 0) - (role(b) ? 1 : 0) || dep.get(a) - dep.get(b) || role(a) - role(b) || ord.get(a) - ord.get(b));
      const min = Math.max(ids.length ? 0 : 260, ...ids.map(i => size(i).w), Math.min(404, Math.ceil(textW(u.name, 18, 700)) + 6));
      info.set(u.code, {u, ids, par, kid, refs, edges, seq, hasIn, min, memo: new Map()});
    }

    /** 성취기준 상자 하나를 안쪽 폭 cap 으로 놓아 본다(왼쪽 위 = 0,0) */
    function box(code, cap) {
      const q = info.get(code), key = Math.round(cap);
      if (q.memo.has(key)) return q.memo.get(key);
      const w = id => size(id).w, line = new Map(), used = [], rows = [];
      let B = 0;
      for (const id of q.seq) {
        const basis = byId.get(id).role === 'basis';
        let k = basis ? 0 : B;
        for (const p of q.par.get(id)) k = Math.max(k, line.get(p) + 1);
        while (used[k] !== undefined && used[k] + o.cardGapX + w(id) > cap + 0.5) k++;
        used[k] = used[k] === undefined ? w(id) : used[k] + o.cardGapX + w(id);
        (rows[k] = rows[k] || []).push(id); line.set(id, k);
        if (basis) B = Math.max(B, k + 1);
      }
      const X = new Map(), c = id => X.get(id) + w(id) / 2;
      for (const r of rows) { let x = (cap - r.reduce((a, id) => a + w(id) + o.cardGapX, -o.cardGapX)) / 2; for (const id of r) { X.set(id, x); x += w(id) + o.cardGapX; } }
      const pull = (list, up, down) => {
        for (const r of list) {
          const t = new Map(r.map(id => { const z = (up ? q.par.get(id) : []).concat(down ? q.kid.get(id) : []); return [id, z.length ? z.reduce((a, j) => a + c(j), 0) / z.length : c(id)]; }));
          r.sort((a, b) => t.get(a) - t.get(b) || X.get(a) - X.get(b) || ord.get(a) - ord.get(b));
          for (const [id, v] of placeRow(r, w, id => t.get(id), 0, cap, o.cardGapX)) X.set(id, v);
        }
      };
      const back = rows.slice().reverse();
      for (let s = 0; s < o.sweeps; s++) { pull(rows, true, false); pull(back, false, true); }
      pull(rows, true, true);
      // 다 놓은 뒤 통째로 상자 가운데로
      const x0 = Math.min(cap, ...X.values()), x1 = Math.max(0, ...[...X.keys()].map(id => X.get(id) + w(id)));
      for (const [id, v] of X) X.set(id, v + (cap - x1 - x0) / 2);
      const refs = refRows([...q.refs.keys()], refW, id => q.refs.get(id).reduce((a, j) => a + c(j), 0) / q.refs.get(id).length, 0, cap, o.refGapX);
      const nR = refs.length ? refs[refs.length - 1].row + 1 : 0, nodes = {};
      let y = o.boxHead + (nR ? nR * (o.refH + o.refGapY) - o.refGapY + o.refBelow : 0);
      rows.forEach((r, k) => {
        if (k) y += r.some(id => q.hasIn.has(id)) ? o.lineGap : o.rowGap;
        const h = Math.max(...r.map(id => size(id).h));
        for (const id of r) { const s = size(id); nodes[id] = {x: X.get(id), y: y + (h - s.h) / 2, w: s.w, h: s.h}; }
        y += h;
      });
      if (!q.ids.length) y = o.boxHead + Math.ceil(textW(q.u.note || '', 14, 400) / cap) * o.noteLine;
      const out = {cap, nodes, refs: refs.map(r => ({id: r.id, x: r.x, y: o.boxHead + r.row * (o.refH + o.refGapY), w: r.w, h: o.refH})), h: y + o.boxPadBottom, spare: rows.length ? cap - (x1 - x0) : 0};
      q.memo.set(key, out);
      return out;
    }

    /** 이웃한 상자 codes 를 한 줄에: 폭을 나누는 방법 가운데 줄 높이(+ 길쭉한 상자 벌점)가 가장 작은 것 */
    function shelf(codes) {
      const m = codes.length, S = inner - (m - 1) * o.boxGap - m * 2 * o.boxPadX, mins = codes.map(c => info.get(c).min);
      if (m > 1 && mins.reduce((a, b) => a + b, 0) > S) return null;
      let best = null;
      const go = (i, left, caps) => {
        if (i === m - 1) {
          const bs = caps.concat(left).map((c, j) => box(codes[j], c)), hs = bs.map(b => b.h), h = Math.max(...hs), slack = hs.reduce((a, v) => a + h - v, 0) + Math.max(...bs.map(b => b.spare));      // 높이가 같으면 빈 곳이 고르게
          const cost = h + (m > 1 ? bs.reduce((a, b) => a + Math.max(0, b.h - o.slim * (b.cap + 2 * o.boxPadX)) * o.slimCost, 0) : 0);
          if (!best || cost < best.cost - 0.5 || (cost < best.cost + 0.5 && slack < best.slack)) best = {cost, h, slack, boxes: bs};
          return;
        }
        const rest = mins.slice(i + 1).reduce((a, b) => a + b, 0);
        for (let c = mins[i]; c <= left - rest + 0.5; c += o.step) go(i + 1, left - c, caps.concat(c));
      };
      go(0, S, []);
      return best;
    }

    // 2) 영역마다 줄 나누기(동적 계획법) → 좌표
    const nodes = {}, units = {}, bigs = {}, refs = [];
    let y = o.titleH;
    for (const b of data.bigUnits) {
      const codes = data.units.filter(u => u.big === b.id).map(u => u.code), n = codes.length, best = new Array(n + 1).fill(null);
      best[n] = {cost: 0};
      for (let i = n - 1; i >= 0; i--) for (let m = 1; m <= o.maxBoxes && i + m <= n; m++) {
        const s = shelf(codes.slice(i, i + m));
        if (s && (!best[i] || s.cost + o.boxGap + best[i + m].cost < best[i].cost - 0.5)) best[i] = {cost: s.cost + o.boxGap + best[i + m].cost, s, m};
      }
      const top = y;
      y += o.bigHead;
      for (let i = 0; i < n; i += best[i].m) {
        let x = o.pad + o.bigPadX;
        best[i].s.boxes.forEach((bx, j) => {
          const code = codes[i + j], w = bx.cap + 2 * o.boxPadX;
          units[code] = {x, y, w, h: best[i].s.h};
          for (const id in bx.nodes) { const p = bx.nodes[id]; nodes[id] = {x: x + o.boxPadX + p.x, y: y + p.y, w: p.w, h: p.h}; }
          for (const r of bx.refs) refs.push({id: r.id, unit: code, x: x + o.boxPadX + r.x, y: y + r.y, w: r.w, h: r.h});
          x += w + o.boxGap;
        });
        y += best[i].s.h + o.boxGap;
      }
      y += o.bigPadBottom - o.boxGap;
      bigs[b.id] = {x: o.pad, y: top, w: W - 2 * o.pad, h: y - top};
      y += o.bigGap;
    }
    const refAt = new Map(refs.map(r => [r.unit + '|' + r.id, r])), links = [];
    for (const [code, q] of info) for (const e of q.edges) { const r = refAt.get(code + '|' + e.from); links.push({from: e.from, to: e.to, kind: e.kind, a: r || nodes[e.from], b: nodes[e.to], ref: !!r}); }
    return {nodes, units, bigs, refs, links, title: {x: o.pad, y: 0, w: W - 2 * o.pad, h: o.titleH}, bounds: {x: 0, y: 0, w: W, h: y - o.bigGap + o.pad}};
  }

  // ───────── 분야별 보기 ─────────
  // 분야 = 세로 줄(레인). 모든 레인은 같은 간격의 가로줄(격자)을 나눠 쓴다.
  //  · 맨 위 띠 = 출발점(정의·법칙). 모든 레인이 같은 높이에서 시작한다.
  //  · 그 아래 = 유도, 그 아래 = 응용. 공식은 부모보다 반드시 아래 줄, 그 안에서는 될 수 있는 대로 위로 당겨 촘촘하게.
  //  · 레인 폭은 지도 가로세로 비가 aspect 쯤 되도록, 레인 순서는 분야 사이 선 길이의 합이 가장 짧도록(묶음끼리는 붙여서) 고른다.
  //  · 한 줄 안에서는 부모·자식의 가운데로 끌어당겨(무게중심 + PAVA) 선이 곧게 내려가게 한다.
  const GF = {
    cardGapX: 26, lineGap: 54, secGap: 34, extGap: 60, secPad: 24, laneMin: 400,
    lanePadX: 26, laneHead: 140, lanePadBottom: 40, laneGap: 54,
    refH: 28, refGapX: 8, refGapY: 7, refPad: 34, refBelow: 26,
    labelTop: 190, groupPadX: 36, groupPadTop: 44, groupPadBottom: 40, groupGap: 150,
    aspect: 2.3, minPerLine: 1, maxPerLine: 6, basisLines: 5, extraLines: 30, sweeps: 4, flow: 400,
  };

  /** 레인 안의 칸: 출발점 · 유도 · 응용. 응용 공식에서 다시 나온 유도 공식은 응용 칸에 둔다(부모보다 아래에 놓여야 하므로) */
  function sections(data, ix) {
    const s = new Map(), get = id => {
      if (s.has(id)) return s.get(id);
      const r = ix.byId.get(id).role;
      s.set(id, r);
      if (r === 'derived' && ix.inE.get(id).some(e => get(e.from) === 'applied')) s.set(id, 'applied');
      return s.get(id);
    };
    for (const n of data.nodes) get(n.id);
    return s;
  }

  /** 응용 깊이: 응용 칸의 공식끼리 이어진 사슬에서 몇 번째인지(1부터) */
  function appliedDepths(data, ix, sec) {
    const d = new Map();
    const get = id => {
      if (d.has(id)) return d.get(id);
      d.set(id, 1);
      let v = 1;
      for (const e of ix.inE.get(id)) if (sec.get(e.from) === 'applied') v = Math.max(v, get(e.from) + 1);
      d.set(id, v);
      return v;
    };
    for (const n of data.nodes) if (sec.get(n.id) === 'applied') get(n.id);
    return d;
  }

  /** 분야 사이 선 개수: w[i][j] = 양쪽 합, d[i][j] = i(부모) → j(자식) 방향만 (fields 순서의 번호) */
  function fieldWeights(data) {
    const at = new Map(data.fields.map((f, i) => [f.id, i])), fOf = new Map(data.nodes.map(n => [n.id, n.field]));
    const w = data.fields.map(() => data.fields.map(() => 0)), d = data.fields.map(() => data.fields.map(() => 0));
    for (const e of data.edges) {
      const a = at.get(fOf.get(e.from)), b = at.get(fOf.get(e.to));
      if (a === undefined || b === undefined || a === b) continue;
      w[a][b]++; w[b][a]++; d[a][b]++;
    }
    return {w, d};
  }

  /**
   * 레인 순서의 값 = 분야 사이 선마다 (두 레인 가운데 사이 거리) + 오른쪽 부모 → 왼쪽 자식으로 거꾸로 가는 선마다 flow.
   * widths·gapAt(i, j) 는 fields 순서 번호로
   */
  function orderCost(order, widths, W, gapAt, flow) {
    const cx = [];
    let x = 0;
    order.forEach((i, p) => { if (p) x += gapAt(order[p - 1], i); cx[i] = x + widths[i] / 2; x += widths[i]; });
    let s = 0;
    for (let a = 0; a < order.length; a++) for (let b = a + 1; b < order.length; b++) {
      const i = order[a], j = order[b];
      s += W.w[i][j] * Math.abs(cx[i] - cx[j]) + (flow || 0) * W.d[j][i];
    }
    return s;
  }

  /**
   * 레인 순서: orderCost 가 가장 작은 순서(정확한 답, 부분집합 동적 계획법). 같은 묶음(group)의 분야는 붙여 놓는다.
   * 선 길이만 보면 뒤집어도 값이 같으므로, 부모 분야가 왼쪽에 오도록(왼쪽 → 오른쪽으로 읽히게) flow 를 더한다.
   */
  function laneOrder(data, widths, gapIn, gapOut, flow) {
    const n = data.fields.length, W = fieldWeights(data), w = W.w, d = W.d;
    const gi = new Map(data.fieldGroups.map((g, i) => [g.id, i]));
    const grp = data.fields.map(f => gi.get(f.group));
    const G = data.fieldGroups.length;
    const maskOfG = new Array(G).fill(0);
    grp.forEach((g, i) => { maskOfG[g] |= 1 << i; });
    const full = (1 << n) - 1;
    const INF = Infinity;
    const cost = new Float64Array((full + 1) * (G + 1)).fill(INF), from = new Int32Array((full + 1) * (G + 1)).fill(-1);
    const at = (S, g) => S * (G + 1) + g;     // g = 마지막 묶음, G = 아직 없음
    cost[at(0, G)] = 0;
    for (let S = 0; S <= full; S++) {
      let cut = -1;
      for (let last = 0; last <= G; last++) {
        const c0 = cost[at(S, last)];
        if (c0 === INF) continue;
        if (cut < 0) {   // S 와 나머지 사이를 건너는 선 수
          cut = 0;
          for (let i = 0; i < n; i++) if (S >> i & 1) for (let j = 0; j < n; j++) if (!(S >> j & 1)) cut += w[i][j];
        }
        for (let v = 0; v < n; v++) {
          if (S >> v & 1) continue;
          const g = grp[v];
          if (last !== G && g !== last && ((S & maskOfG[last]) !== maskOfG[last] || (S & maskOfG[g]))) continue;
          let toV = 0, back = 0;
          for (let i = 0; i < n; i++) if (S >> i & 1) { toV += w[i][v]; back += d[v][i]; }
          const gap = last === G ? 0 : g === last ? gapIn : gapOut;
          const c = c0 + widths[v] * (cut - toV) + gap * cut + (flow || 0) * back;
          const k = at(S | 1 << v, g);
          if (c < cost[k] - 1e-9) { cost[k] = c; from[k] = at(S, last) * n + v; }
        }
      }
    }
    let best = -1;
    for (let g = 0; g < G; g++) if (best < 0 || cost[at(full, g)] < cost[best] - 1e-9) best = at(full, g);
    const ord = [];
    for (let k = best; from[k] >= 0;) { const v = from[k] % n; ord.push(v); k = (from[k] - v) / n; }
    ord.reverse();
    const rev = ord.slice().reverse();
    for (let i = 0; i < n; i++) if (ord[i] !== rev[i]) return ord[i] < rev[i] ? ord : rev;
    return ord;
  }

  /** 한 줄 안 자리: 순서를 지키고 겹치지 않으면서 목표 x 에 가장 가깝게(PAVA). ids 는 정렬된 순서 */
  function placeRow(ids, wOf, target, x0, x1, gap) {
    const pts = [];
    let off = 0;
    for (const id of ids) { const w = wOf(id); pts.push({id, off, t: target(id) - w / 2 - off}); off += w + gap; }
    const total = off - gap, lo = x0, hi = x1 - total;
    const blocks = [];
    for (let i = 0; i < pts.length; i++) {
      blocks.push({s: pts[i].t, n: 1, i0: i});
      while (blocks.length > 1) {
        const b = blocks[blocks.length - 1], a = blocks[blocks.length - 2];
        if (a.s / a.n <= b.s / b.n) break;
        a.s += b.s; a.n += b.n; blocks.pop();
      }
    }
    const out = new Map();
    for (let bi = 0; bi < blocks.length; bi++) {
      const b = blocks[bi], end = bi + 1 < blocks.length ? blocks[bi + 1].i0 : pts.length;
      let y = b.s / b.n;
      y = hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, y));
      for (let i = b.i0; i < end; i++) out.set(pts[i].id, y + pts[i].off);
    }
    return out;
  }

  /**
   * 분야별 배치. size(id) → {w, h}.
   * 돌려주는 것: nodes{id:{x,y,w,h}}, lanes{분야 id:{x,y,w,h,group,basis,derived,applied}}, groups{묶음 id:{x,y,w,h}},
   *            order[분야 id], line{id: 줄 번호}, B(출발점 띠의 줄 수), lines(고교 줄 수), bounds,
   *            refs · links(과목 하나만 볼 때 다른 과목에서 온 공식의 이름표와 그 선. pageLayout 과 같은 모양)
   * 여러 과목을 섞어 볼 때는 고교 공식을 먼저 놓고, 레인마다 그 아래에 고급 물리학(lanes[].adv), 그 아래에 임용(lanes[].ext)을 이어 붙인다.
   */
  function fieldLayout(all, size, opt) {
    const o = Object.assign({}, GF, opt || {});
    const layer = layerOf(all), lv = new Map(all.nodes.map(n => [n.id, layer(n)]));
    const upTo = k => all.nodes.every(n => lv.get(n.id) <= k) ? all : Object.assign({}, all, {nodes: all.nodes.filter(n => lv.get(n.id) <= k), edges: all.edges.filter(e => lv.get(e.from) <= k && lv.get(e.to) <= k)});
    const data = upTo(0);
    const ix = index(data), dep = depths(data), sec = sections(data, ix), ad = appliedDepths(data, ix, sec);
    const fields = data.fields, fi = new Map(fields.map((f, i) => [f.id, i]));
    const ord0 = new Map(data.nodes.map((n, i) => [n.id, i]));
    const sz = new Map(data.nodes.map(n => [n.id, size(n.id)]));
    const members = fields.map(f => data.nodes.filter(n => n.field === f.id).map(n => n.id));
    const tier = {basis: 0, derived: 1, applied: 2};
    // 놓는 차례 = 부모가 언제나 먼저: 출발점 → 유도(깊이 순) → 응용(응용 깊이 순)
    const seq = data.nodes.map(n => n.id).sort((a, b) => {
      return tier[sec.get(a)] - tier[sec.get(b)] || (ad.get(a) || 0) - (ad.get(b) || 0) || dep.get(a) - dep.get(b) || ord0.get(a) - ord0.get(b);
    });

    // 1) 줄 나누기: 레인 안쪽 폭(cap)이 정해지면, 차례대로 「부모보다 아래 줄 가운데 자리가 남는 첫 줄」에 놓는다
    function pack(cap) {
      const used = fields.map(() => []), line = new Map(), lastD = fields.map(() => -1);
      let B = 0, lines = 0;
      for (const id of seq) {
        const n = ix.byId.get(id), role = sec.get(id), f = fi.get(n.field), w = sz.get(id).w, u = used[f];
        let k = 0;
        if (role !== 'basis') {
          k = B;
          for (const e of ix.inE.get(id)) k = Math.max(k, line.get(e.from) + 1);
          if (role === 'applied') k = Math.max(k, lastD[f] + 1);
        }
        while (u[k] && u[k] + o.cardGapX + w > cap[f]) k++;
        u[k] = (u[k] ? u[k] + o.cardGapX : 0) + w;
        line.set(id, k);
        if (role === 'basis') B = Math.max(B, k + 1);
        else if (role === 'derived') lastD[f] = Math.max(lastD[f], k);
        lines = Math.max(lines, k + 1);
      }
      return {line, B, lines};
    }

    // 2) 레인 폭 고르기: 한 줄에 카드 k 장(가장 넓은 것부터 k 장이 들어가는 폭)씩 후보
    const cand = members.map(ids => {
      const ws = ids.map(id => sz.get(id).w).sort((a, b) => b - a), arr = [];
      let s = 0;
      for (let k = 1; k <= Math.min(ws.length, o.maxPerLine); k++) { s += ws[k - 1] + (k > 1 ? o.cardGapX : 0); arr.push(s); }
      return arr.length ? arr.map(w => Math.max(w, o.laneMin)) : [o.laneMin];
    });
    // 레인 하나는 한 줄에 적어도 minPerLine 장, 출발점은 basisLines 줄 안에 들어가게
    const kMin = members.map((ids, f) => {
      const nb = ids.filter(id => ix.byId.get(id).role === 'basis').length;
      return Math.min(cand[f].length, Math.max(o.minPerLine, Math.ceil(nb / o.basisLines))) - 1;
    });
    const ki = cand.map(c => c.length - 1);
    const capOf = () => ki.map((k, f) => cand[f][k]);
    const nG = new Set(fields.map(f => f.group)).size;
    const widthOf = () => {
      let W = 0;
      ki.forEach((k, f) => { W += cand[f][k] + 2 * o.lanePadX; });
      return W + (fields.length - nG) * o.laneGap + (nG - 1) * o.groupGap + nG * 2 * o.groupPadX;
    };
    const top = o.labelTop + o.groupPadTop, box = new Map();
    /** 세로 자리: 줄마다 「같은 레인의 윗줄 아래」이면서 「부모보다 아래」인 가장 높은 곳까지 당겨 올린다.
        list = [{f(번호), k, ids, sec}], cur = 레인마다 지금까지 찬 높이. box 에 {y, h} 를 적고 줄마다 r.y, r.h 를 돌려준다 */
    function settle(list, cur, graph, sizeOf) {
      const last = [];
      for (const r of list.slice().sort((a, b) => a.k - b.k || a.f - b.f)) {
        r.h = 0; for (const id of r.ids) r.h = Math.max(r.h, sizeOf(id).h);
        let y = cur[r.f] + (last[r.f] !== undefined && last[r.f] !== r.sec ? o.secGap : 0);
        for (const id of r.ids) for (const e of graph.inE.get(id)) { const b = box.get(e.from); if (b) y = Math.max(y, b.y + b.h + o.lineGap); }
        r.y = y; last[r.f] = r.sec; cur[r.f] = y + r.h + o.lineGap;
        for (const id of r.ids) { const h = sizeOf(id).h; box.set(id, {y: y + (r.h - h) / 2, h}); }
      }
      return cur;
    }
    const linesOf = line => {
      const m = new Map();
      for (const n of data.nodes) { const k = line.get(n.id), key = n.field + '|' + k; if (!m.has(key)) m.set(key, {f: fi.get(n.field), k, ids: [], sec: sec.get(n.id)}); m.get(key).ids.push(n.id); }
      return [...m.values()];
    };
    const heightOf = r => { box.clear(); return Math.max(...settle(linesOf(r.line), fields.map(() => top + o.laneHead + o.secPad), ix, id => sz.get(id))) - o.lineGap + o.lanePadBottom + o.groupPadBottom; };
    let res = pack(capOf());
    let best = null;
    for (let Lc = res.lines; Lc <= res.lines + o.extraLines; Lc++) {
      for (let changed = true; changed;) {
        changed = false;
        const byW = fields.map((f, i) => i).sort((a, b) => cand[b][ki[b]] - cand[a][ki[a]] || a - b);
        for (const f of byW) {
          if (ki[f] <= kMin[f]) continue;
          ki[f]--;
          const r = pack(capOf());
          if (r.lines <= Lc) { res = r; changed = true; } else ki[f]++;
        }
      }
      const ratio = widthOf() / heightOf(res), score = Math.abs(Math.log(ratio / o.aspect));
      if (!best || score < best.score - 1e-9) best = {score, ki: ki.slice(), res};
      if (ratio < o.aspect) break;
    }
    best.ki.forEach((k, f) => { ki[f] = k; });
    res = best.res;
    const cap = capOf();

    // 3) 레인 순서와 x 자리
    const laneW = cap.map(c => c + 2 * o.lanePadX);
    const order = o.order ? o.order.map(id => fi.get(id)) : laneOrder(data, laneW, o.laneGap, o.groupGap + 2 * o.groupPadX, o.flow);
    const lanes = {}, groups = {};
    let x = 0, prevG = null;
    for (const f of order) {
      const F = fields[f];
      if (prevG !== F.group) {
        if (prevG !== null) { groups[prevG].w = x - groups[prevG].x + o.groupPadX; x += o.groupPadX + o.groupGap; }
        groups[F.group] = {x, y: o.labelTop, w: 0, h: 0};
        x += o.groupPadX; prevG = F.group;
      } else x += o.laneGap;
      lanes[F.id] = {x, y: top, w: laneW[f], h: 0, group: F.group};
      x += laneW[f];
    }
    groups[prevG].w = x - groups[prevG].x + o.groupPadX;

    // 4) 한 줄 안 순서와 자리: 부모(내려가며)·자식(올라가며) 가운데로 끌어당기기를 되풀이
    const rows = linesOf(res.line).sort((a, b) => a.k - b.k || a.f - b.f);
    const X = new Map(), wOf = id => sz.get(id).w, cxOf = id => X.get(id) + wOf(id) / 2;
    const span = r => { const L = lanes[fields[r.f].id]; return [L.x + o.lanePadX, L.x + L.w - o.lanePadX]; };
    for (const r of rows) {      // 처음: 데이터 순서로 가운데 정렬
      const [x0, x1] = span(r);
      let tw = -o.cardGapX;
      for (const id of r.ids) tw += wOf(id) + o.cardGapX;
      let xx = (x0 + x1 - tw) / 2;
      for (const id of r.ids) { X.set(id, xx); xx += wOf(id) + o.cardGapX; }
    }
    const mean = (id, up, down) => {
      let s = 0, c = 0;
      if (up) for (const e of ix.inE.get(id)) { s += cxOf(e.from); c++; }
      if (down) for (const e of ix.outE.get(id)) { s += cxOf(e.to); c++; }
      return c ? s / c : cxOf(id);
    };
    const sweep = (list, up, down) => {
      for (const r of list) {
        const t = new Map(r.ids.map(id => [id, mean(id, up, down)]));
        r.ids.sort((a, b) => t.get(a) - t.get(b) || X.get(a) - X.get(b) || ord0.get(a) - ord0.get(b));
        const [x0, x1] = span(r);
        const p = placeRow(r.ids, wOf, id => t.get(id), x0, x1, o.cardGapX);
        for (const [id, v] of p) X.set(id, v);
      }
    };
    const rev = rows.slice().reverse();
    for (let s = 0; s < o.sweeps; s++) { sweep(rows, true, false); sweep(rev, false, true); }
    sweep(rows, true, true);

    // 과목 하나만 볼 때: 다른 과목에서 온 공식은 레인 이름 아래에 작은 이름표(refs)로
    const refs = [], head = fields.map(() => top + o.laneHead), textW = o.textW || ((t, px) => [...t].length * px * 0.95), names = o.names || (id => id);
    if (data.inherit) fields.forEach((F, f) => {
      const kids = new Map(), L = lanes[F.id];
      for (const e of data.inherit) if (ix.byId.get(e.to).field === F.id) { if (!kids.has(e.from)) kids.set(e.from, []); kids.get(e.from).push(e.to); }
      if (!kids.size) return;
      const out = refRows([...kids.keys()], id => Math.ceil(textW(names(id), 12.5, 600)) + o.refPad, id => kids.get(id).reduce((a, j) => a + cxOf(j), 0) / kids.get(id).length, L.x + o.lanePadX, L.x + L.w - o.lanePadX, o.refGapX);
      for (const r of out) refs.push({id: r.id, field: F.id, x: r.x, y: head[f] + r.row * (o.refH + o.refGapY), w: r.w, h: o.refH});
      head[f] += (out[out.length - 1].row + 1) * (o.refH + o.refGapY) + o.refBelow;
    });

    // 5) 세로 자리와 레인 안 칸(출발점·유도·응용). 레인은 제 공식이 끝나는 데서 끝난다
    box.clear();
    const cur = settle(rows, head.map(y => y + o.secPad), ix, id => sz.get(id)), pos = {}, line = {};
    for (const [id, k] of res.line) line[id] = k;
    for (const n of data.nodes) { const s = sz.get(n.id); pos[n.id] = {x: X.get(n.id), y: box.get(n.id).y, w: s.w, h: s.h}; }
    fields.forEach((F, f) => {
      const L = lanes[F.id], of = sec => rows.filter(r => r.f === f && r.sec === sec), at = {};
      for (const sec of ['basis', 'derived', 'applied']) { const q = of(sec); if (q.length) at[sec] = {y0: Math.min(...q.map(r => r.y)), y1: Math.max(...q.map(r => r.y + r.h))}; }
      const end = cur[f] - o.lineGap + o.lanePadBottom, bEnd = at.basis ? at.basis.y1 + o.secPad : head[f], aTop = at.applied ? at.applied.y0 - o.lineGap / 2 : null;
      L.h = end - L.y;
      L.basis = {y: head[f], h: bEnd - head[f]};
      L.derived = at.derived ? {y: bEnd, h: (aTop !== null ? aTop : end) - bEnd} : null;
      L.applied = aTop !== null ? {y: aTop, h: end - aTop} : null;
      L.counts = {}; for (const sec of ['basis', 'derived', 'applied']) L.counts[sec] = of(sec).reduce((a, r) => a + r.ids.length, 0);
    });
    const refAt = new Map(refs.map(r => [r.field + '|' + r.id, r]));
    const links = (data.inherit || []).map(e => ({from: e.from, to: e.to, kind: e.kind, a: refAt.get(ix.byId.get(e.to).field + '|' + e.from), b: pos[e.to], ref: true}));
    const low = fields.map((f, i) => Math.max(res.B, ...members[i].map(id => res.line.get(id) + 1)));      // 레인마다 다음 층이 시작할 줄
    let at = cur;
    ['adv', 'ext'].forEach((sec, i) => { if (all.nodes.some(n => lv.get(n.id) === i + 1)) at = placeLayer(sec, i + 1, at); });
    const bottom = Math.max(...fields.map(F => lanes[F.id].y + lanes[F.id].h)) + o.groupPadBottom;
    for (const g of Object.values(groups)) g.h = bottom - g.y;
    const bounds = {x: 0, y: 0, w: groups[prevG].x + groups[prevG].w, h: bottom};

    /** 층 하나(고급 물리학 · 임용)를 아래에 이어 붙인다: 레인마다 앞 층이 끝난 다음 줄부터, 부모보다 아래 줄 가운데 자리가 남는 첫 줄에. 앞 층의 자리는 건드리지 않는다 */
    function placeLayer(sec, k0, from) {
      const D = upTo(k0), ixA = index(D), depA = depths(D), ordA = new Map(D.nodes.map((n, i) => [n.id, i]));
      const ns = D.nodes.filter(n => lv.get(n.id) === k0).sort((a, b) => depA.get(a.id) - depA.get(b.id) || ordA.get(a.id) - ordA.get(b.id));
      const used = fields.map(() => []), rowsE = new Map(), first = low.slice();
      for (const n of ns) {
        const f = fi.get(n.field), w = size(n.id).w, u = used[f];
        let k = first[f];
        for (const e of ixA.inE.get(n.id)) k = Math.max(k, line[e.from] + 1);
        while (u[k] && u[k] + o.cardGapX + w > cap[f]) k++;
        u[k] = (u[k] ? u[k] + o.cardGapX : 0) + w; line[n.id] = k; low[f] = Math.max(low[f], k + 1);
        const key = n.field + '|' + k;
        if (!rowsE.has(key)) rowsE.set(key, {f, k, ids: [], sec});
        rowsE.get(key).ids.push(n.id);
      }
      const W2 = id => size(id).w, c = id => X.get(id) + W2(id) / 2;
      const list = [...rowsE.values()].sort((a, b) => a.k - b.k);
      for (const r of list) { const [x0, x1] = span(r); let xx = (x0 + x1 - r.ids.reduce((a, id) => a + W2(id) + o.cardGapX, -o.cardGapX)) / 2; for (const id of r.ids) { X.set(id, xx); xx += W2(id) + o.cardGapX; } }
      const pull = (rs, up, down) => {
        for (const r of rs) {
          const t = new Map(r.ids.map(id => {
            const q = (up ? ixA.inE.get(id).map(e => e.from) : []).concat(down ? ixA.outE.get(id).map(e => e.to) : []);
            return [id, q.length ? q.reduce((a, j) => a + c(j), 0) / q.length : c(id)];
          }));
          r.ids.sort((a, b) => t.get(a) - t.get(b) || ordA.get(a) - ordA.get(b));
          const [x0, x1] = span(r);
          for (const [id, v] of placeRow(r.ids, W2, id => t.get(id), x0, x1, o.cardGapX)) X.set(id, v);
        }
      };
      const back = list.slice().reverse();
      for (let s = 0; s < o.sweeps; s++) { pull(list, true, false); pull(back, false, true); }
      pull(list, true, true);
      const has = new Set(list.map(r => r.f)), to = settle(list, from.map((y, f) => has.has(f) ? y + o.extGap : y), ixA, size);
      for (const n of ns) { const s = size(n.id); pos[n.id] = {x: X.get(n.id), y: box.get(n.id).y, w: s.w, h: s.h}; }
      fields.forEach((F, f) => {
        const L = lanes[F.id], q = list.filter(r => r.f === f);
        L.counts[sec] = q.reduce((a, r) => a + r.ids.length, 0);
        if (!q.length) return;
        const y = L.y + L.h, end = to[f] - o.lineGap + o.lanePadBottom;
        L[sec] = {y, h: end - y}; L.h = end - L.y;
      });
      return to;
    }
    return {nodes: pos, lanes, groups, refs, links, order: order.map(i => fields[i].id), line, B: res.B, lines: res.lines, bounds};
  }

  // ───────── 공식표 · 뿌리 모아 보기 ─────────
  /** 차례: 출발점 → 유도 → 응용. 여러 과목을 섞어 보면 그 뒤에 고급 물리학 → 임용 */
  const roleTier = n => n.role === 'basis' ? 0 : n.role === 'derived' ? 1 : 2;
  function tierOf(data) { const layer = layerOf(data); return n => layer(n) ? 2 + layer(n) : roleTier(n); }

  /**
   * 공식표: 묶음(order 차례)마다 제목 한 줄 + 카드들. 묶음은 분야(opt.by = 'field') 또는 성취기준('unit'). 폭 w 안에서 줄을 바꾸고 줄마다 카드를 늘려 양 끝을 맞춘다.
   * 돌려주는 것: nodes, heads[{id, x, y, w, h}], bounds
   */
  function sheetLayout(data, size, w, order, opt) {
    const o = Object.assign({by: 'field', pad: 16, gap: 12, head: 62, secGap: 26, grow: 1.35}, opt || {});
    const pos = {}, heads = [], ord = new Map(data.nodes.map((n, i) => [n.id, i])), dep = depths(data), W = Math.max(200, w - 2 * o.pad), tier = tierOf(data);
    let y = o.pad;
    for (const f of order) {
      const ns = data.nodes.filter(n => n[o.by] === f).sort((a, b) => tier(a) - tier(b) || (tier(a) ? dep.get(a.id) - dep.get(b.id) : 0) || ord.get(a.id) - ord.get(b.id));
      if (!ns.length) continue;
      const hd = {id: f, x: o.pad, y, w: W, h: 0};
      heads.push(hd); y += o.head;
      let row = [], rw = 0, prev = 1.12;
      const flush = last => {
        if (!row.length) return;
        const free = W - rw, h = Math.max(...row.map(n => size(n.id).h)), fill = 1 + free / (rw - o.gap * (row.length - 1)), scale = last ? Math.min(prev, fill) : fill;
        prev = Math.min(o.grow, scale);
        let x = o.pad;
        for (const n of row) { const s = Math.min(W, size(n.id).w * scale); pos[n.id] = {x, y, w: s, h}; x += s + o.gap; }
        y += h + o.gap; row = []; rw = 0;
      };
      for (const n of ns) {
        const s = Math.min(W, size(n.id).w);
        if (row.length && rw + o.gap + s > W) flush(false);
        rw += (row.length ? o.gap : 0) + s; row.push(n);
      }
      flush(true);
      y += o.secGap; hd.h = y - hd.y;
    }
    return {nodes: pos, heads, bounds: {x: 0, y: 0, w, h: y}};
  }

  /** 뿌리 모아 보기: id 의 조상 전부(위) → id → 바로 이어지는 공식(아래 한 줄). 부모는 쓰이는 곳 바로 위로 */
  function chainLayout(data, size, id, opt) {
    const o = Object.assign({maxRowW: 1500, gapX: 24, gapY: 64}, opt || {});
    const ix = index(data), anc = ancestors(ix, id), lv = new Map([[id, 0]]);
    const inside = new Set(anc); inside.add(id);
    const get = q => {
      if (lv.has(q)) return lv.get(q);
      lv.set(q, 1);
      let v = 1;
      for (const e of ix.outE.get(q)) if (inside.has(e.to)) v = Math.max(v, get(e.to) + 1);
      lv.set(q, v); return v;
    };
    for (const q of anc) get(q);
    const kids = [...new Set(ix.outE.get(id).map(e => e.to))];
    const rows = [], top = Math.max(...lv.values());
    for (let l = top; l >= 0; l--) rows.push([...lv.keys()].filter(q => lv.get(q) === l));
    if (kids.length) rows.push(kids);
    const X = new Map(), wOf = q => size(q).w, c = q => X.get(q) + wOf(q) / 2, lines = [];
    const has = q => X.has(q);
    rows.forEach(r => {          // 넓은 줄은 나눈다
      let cur = [], cw = 0;
      for (const q of r) { if (cur.length && cw + o.gapX + wOf(q) > o.maxRowW) { lines.push(cur); cur = []; cw = 0; } cw += (cur.length ? o.gapX : 0) + wOf(q); cur.push(q); }
      if (cur.length) lines.push(cur);
    });
    const W = Math.max(...lines.map(r => r.reduce((a, q) => a + wOf(q) + o.gapX, -o.gapX)));
    for (const r of lines) { let x = (W - r.reduce((a, q) => a + wOf(q) + o.gapX, -o.gapX)) / 2; for (const q of r) { X.set(q, x); x += wOf(q) + o.gapX; } }
    const near = q => ix.inE.get(q).map(e => e.from).concat(ix.outE.get(q).map(e => e.to)).filter(z => has(z) && (inside.has(z) || inside.has(q)));
    for (let s = 0; s < 8; s++) for (const r of s % 2 ? lines : lines.slice().reverse()) {
      const t = new Map(r.map(q => { const z = near(q); return [q, z.length ? z.reduce((a, j) => a + c(j), 0) / z.length : c(q)]; }));
      r.sort((a, b) => t.get(a) - t.get(b));
      for (const [q, v] of placeRow(r, wOf, q => t.get(q), 0, W, o.gapX)) X.set(q, v);
    }
    const pos = {};
    let y = 0;
    for (const r of lines) { const h = Math.max(...r.map(q => size(q).h)); for (const q of r) { const s = size(q); pos[q] = {x: X.get(q), y: y + (h - s.h) / 2, w: s.w, h: s.h}; } y += h + o.gapY; }
    const shown = e => pos[e.from] && pos[e.to] && (inside.has(e.to) || e.from === id);
    return {nodes: pos, edges: data.edges.filter(shown), kids, bounds: {x: 0, y: 0, w: W, h: y - o.gapY}};
  }

  /** 간선 곡선: 부모 아래 가운데 → 자식 위 가운데. 자식이 위나 옆에 있으면 옆으로 돌아 들어간다 */
  function edgePath(a, b) {
    const ax = a.x + a.w / 2, ay = a.y + a.h, bx = b.x + b.w / 2, by = b.y;
    if (by > ay + 8) {
      const c = Math.max(28, (by - ay) * 0.5);
      return `M${r1(ax)},${r1(ay)} C${r1(ax)},${r1(ay + c)} ${r1(bx)},${r1(by - c)} ${r1(bx)},${r1(by)}`;
    }
    const right = bx >= ax;
    const sx = right ? a.x + a.w : a.x, sy = a.y + a.h / 2;
    const c = Math.max(90, Math.abs(bx - sx) * 0.35);
    return `M${r1(sx)},${r1(sy)} C${r1(sx + (right ? c : -c))},${r1(sy)} ${r1(bx)},${r1(by - c)} ${r1(bx)},${r1(by)}`;
  }
  const r1 = v => Math.round(v * 10) / 10;

  /** 찾기: 이름·찾기 낱말·단원·분야·개념 ID·수식 글자. 점수 높은 순 */
  const norm = s => String(s || '').toLowerCase().replace(/[\s·,:()\-–—_{}^\\]/g, '');
  function texWords(t) { return String(t || '').replace(/\\(text|mathrm)\{([^}]*)\}/g, ' $2 ').replace(/\\[a-zA-Z]+/g, ' '); }
  function search(data, q, limit) {
    const k = norm(q);
    if (!k) return [];
    const ix = index(data), out = [], fOf = new Map((data.fields || []).map(f => [f.id, f]));
    for (const n of data.nodes) {
      const u = ix.unitOf.get(n.unit) || {}, f = fOf.get(n.field) || {};
      let s = 0;
      const name = norm(n.name);
      if (name === k) s = 100; else if (name.startsWith(k)) s = 80; else if (name.includes(k)) s = 60;
      if (!s && (n.keys || []).some(w => norm(w).includes(k))) s = 50;
      if (!s && norm(texWords(n.tex)).includes(k)) s = 35;
      if (!s && (n.concepts || []).some(c => norm(c) === k)) s = 30;
      if (!s && (norm(u.name).includes(k) || norm(f.name).includes(k))) s = 20;
      if (!s && norm(n.id).includes(k)) s = 15;
      if (s) out.push({id: n.id, score: s + (n.role === 'basis' ? 2 : n.role === 'derived' ? 1 : 0)});
    }
    out.sort((a, b) => b.score - a.score);
    return out.slice(0, limit || 12).map(a => a.id);
  }

  /** 모든 LaTeX (테스트용): [위치, tex] */
  function allTex(data) {
    const out = [];
    for (const n of data.nodes) {
      out.push([n.id, n.tex]);
      (n.steps || []).forEach((s, i) => { if (s.tex) out.push([`${n.id} 단계 ${i + 1}`, s.tex]); });
      (n.forms || []).forEach((f, i) => out.push([`${n.id} 다른 꼴 ${i + 1}`, f]));
      (n.calc || []).forEach((s, i) => out.push([`${n.id} 참고 ${i + 1}`, s.tex]));
    }
    return out;
  }

  /** 카드 그림(glyphs)이 지금 데이터로 만든 것인지 알아보는 지문: 이름 + 수식의 해시 */
  function texKey(n) {
    let h = 5381;
    for (const c of n.name + '|' + n.tex) h = (h * 33 ^ c.codePointAt(0)) >>> 0;
    return h.toString(36);
  }

  const api = {texKey, G, GF, index, findCycle, ancestors, descendants, depths, unitRows, layout, edgePath, search, allTex, norm,
    appliedDepths, fieldWeights, orderCost, laneOrder, placeRow, refRows, fieldLayout, compose, layerOf, pick, tierOf, pageLayout, sheetLayout, chainLayout, GP, GP_PHONE};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FormulaGraph = api;
})(typeof self !== 'undefined' ? self : this);
