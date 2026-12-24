/* 공식 지도 — 화면. 데이터 ../data/formulas.json(2022 개정) + 「임용」 키를 켜면 ../data/formulas-exam.json
   계산 formulas-graph.js(FormulaGraph) · 그리기 paint.js(FormulaPaint, 캔버스) · 여기는 보기·움직임·패널·찾기·주소.
   보기 셋: 분야별(f) · 단원별(u) · 공식표(s). 공식을 고른 뒤 「뿌리만 모아 보기」를 누르면 그 공식의 조상만 모은다(chain).
   움직이기: 끌기·휠 = 이동, 두 손가락·Ctrl+휠·단추 = 확대. 어느 배율에서나 수식이 보인다. 분야 단추와 작은 지도로 바로 간다.
   주소: #m=f|u|s & x=1(임용 켬) & f=<공식 id> & c=<가운데 x>,<가운데 y>,<배율> */
(function () {
  'use strict';
  const FG = window.FormulaGraph, $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const pad = n => String(n).padStart(2, '0'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = matchMedia('(max-width: 760px)');
  const store = {get(k) { try { return localStorage.getItem('formulas.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('formulas.' + k, v); } catch (e) {} }};
  const map = $('map'), layers = $('layers'), panel = $('panel'), panelIn = $('panelIn'), qIn = $('q'), results = $('results'), chips = $('chips'), miniEl = $('mini');
  const P = window.FormulaPaint.create(layers);
  const ROLE = {basis: '출발점', derived: '유도', applied: '응용'}, K_MAX = 2.4, DATA = '../data/';
  const MODES = {f: 'field', u: 'unit', s: 'sheet'}, KEY = {field: 'f', unit: 'u', sheet: 's'};

  let BASE = null, EXAM = null, D = null, IX = null, L = null;
  let mode = 'field', exam = false, chain = null, cur = null, sel = null, hov = null, tipAt = null;
  let concepts = new Map(), built = new Set();
  const all = new Map();                      // id → {n, it, c(색), tag, x, y, w, h, a}
  const view = {x: 0, y: 0, k: 1}, reveal = new Map(), layouts = new Map();
  let regions = [], E = [], drawList = [], chipKey = '', area = {w: 1, h: 1};

  // ───────── 데이터 ─────────
  const getJSON = f => fetch(DATA + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  const fieldById = id => D.fields.find(f => f.id === id), groupById = id => D.fieldGroups.find(g => g.id === id);
  const fieldColor = n => groupById(fieldById(n.field).group).color;
  function register(nodes, ext) {
    for (const n of nodes) if (!all.has(n.id)) all.set(n.id, {n, it: P.items.get(n.id), c: 1, tag: '', x: 0, y: 0, w: 1, h: 1, a: 0, ext});
  }
  let examJob = null;
  function loadExam() {
    return examJob || (examJob = Promise.all([getJSON('formulas-exam.json'), getJSON('formulas-exam.glyphs.json')]).then(async ([x, g]) => {
      P.add(g); await P.loadFonts(g, x.nodes.map(n => n.name).join('')); EXAM = x;
    }).catch(e => { examJob = null; throw e; }));
  }
  function setData() {
    D = FG.compose(BASE, exam ? EXAM : null); IX = FG.index(D); layouts.clear();
    register(D.nodes);
    const short = new Map(D.subjects.map(s => [s.id, s.short]));
    for (const n of D.nodes) {
      const d = all.get(n.id); d.n = n; d.c = fieldColor(n);
      d.tag = n.level === 'exam' ? '임용' : n.scope === 'out' ? '2022 밖' : n.scope === 'deep' ? '심화' : short.get(IX.bigOf.get(IX.unitOf.get(n.unit).big).subject);
    }
  }
  const size = id => { const it = P.items.get(id); return {w: it.w, h: it.h}; };
  /** 분야 차례: 분야별은 지도의 왼쪽부터, 공식표는 배우는 차례(데이터 차례) */
  const laneOrder = () => mode === 'sheet' ? D.fields.map(f => f.id) : fieldL().order;
  function fieldL() { if (!layouts.has('field')) layouts.set('field', FG.fieldLayout(D, size)); return layouts.get('field'); }
  function layoutNow() {
    if (chain) return FG.chainLayout(D, size, chain);
    if (mode === 'field') return fieldL();
    if (mode === 'unit') { if (!layouts.has('unit')) layouts.set('unit', FG.layout(D, size)); return layouts.get('unit'); }
    const w = Math.round(visibleArea().w / sheetK()), key = 'sheet' + w;
    if (!layouts.has(key)) layouts.set(key, FG.sheetLayout(D, size, w, laneOrder()));
    return layouts.get(key);
  }

  // ───────── 바탕(상자 · 이름표)과 선 ─────────
  function regionsOf() {
    const boxes = [], labels = [];
    if (chain) return {a: 1, boxes, labels};
    if (mode === 'field') {
      for (const g of D.fieldGroups) {
        const b = L.groups[g.id]; boxes.push({...b, r: 40, c: g.color, fill: 'soft', line: 1});
        labels.push({kind: 'group', x: b.x + 10, y: b.y - 24, w: b.w, text: g.name});
      }
      for (const f of D.fields) {
        const b = L.lanes[f.id], c = groupById(f.group).color;
        boxes.push({...b, r: 26, c, fill: 'paper'}, {x: b.x, w: b.w, ...b.basis, c, fill: 'basis'});
        if (b.applied) boxes.push({x: b.x, w: b.w, ...b.applied, c, fill: 'wash', dash: 1});
        if (b.ext) boxes.push({x: b.x + 2, y: b.ext.y, w: b.w - 4, h: b.ext.h - 2, r: [0, 0, 24, 24], c, fill: 'ext'});
        boxes.push({...b, r: 26, c, line: 1});
        labels.push({kind: 'lane', x: b.x, y: b.y, w: b.w, text: f.name, sub: f.about, c});
        for (const s of ['derived', 'applied', 'ext']) if (b[s]) labels.push({kind: 'sec', x: b.x, y: b[s].y, w: b.w, c, text: s === 'ext' ? '임용' : ROLE[s], strong: s === 'ext'});
      }
    } else if (mode === 'unit') {
      for (const s of D.subjects) { const b = L.subjects[s.id]; labels.push({kind: 'subject', x: b.x, y: b.y + FG.G.subjTop - 34, w: b.w, text: s.name, sub: s.kind}); }
      for (const g of D.bigUnits) { const b = L.bigs[g.id]; boxes.push({...b, r: 40, c: g.color, fill: 'soft', line: 1}); labels.push({kind: 'big', x: b.x, y: b.y, w: b.w, c: g.color, text: `${g.roman} ${g.name}`}); }
      for (const u of D.units) {
        const b = L.units[u.code]; if (!b) continue;
        const c = IX.bigOf.get(u.big).color; boxes.push({...b, r: 26, c, fill: 'paper', line: 1});
        labels.push({kind: 'unit', x: b.x, y: b.y, w: b.w, c, text: u.name, sub: u.std ? u.std.map(s => `[${s}]`).join(' ') : '임용 전공'});
      }
    } else for (const h of L.heads) { const f = fieldById(h.id); labels.push({kind: 'head', x: h.x, y: h.y, w: h.w, c: groupById(f.group).color, text: f.name, sub: f.about}); }
    return {a: 1, boxes, labels};
  }
  const edgeList = () => mode === 'sheet' && !chain ? [] : chain ? L.edges : D.edges;
  /** 선 하나 = 시작점 + 삼차 곡선 제어점들. t = 'base' | 'cross' | 'in'(나온 곳) | 'out'(이어지는 곳) */
  function edge(t, a, b) {
    const p = FG.edgePath(a, b).match(/-?[\d.]+/g).map(Number), xs = p.filter((v, i) => !(i % 2)), ys = p.filter((v, i) => i % 2), x = Math.min(...xs), y = Math.min(...ys);
    return {t, p, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y};
  }
  /** 다른 분야(단원)로 건너가는 선은 옅은 점선으로 */
  const far = (a, b) => mode === 'field' ? a.field !== b.field : a.unit !== b.unit;
  function buildEdges() {
    E = [];
    for (const e of edgeList()) {
      const a = L.nodes[e.from], b = L.nodes[e.to]; if (!a || !b) continue;
      const s = sel && (sel.chain.has(e.to) && sel.anc.has(e.from) ? 'in' : e.from === cur ? 'out' : null);
      E.push(edge(s || (!chain && far(IX.byId.get(e.from), IX.byId.get(e.to)) ? 'cross' : 'base'), a, b));
    }
  }
  /** 지금 배치·고른 것으로 장면을 새로 만든다. fresh = 배치가 달라졌다 */
  function post(fresh) {
    if (morph) return;                                        // 날아가는 중이면 끝날 때 만든다
    document.body.classList.toggle('has-sel', !!sel);
    buildEdges(); P.scene({regions, edges: E, nodes: drawList, sel, cur, sheet: mode === 'sheet' && !chain, bounds: L.bounds}, fresh); redraw();
  }

  // ───────── 그리기 순서 ─────────
  let raf = 0, movingT = 0, moving = false, aim = null, hovDrawn = null;
  function redraw() { if (!raf) raf = requestAnimationFrame(paint); }
  /** 움직이는 중이라고 알린다. 멈추고 0.11초 뒤부터 남은 조각과 작은 전체 그림을 마저 그린다 */
  function touch() { moving = true; clearTimeout(movingT); movingT = setTimeout(() => { moving = false; redraw(); }, 110); redraw(); }
  function paint() {
    raf = 0;
    if (!D || !L) return;
    if (morph) P.flight(view, {regions, edges: null, nodes: drawList, sel, cur, sheet: mode === 'sheet' && !chain});
    else {
      if (P.frame(view, {moving, aim})) redraw();
      const h = moving ? null : hov;
      if (h !== hovDrawn) { hovDrawn = h; P.hover(view, h && all.get(h), h ? hovEdges(h) : [], mode === 'sheet' && !chain); }
    }
    P.tip(!morph && !moving && hov && tipAt && view.k < .6 && !(mode === 'sheet' && !chain) ? {d: all.get(hov), x: tipAt.x, y: tipAt.y, w: area.w} : null);
    P.sticky(view, morph ? [] : stickies(), area.w);
    if (!miniEl.hidden) P.miniDraw(miniEl, view, area);
    whereSoon(); hashSoon();
  }
  const hovEdges = id => edgeList().filter(e => (e.from === id || e.to === id) && L.nodes[e.from] && L.nodes[e.to]).map(e => edge(e.from === id ? 'out' : 'in', L.nodes[e.from], L.nodes[e.to]));
  function stickies() {
    if (chain) return [];
    if (mode === 'field' && view.k > .2) return D.fields.filter(f => { const b = L.lanes[f.id], y = b.y * view.k + view.y; return y < -50 * view.k - 20 && (b.y + b.h) * view.k + view.y > 60; }).map(f => ({...L.lanes[f.id], text: f.name, c: groupById(f.group).color}));
    if (mode === 'sheet') { const h = L.heads.find(q => q.y * view.k + view.y < -30 && (q.y + q.h) * view.k + view.y > 60); return h ? [{x: h.x, w: h.w, text: fieldById(h.id).name, c: groupById(fieldById(h.id).group).color}] : []; }
    return [];
  }

  // ───────── 카메라 ─────────
  function visibleArea() {
    const w = map.clientWidth, h = map.clientHeight;
    if (panel.hidden) return {w, h};
    return narrow.matches ? {w, h: Math.max(120, h - panel.offsetHeight)} : {w: Math.max(240, w - panel.offsetWidth - 20), h};
  }
  const sheetK = () => narrow.matches ? .84 : 1;                 // 휴대폰에서도 카드가 두 장씩 놓이게
  const kMin = () => Math.min(.12, .85 * Math.min(area.w / L.bounds.w, area.h / L.bounds.h));
  /** 지도를 잃어버리지 않게: 화면 가운데가 늘 지도 안에 있게 */
  function hold(v) {
    if (mode === 'sheet' && !chain) { const top = 0, bot = Math.min(0, area.h - L.bounds.h * v.k - 60); v.x = (area.w - L.bounds.w * v.k) / 2; v.y = clamp(v.y, bot, top); return v; }
    const b = L.bounds, m = 60;
    v.x = clamp(v.x, area.w / 2 - (b.x + b.w) * v.k - m, area.w / 2 - b.x * v.k + m);
    v.y = clamp(v.y, area.h / 2 - (b.y + b.h) * v.k - m, area.h / 2 - b.y * v.k + m);
    return v;
  }
  function viewBox(b, padPx, cap) {
    const k = clamp(Math.min((area.w - 2 * padPx) / b.w, (area.h - 2 * padPx) / b.h), kMin(), cap || K_MAX);
    return {k, x: area.w / 2 - (b.x + b.w / 2) * k, y: area.h / 2 - (b.y + b.h / 2) * k};
  }
  /** 상자의 맨 위부터 읽을 수 있는 배율로 */
  function viewRead(b, lo, hi) {
    const k = clamp((area.w - 28) / b.w, lo, hi);
    return {k, x: b.w * k < area.w ? area.w / 2 - (b.x + b.w / 2) * k : 14 - b.x * k, y: 14 - b.y * k};
  }
  const READ = [.52, .82];
  const zoomLane = (id, ms) => flyTo(viewRead(L.lanes[id], ...READ), ms);
  function zoomBig(id, ms) { const b = L.bigs[id], v = viewRead({x: b.x, y: b.y, w: Math.min(b.w, 1900), h: b.h}, .45, .72); flyTo(v, ms); }
  function zoomUnit(code, ms) { const b = L.units[code]; flyTo(viewRead({...b, y: b.y - 20}, .45, .95), ms); }
  const zoomHead = (id, ms) => { const h = L.heads.find(q => q.id === id); if (h) flyTo({k: sheetK(), x: 0, y: -h.y * sheetK() + 6}, ms); };
  const goField = (id, ms) => mode === 'sheet' ? zoomHead(id, ms) : zoomLane(id, ms);
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  function path(a, b) {
    const cx = area.w / 2, cy = area.h / 2, p = {x: (cx - a.x) / a.k, y: (cy - a.y) / a.k}, q = {x: (cx - b.x) / b.k, y: (cy - b.y) / b.k}, l0 = Math.log(a.k), l1 = Math.log(b.k);
    return e => { const k = Math.exp(l0 + (l1 - l0) * e); return {k, x: cx - (p.x + (q.x - p.x) * e) * k, y: cy - (p.y + (q.y - p.y) * e) * k}; };
  }
  let fly = 0;
  function stop() { cancelAnimationFrame(fly); fly = 0; aim = null; if (morph) morph.cam = false; }
  function flyTo(t, ms) {
    stop(); hold(t);
    if (reduce || ms === 0) { Object.assign(view, t); redraw(); return; }
    aim = t; const p = path({...view}, t), t0 = performance.now(), dur = ms || 480;
    const step = now => { const u = clamp((now - t0) / dur, 0, 1); Object.assign(view, p(ease(u))); touch(); fly = u < 1 ? requestAnimationFrame(step) : 0; if (!fly) aim = null; };
    fly = requestAnimationFrame(step);
  }
  function zoomAt(f, sx, sy) {
    if (mode === 'sheet' && !chain) return;
    const k = clamp(view.k * f, kMin(), K_MAX), r = k / view.k;
    view.x = sx - (sx - view.x) * r; view.y = sy - (sy - view.y) * r; view.k = k; hold(view); touch();
  }
  function pan(dx, dy) { view.x += dx; view.y += dy; hold(view); touch(); }
  function focusNode(id, ms) {
    const p = L.nodes[id]; if (!p) return;
    if (mode === 'sheet' && !chain) { flyTo({k: sheetK(), x: 0, y: area.h * .3 - p.y * sheetK()}, ms); return; }
    const k = clamp(Math.max(view.k, Math.min(1, (area.w - 40) / p.w)), .62, 1.1);
    flyTo({k, x: area.w / 2 - (p.x + p.w / 2) * k, y: area.h / 2 - (p.y + p.h / 2) * k}, ms);
  }

  // ───────── 배치 바꾸기: 카드가 새 자리로 날아간다 ─────────
  let morph = null;
  function nearest() {
    const wx = (area.w / 2 - view.x) / view.k, wy = (area.h / 2 - view.y) / view.k; let b = null, bd = Infinity;
    for (const d of drawList) { if (d.a < .5) continue; const q = Math.hypot(d.x + d.w / 2 - wx, d.y + d.h / 2 - wy); if (q < bd) { bd = q; b = d.n.id; } }
    return b;
  }
  /** o: {ms, view(L) → 갈 곳(없으면 붙잡은 공식이 화면에서 제자리), anchor} */
  function relayout(o) {
    o = o || {};
    if (morph) finish();
    const anchor = o.anchor || cur || nearest(), A = anchor && all.get(anchor), sx = A ? A.x * view.k + view.x : 0, sy = A ? A.y * view.k + view.y : 0;
    const old = regions.filter(r => r.a > 0).slice(-1);
    L = layoutNow(); area = visibleArea();
    const R = regionsOf(), lag = [0, .1, .2, .24], span = 1 - .24, moves = [];
    for (const d of all.values()) {
      const p = L.nodes[d.n.id], on = !!p, was = d.a > .01;
      if (!on && !was) { d.a = 0; continue; }
      moves.push({d, lag: lag[FG.tierOf(d.n)], a0: was ? d.a : 0, a1: on ? 1 : 0, x0: was ? d.x : p.x, y0: was ? d.y : p.y - 46, w0: was ? d.w : p.w, h0: was ? d.h : p.h,
        x1: on ? p.x : d.x, y1: on ? p.y : d.y, w1: on ? p.w : d.w, h1: on ? p.h : d.h});
    }
    drawList = moves.map(m => m.d);
    const to = o.view ? hold(o.view(L)) : null, cam = to ? path({...view}, to) : null, hold1 = !to && A && L.nodes[anchor];
    const place = t => {
      for (const m of moves) { const q = ease(clamp((t - m.lag) / span, 0, 1)), d = m.d; d.x = m.x0 + (m.x1 - m.x0) * q; d.y = m.y0 + (m.y1 - m.y0) * q; d.w = m.w0 + (m.w1 - m.w0) * q; d.h = m.h0 + (m.h1 - m.h0) * q; d.a = m.a0 + (m.a1 - m.a0) * q; }
    };
    const end = () => {
      place(1);
      if (!morph || morph.cam) { if (to) Object.assign(view, to); else if (hold1) { view.x = sx - A.x * view.k; view.y = sy - A.y * view.k; } }   // 사용자가 끼어들지 않았으면 가려던 곳까지
      morph = null; regions = [R]; drawList = D.nodes.map(n => all.get(n.id)).filter(d => d.a > .5);
      buildMini(); hold(view); post(true);
    };
    buildChips(); syncButtons();
    const ms = reduce || o.ms === 0 ? 0 : o.ms || 820;
    if (!ms) { end(); return; }
    const t0 = performance.now();
    hov = tipAt = null; let nF = 0;
    morph = {cam: true, end};
    const step = now => {
      if (!morph || morph.end !== end) return;
      const slow = ++nF === 5 && now - t0 > 5 * 75, t = slow ? 1 : clamp((now - t0) / ms, 0, 1); place(t);   // 그리기가 벅차면 바로 끝낸다
      regions = (old[0] ? [{...old[0], a: 1 - Math.min(1, t * 1.8)}] : []).concat({...R, a: Math.min(1, t * 1.6)});
      if (morph.cam) { if (cam) Object.assign(view, cam(ease(t))); else if (hold1) { view.x = sx - A.x * view.k; view.y = sy - A.y * view.k; } }
      if (t < 1) { redraw(); requestAnimationFrame(step); } else end();
    };
    requestAnimationFrame(step);
  }
  function finish() { if (morph) morph.end(); }

  function setMode(m, o) {
    o = o || {};
    if (m === mode && !chain) return;
    const id = cur || (view.k > .25 ? nearest() : null), fromSheet = mode === 'sheet' || chain;
    chain = null; mode = m; store.set('mode', m);
    relayout({ms: o.ms, anchor: id, view: o.view || (m === 'sheet' || fromSheet ? q => around(q, id) : view.k < .25 ? q => viewBox(q.bounds, 16) : null)});
    if (panelMode === 'outline') showOutline(); else if (panelMode === 'node') refreshCrumb();
    if (o.push !== false) pushHash();
  }
  /** 공식 id 가 잘 보이는 자리 */
  function around(q, id) {
    const p = id && q.nodes[id];
    if (mode === 'sheet' && !chain) return {k: sheetK(), x: 0, y: p ? area.h * .3 - p.y * sheetK() : 0};
    if (!p) return firstView();
    const k = clamp(area.w / 1500, .55, .85); return {k, x: area.w / 2 - (p.x + p.w / 2) * k, y: area.h * .42 - p.y * k};
  }
  function firstView() {
    if (mode === 'sheet') return {k: sheetK(), x: 0, y: 0};
    if (mode === 'field') return viewRead(L.lanes.motion, ...READ);
    const b = L.bigs[D.bigUnits[0].id]; return viewRead({x: b.x, y: L.subjects[D.subjects[0].id].y + 60, w: Math.min(b.w, 1900), h: b.h}, .45, .72);
  }
  async function setExam(on, o) {
    o = o || {};
    if (on === exam) return;
    if (on && !EXAM) {
      $('examBtn').classList.add('busy');
      try { await loadExam(); } catch (e) { $('examBtn').classList.remove('busy'); say('임용 공식을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
      $('examBtn').classList.remove('busy');
    }
    exam = on; store.set('exam', on ? '1' : '0');
    if (!on && cur && all.get(cur).n.ext) deselect(false);
    if (!on && chain && all.get(chain).n.ext) chain = null;
    setData(); if (cur) pick(cur);
    if (o.quiet) return;
    relayout({ms: o.ms});
    if (panelMode === 'outline') showOutline(); else if (panelMode === 'node') showNode(cur, true);
    say(on ? '임용 공식을 켰어요. 고교 공식 아래로 이어져요.' : '임용 공식을 껐어요.');
    if (o.push !== false) pushHash();
  }
  function setChain(id, o) {
    goneHint();
    chain = id; if (id && cur !== id) { cur = id; pick(id); }
    if (narrow.matches) panel.classList.remove('full');
    relayout({ms: o && o.ms, anchor: cur, view: id ? q => { const b = q.bounds, v = viewBox({x: b.x, y: b.y - 40, w: b.w, h: b.h + 110}, 16, 1); if (v.k >= .42) return v; const p = q.nodes[id], k = clamp(area.w / (b.w + 60), .42, .8); return {k, x: area.w / 2 - (p.x + p.w / 2) * k, y: area.h * .5 - p.y * k}; } : q => around(q, cur)});
    if (panelMode === 'node') showNode(cur, true);
  }

  // ───────── 고르기 ─────────
  function pick(id) {
    const anc = FG.ancestors(IX, id), kids = new Set(IX.outE.get(id).map(e => e.to)), ch = new Set(anc); ch.add(id);
    sel = {anc, kids, chain: ch, on: new Set([...ch, ...kids])};
  }
  function select(id, o) {
    o = o || {};
    if (!IX.byId.has(id)) return;
    const first = panel.hidden; cur = id; pick(id); goneHint();
    showNode(id);
    if (chain && chain !== id) { setChain(id); if (o.push) pushHash(); return; }
    area = visibleArea();
    if (mode === 'sheet' && first && !narrow.matches) { relayout({anchor: id, ms: 320}); if (o.push) pushHash(); return; }
    post(); if (o.push) pushHash();
    const p = L.nodes[id], x = p.x * view.k + view.x, y = p.y * view.k + view.y, inView = x > 6 && y > 40 && x + p.w * view.k < area.w - 6 && y + p.h * view.k < area.h - 6;
    if (!(o.soft && inView && view.k >= .3)) focusNode(id, o.ms);
  }
  /** 다른 곳으로 옮겨 갈 때: 고른 것을 잊어 그곳이 흐리지 않게 한다(목차는 열어 둔다) */
  function forget() { if (!cur) return; if (panelMode === 'node') deselect(false); else { cur = null; sel = null; post(); } finish(); }
  function deselect(push) {
    const wasPanel = !panel.hidden; cur = null; sel = null; closePanel(); area = visibleArea();
    if (chain) { chain = null; relayout({view: q => around(q, nearest())}); }
    else if (mode === 'sheet' && wasPanel && !narrow.matches) relayout({anchor: nearest(), ms: 320});
    else post();
    if (push) pushHash();
  }

  // ───────── 손 · 마우스 · 글쇠 ─────────
  const pts = new Map(); let drag = null, pinch = null, moved = false, vel = [], hintGone = false;
  const goneHint = () => { if (!hintGone) { hintGone = true; $('hint').classList.add('gone'); } };
  const at = e => { const r = map.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  const hit = p => {
    const x = (p.x - view.x) / view.k, y = (p.y - view.y) / view.k, m = Math.min(26, 7 / view.k);
    let b = null, bd = Infinity;
    for (const d of drawList) { if (d.a < .5) continue; const dx = Math.max(d.x - x, 0, x - d.x - d.w), dy = Math.max(d.y - y, 0, y - d.y - d.h), q = Math.hypot(dx, dy); if (q <= m && q < bd) { b = d; bd = q; } }
    return b && b.n.id;
  };
  const startPinch = () => { const [p, q] = [...pts.values()]; pinch = {d: Math.max(20, Math.hypot(p.x - q.x, p.y - q.y)), k: view.k, mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2, vx: view.x, vy: view.y}; drag = null; };
  layers.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stop(); pts.set(e.pointerId, at(e)); if (pts.size === 1) moved = false; vel = [];
    hov = tipAt = null;
    const p = at(e); if (pts.size === 1) drag = {x: p.x, y: p.y, id: e.pointerId}; else if (pts.size === 2) startPinch();
  });
  layers.addEventListener('pointermove', e => {
    const p = at(e);
    if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') hover(p); return; }
    pts.set(e.pointerId, p);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, sheet = mode === 'sheet' && !chain;
      const k = sheet ? view.k : clamp(pinch.k * d / pinch.d, kMin(), K_MAX), f = k / pinch.k;
      view.k = k; view.x = mx - (pinch.mx - pinch.vx) * f; view.y = my - (pinch.my - pinch.vy) * f; hold(view); moved = true; goneHint(); touch();
    } else if (drag && e.pointerId === drag.id) {
      const dx = p.x - drag.x, dy = p.y - drag.y;
      if (!moved) { if (Math.hypot(dx, dy) < 6) return; moved = true; layers.classList.add('drag'); try { layers.setPointerCapture(e.pointerId); } catch (_) {} goneHint(); }
      drag.x = p.x; drag.y = p.y; vel.push([performance.now(), dx, dy]); if (vel.length > 8) vel.shift(); pan(dx, dy);
    }
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size < 2) pinch = null;
    if (pts.size === 1) { const [[id, p]] = [...pts.entries()]; drag = {x: p.x, y: p.y, id}; vel = []; return; }
    if (pts.size) return;
    drag = null; layers.classList.remove('drag');
    if (moved) glide();
  };
  // 고르기는 click 에서: pointerup 에서 하면 막 올라온 시트가 같은 손가락의 click 을 받아 엉뚱한 단추가 눌린다
  layers.addEventListener('click', e => { if (moved) { moved = false; return; } const p = at(e), id = hit(p); if (id) select(id, {push: true, soft: true}); else tapEmpty(p); });
  layers.addEventListener('pointerup', up); layers.addEventListener('pointercancel', up);
  layers.addEventListener('pointerleave', () => hover(null));
  /** 손을 뗀 뒤 미끄러지기 */
  function glide() {
    const now = performance.now(), r = vel.filter(v => now - v[0] < 90); if (reduce || r.length < 2) return;
    const dt = Math.max(16, now - r[0][0]); let vx = r.reduce((a, v) => a + v[1], 0) / dt, vy = r.reduce((a, v) => a + v[2], 0) / dt, last = now;
    if (Math.hypot(vx, vy) < .15) return;
    const step = t => { const q = Math.min(40, t - last); last = t; pan(vx * q, vy * q); const f = Math.exp(-q / 320); vx *= f; vy *= f; fly = Math.hypot(vx, vy) > .02 ? requestAnimationFrame(step) : 0; };
    fly = requestAnimationFrame(step);
  }
  function tapEmpty(p) {
    const x = (p.x - view.x) / view.k, y = (p.y - view.y) / view.k, inn = b => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    if (!chain && view.k < .4 && mode === 'field') { const f = D.fields.find(q => inn(L.lanes[q.id])); if (f) { const v = viewRead(L.lanes[f.id], ...READ); v.y = p.y - y * v.k; flyTo(v, 520); return; } }
    if (!chain && view.k < .4 && mode === 'unit') { const u = D.units.find(q => inn(L.units[q.code])); if (u) { zoomUnit(u.code, 520); return; } }
    if (cur && !chain) deselect(true);
  }
  function hover(p) {
    const id = p && !morph ? hit(p) : null; tipAt = p; layers.style.cursor = id ? 'pointer' : '';
    if (id !== hov || (id && view.k < .6)) { hov = id; redraw(); }
  }
  layers.addEventListener('wheel', e => {
    e.preventDefault(); stop(); goneHint(); tipAt = null;
    const u = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1, p = at(e);
    if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-clamp(e.deltaY * u, -120, 120) * (Math.abs(e.deltaY * u) < 40 ? .012 : .004)), p.x, p.y);
    else if (e.shiftKey && !e.deltaX) pan(-e.deltaY * u, 0); else pan(-e.deltaX * u, -e.deltaY * u);
  }, {passive: false});
  for (const t of ['gesturestart', 'gesturechange']) map.addEventListener(t, e => e.preventDefault());   // 사파리가 화면 전체를 키우지 않게
  layers.addEventListener('dblclick', e => { const p = at(e); if (!hit(p)) zoomAt(1.6, p.x, p.y); });
  layers.addEventListener('keydown', e => {
    const q = {ArrowLeft: [110, 0], ArrowRight: [-110, 0], ArrowUp: [0, 110], ArrowDown: [0, -110], PageDown: [0, -.85 * area.h], PageUp: [0, .85 * area.h]}[e.key];
    if (q) { stop(); pan(...q); } else if (e.key === '+' || e.key === '=') zoomAt(1.25, area.w / 2, area.h / 2); else if (e.key === '-') zoomAt(.8, area.w / 2, area.h / 2); else if (e.key === '0') overview(); else return;
    e.preventDefault();
  });
  const overview = () => mode === 'sheet' && !chain ? flyTo({k: sheetK(), x: 0, y: 0}, 500) : flyTo(viewBox(L.bounds, 16), 600);
  $('zin').addEventListener('click', () => zoomAt(1.35, area.w / 2, area.h / 2));
  $('zout').addEventListener('click', () => zoomAt(1 / 1.35, area.w / 2, area.h / 2));
  $('zfit').addEventListener('click', overview);
  // 작은 지도: 누르거나 끌면 그리로
  let miniDown = false;
  const miniGo = e => { const r = miniEl.getBoundingClientRect(), x = (e.clientX - r.left) / P.mini.k, y = (e.clientY - r.top) / P.mini.k; stop(); view.x = area.w / 2 - x * view.k; view.y = area.h / 2 - y * view.k; hold(view); touch(); };
  miniEl.addEventListener('pointerdown', e => { miniDown = true; miniEl.setPointerCapture(e.pointerId); goneHint(); if (view.k < .3) view.k = .55; miniGo(e); });
  miniEl.addEventListener('pointermove', e => { if (miniDown) miniGo(e); });
  for (const t of ['pointerup', 'pointercancel']) miniEl.addEventListener(t, () => { miniDown = false; });
  function buildMini() {
    miniEl.hidden = !!chain || mode === 'sheet';
    if (!miniEl.hidden) P.miniBuild(L, drawList, narrow.matches ? 116 : 190, narrow.matches ? 96 : 150);
  }

  // ───────── 바로 가기 단추(분야 · 영역) ─────────
  function buildChips() {
    const key = mode + exam; if (key === chipKey) return; chipKey = key;
    if (mode === 'unit') chips.innerHTML = D.subjects.map(s => `<span class="fm-chg">${esc(s.name)}</span>` + D.bigUnits.filter(b => b.subject === s.id).map(b => `<button type="button" class="c${b.color}" data-big="${b.id}">${esc(b.name)}</button>`).join('')).join('');
    else chips.innerHTML = laneOrder().map(id => { const f = fieldById(id); return `<button type="button" class="c${groupById(f.group).color}" data-field="${id}">${esc(f.name)}</button>`; }).join('');
    active = '';
  }
  chips.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; goneHint();
    const go = () => b.dataset.field ? goField(b.dataset.field, 560) : zoomBig(b.dataset.big, 560);
    if (chain) { chain = null; relayout({ms: 0, view: q => around(q, cur)}); } finish(); forget(); go();
  });
  let whereT = 0, active = '';
  function whereSoon() { if (!whereT) whereT = setTimeout(() => { whereT = 0; where(); }, 140); }
  function where() {
    if (!L || chain || morph) return;
    const x = (area.w / 2 - view.x) / view.k, y = (Math.min(area.h * .4, 260) - view.y) / view.k; let id = '';
    if (mode === 'field') { let bd = Infinity; for (const f of D.fields) { const b = L.lanes[f.id], d = Math.max(b.x - x, 0, x - b.x - b.w); if (d < bd) { bd = d; id = f.id; } } }
    else if (mode === 'sheet') id = (L.heads.filter(h => h.y <= y).pop() || L.heads[0]).id;
    else { let bd = Infinity; for (const g of D.bigUnits) { const b = L.bigs[g.id], d = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)); if (d < bd) { bd = d; id = g.id; } } }
    if (id === active) return; active = id;
    for (const b of chips.querySelectorAll('button')) {
      const on = (b.dataset.field || b.dataset.big) === id; b.setAttribute('aria-current', String(on));
      if (on) chips.scrollTo({left: b.offsetLeft - chips.clientWidth / 2 + b.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth'});
    }
  }
  function syncButtons() {
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    $('examBtn').setAttribute('aria-checked', String(exam)); $('chainBar').hidden = !chain; document.body.classList.toggle('is-sheet', mode === 'sheet' && !chain); document.body.classList.toggle('is-exam', exam);
    if (chain) $('chainName').textContent = `「${IX.byId.get(chain).name}」의 뿌리`;
  }
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { finish(); setMode(b.dataset.mode); }));
  $('examBtn').addEventListener('click', () => { finish(); setExam(!exam); });
  $('chainOut').addEventListener('click', () => { finish(); setChain(null); });
  let sayT = 0;
  function say(t) { const s = $('say'); s.textContent = t; s.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => s.classList.remove('on'), 2600); }

  // ───────── 자세히 패널 ─────────
  let katexJob = null, panelMode = null;
  const needKatex = () => window.katex ? Promise.resolve() : katexJob || (katexJob = new Promise((ok, no) => { const s = document.createElement('script'); s.src = $('katexSrc').href; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }));
  const tex = (t, display) => { if (!window.katex) return '<span class="wait">…</span>'; try { return katex.renderToString(t, {throwOnError: false, displayMode: !!display, strict: 'ignore', output: 'html'}); } catch (e) { return esc(t); } };
  const roleText = n => n.role === 'basis' ? `출발점 · ${n.basis.type}` : ROLE[n.role];
  const closeBtn = '<button type="button" class="p-close" data-close aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>';
  function openPanel(m) { panelMode = m; panel.hidden = false; document.body.classList.add('panel-open'); $('outlineBtn').setAttribute('aria-expanded', String(m === 'outline')); }
  function closePanel() { panel.hidden = true; panelMode = null; panel.classList.remove('full'); document.body.classList.remove('panel-open'); $('outlineBtn').setAttribute('aria-expanded', 'false'); }
  function chip(id, extra, cls) {
    const n = IX.byId.get(id); if (!n) return '';
    return `<button type="button" class="fm-chip ${n.role} ${n.ext ? 'ext' : ''} ${cls || ''}" data-go="${esc(id)}"><i></i><span class="nm">${esc(n.name)}</span>${extra ? `<small>${esc(extra)}</small>` : ''}</button>`;
  }
  function crumb(n) {
    const u = IX.unitOf.get(n.unit), b = IX.bigOf.get(u.big), s = IX.subjOf.get(b.subject), f = fieldById(n.field), g = groupById(f.group), sep = '<span aria-hidden="true">›</span>';
    const std = u.std ? `<span class="p-std">${u.std.map(x => `[${x}]`).join(' ')}</span>` : '';
    const a = `<div class="p-crumb"><span>${esc(s.name)}</span>${sep}<span>${esc(b.name)}</span>${sep}<button type="button" data-fit-unit="${u.code}">${esc(u.name)}</button>${std}</div>`;
    const c = `<div class="p-crumb"><span>${esc(g.name)}</span>${sep}<button type="button" data-fit-field="${f.id}">${esc(f.name)}</button></div>`;
    return `<div class="p-crumbs">${mode === 'unit' ? a + c : c + a}</div>`;
  }
  const refreshCrumb = () => { const c = panelIn.querySelector('.p-crumbs'); if (c && cur) c.outerHTML = crumb(IX.byId.get(cur)); };
  function stepHtml(n, st, i) {
    const uses = (st.uses || []).map(u => { const e = IX.inE.get(n.id).find(x => x.from === u); return chip(u, e ? D.kinds[e.kind] : '', 'up'); }).join('');
    return `<li class="${i === n.steps.length - 1 ? 'done' : ''}">${st.tex ? `<div class="s-tex">${tex(st.tex, true)}</div>` : ''}<p class="s-say">${esc(st.say)}</p>${uses ? `<div class="s-uses">${uses}</div>` : ''}</li>`;
  }
  function stepsBlock(n) {
    const t = n.steps.length, k = Math.min(reveal.get(n.id) || 1, t);
    let h = `<ol class="p-steps" id="steps">${n.steps.slice(0, k).map((s, i) => stepHtml(n, s, i)).join('')}</ol><div class="p-more">`;
    if (k < t) h += `<button type="button" class="btn go" data-next>다음 줄 펼치기 <span class="num">(${k}/${t})</span></button><button type="button" class="btn" data-all>모두 펼치기</button>`;
    else if (t > 1) h += '<button type="button" class="btn" data-reset>처음부터 한 줄씩</button>';
    return h + '</div>';
  }
  const SCOPE = {deep: '심화', out: '2022 밖'};
  function showNode(id, keep) {
    if (!window.katex) needKatex().then(() => { if (panelMode === 'node' && cur === id) showNode(id, true); }).catch(() => {});
    const n = IX.byId.get(id), y = panelIn.scrollTop;
    let h = `<div class="p-top c${all.get(id).c}">${crumb(n)}${closeBtn}</div><div class="p-tags"><span class="p-role ${n.role}">${esc(roleText(n))}</span>`;
    if (n.level === 'exam') h += '<span class="p-tag ex">임용 물리</span>';
    if (n.scope) h += `<span class="p-tag ${n.scope}">${SCOPE[n.scope]}</span>`;
    h += `</div><h2>${esc(n.name)}</h2><div class="p-tex">${tex(n.tex, true)}</div>`;
    if (n.forms) h += `<div class="p-forms">다른 꼴 ${n.forms.map(f => `<span class="f">${tex(f)}</span>`).join('')}</div>`;
    if (n.scope) h += `<p class="p-why"><b>2022 개정에서는</b> ${esc(n.why || '성취기준에 따로 나오지 않거나 정성적으로만 다루는 내용이다. 유도를 잇거나 이해를 돕기 위해 심화로 두었다.')}</p>`;
    if (n.exam) h += `<p class="p-why ex"><b>기출 소재</b> ${n.exam.map(x => `${x.slice(0, 4)}학년도 전공${x[4]}`).join(' · ')}</p>`;
    if (n.role === 'basis') h += `<h3>출발점 <small>유도하지 않고 정하거나 실험으로 확인한 것</small></h3><div class="p-basis"><div><b>무엇을 정한 것인지</b>${esc(n.basis.what)}</div><div><b>무엇으로 확인하는지</b>${esc(n.basis.check)}</div></div>`;
    else {
      h += `<button type="button" class="btn p-chain" data-chain>${chain === id ? '지도로 돌아가기' : '이 공식의 뿌리만 모아 보기'}</button>`;
      h += `<h3>유도 과정 <small>${n.steps.length}줄 · 칩을 누르면 그 공식으로</small></h3><div id="stepsWrap">${stepsBlock(n)}</div>`;
      const roots = [...FG.ancestors(IX, id)].filter(a => IX.byId.get(a).role === 'basis');
      h += `<h3>뿌리가 되는 출발점 <small>${roots.length}개</small></h3><div class="p-chips">${roots.map(r => chip(r, '', 'up')).join('')}</div>`;
    }
    if (n.calc) h += `<details class="p-calc"><summary>참고: 미적분으로 보면</summary>${n.calc.map(s => `<div class="s-tex">${tex(s.tex, true)}</div><p>${esc(s.say)}</p>`).join('')}</details>`;
    if (n.note) h += `<p class="p-note">${esc(n.note)}</p>`;
    const outs = IX.outE.get(id), hs = outs.filter(e => !IX.byId.get(e.to).ext), ex = outs.filter(e => IX.byId.get(e.to).ext);
    if (hs.length) h += `<h3>이 공식에서 이어지는 것 <small>${hs.length}개</small></h3><div class="p-chips">${hs.map(e => chip(e.to, D.kinds[e.kind], 'down')).join('')}</div>`;
    if (ex.length) h += `<h3>임용 물리로 이어지는 것 <small>${ex.length}개</small></h3><div class="p-chips">${ex.map(e => chip(e.to, D.kinds[e.kind], 'down')).join('')}</div>`;
    if (n.concepts && n.concepts.length) h += `<h3>관련 개념 실험</h3><ul class="p-concepts">${n.concepts.map(cid => { const c = concepts.get(cid), name = c ? c.concept.split(':')[0] : cid; return built.has(cid) && c ? `<li><a href="../${c.unit_code}/${pad(c.no)}/"><span>${esc(name)}</span><em>실험 열기 →</em></a></li>` : `<li><span class="c"><span>${esc(name)}</span><em>준비 중</em></span></li>`; }).join('')}</ul>`;
    panelIn.innerHTML = h; openPanel('node'); panelIn.scrollTop = keep ? y : 0;
  }
  const tiers = ns => [['출발점 (정의·법칙)', n => !n.ext && n.role === 'basis'], ['유도', n => !n.ext && n.role === 'derived'], ['응용', n => !n.ext && n.role === 'applied'], ['임용 · 2022 밖', n => n.ext]].map(([t, f]) => { const r = ns.filter(f); return r.length ? `<div><h4>${t}</h4><div class="p-chips">${r.map(x => chip(x.id)).join('')}</div></div>` : ''; }).join('');
  function showOutline() {
    const sec = (key, attr, name, sub, ns, about) => `<details class="o-unit"${cur && ns.some(n => n.id === cur) ? ' open' : ''}><summary><span>${esc(name)}${sub ? `<i>${esc(sub)}</i>` : ''}</span><small>${ns.length}</small><span class="go" data-fit-${attr}="${key}" role="button" tabindex="0">보기</span></summary><div class="o-list">${about ? `<p class="o-ab">${esc(about)}</p>` : ''}${tiers(ns)}</div></details>`;
    let h = `<div class="p-top"><div class="p-crumbs"><div class="p-crumb">목차 · ${mode === 'unit' ? '2022 개정 성취기준 차례' : '분야 차례'}</div></div>${closeBtn}</div>`;
    if (mode === 'unit') for (const s of D.subjects) {
      h += `<section class="o-subj"><h2>${esc(s.name)} <small>${esc(s.kind)}</small></h2>`;
      for (const b of D.bigUnits.filter(x => x.subject === s.id)) {
        h += `<div class="o-big c${b.color}"><h3>${b.roman} ${esc(b.name)}</h3>`;
        for (const u of D.units.filter(x => x.big === b.id)) { const ns = D.nodes.filter(x => x.unit === u.code), std = u.std ? u.std.map(x => `[${x}]`).join(' ') : ''; h += ns.length ? sec(u.code, 'unit', u.name, std, ns) : `<p class="o-none">${esc(u.name)} <i>${std}</i><br>${esc(u.note || '')}</p>`; }
        h += '</div>';
      }
      h += '</section>';
    } else for (const g of D.fieldGroups) h += `<div class="o-big c${g.color}"><h3>${esc(g.name)}</h3>${D.fields.filter(f => f.group === g.id).map(f => sec(f.id, 'field', f.name, '', D.nodes.filter(x => x.field === f.id), f.about)).join('')}</div>`;
    if (mode === 'unit') h += '<p class="o-src">교육부 고시 제2022-33호 [별책 9] 과학과 교육과정</p>';
    panelIn.innerHTML = h; openPanel('outline'); panelIn.scrollTop = 0; area = visibleArea(); redraw();
  }
  panelIn.addEventListener('click', e => {
    const t = e.target, go = t.closest('[data-go]');
    if (go) { select(go.dataset.go, {push: true}); if (narrow.matches) panel.classList.remove('full'); return; }
    if (t.closest('[data-close]')) { if (panelMode === 'node') deselect(true); else { closePanel(); area = visibleArea(); redraw(); } return; }
    if (t.closest('[data-chain]')) { finish(); setChain(chain === cur ? null : cur); return; }
    const u = t.closest('[data-fit-unit]'), f = t.closest('[data-fit-field]');
    if (u || f) {
      e.preventDefault(); finish(); if (narrow.matches) panel.classList.remove('full');
      const inOutline = panelMode === 'outline';
      if (u) { if (mode !== 'unit' || chain) setMode('unit', {ms: 0}); if (inOutline) forget(); zoomUnit(u.dataset.fitUnit, 560); }
      else { if (mode === 'unit' || chain) setMode('field', {ms: 0}); if (inOutline) forget(); goField(f.dataset.fitField, 560); }
      return;
    }
    if (!cur) return;
    const n = IX.byId.get(cur);
    if (t.closest('[data-next]')) { reveal.set(cur, (reveal.get(cur) || 1) + 1); steps(n, true); } else if (t.closest('[data-all]')) { reveal.set(cur, n.steps.length); steps(n); } else if (t.closest('[data-reset]')) { reveal.set(cur, 1); steps(n); }
  });
  panelIn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.go[role="button"]')) { e.preventDefault(); e.target.click(); } });
  function steps(n, scroll) {
    $('stepsWrap').innerHTML = stepsBlock(n); if (!scroll) return;
    const li = $('steps').lastElementChild, nx = panelIn.querySelector('[data-next]'); if (li) li.scrollIntoView({block: 'nearest', behavior: reduce ? 'auto' : 'smooth'}); if (nx) nx.focus({preventScroll: true});
  }
  $('outlineBtn').addEventListener('click', () => { if (panelMode === 'outline') { if (cur) showNode(cur); else { closePanel(); area = visibleArea(); redraw(); } } else showOutline(); });
  (function grip() {
    const g = $('grip'); let y0 = null;
    g.addEventListener('pointerdown', e => { y0 = e.clientY; g.setPointerCapture(e.pointerId); });
    g.addEventListener('pointerup', e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; if (Math.abs(d) < 6) panel.classList.toggle('full'); else if (d < -30) panel.classList.add('full'); else if (d > 40) { if (panel.classList.contains('full')) panel.classList.remove('full'); else if (panelMode === 'node') deselect(true); else { closePanel(); area = visibleArea(); redraw(); } } });
  })();

  // ───────── 찾기 ─────────
  let hits = [], hitI = -1;
  const shut = () => { results.hidden = true; qIn.setAttribute('aria-expanded', 'false'); };
  async function showResults() {
    const q = qIn.value.trim(); if (!q) { shut(); return; }
    if (!window.katex) { await needKatex().catch(() => {}); if (qIn.value.trim() !== q) return; }
    hits = FG.search(D, q, 14); hitI = hits.length ? 0 : -1;
    results.innerHTML = hits.length ? hits.map((id, i) => { const n = IX.byId.get(id); return `<li role="option" id="r${i}" data-id="${esc(id)}" aria-selected="${!i}"><span class="r-name">${esc(n.name)}</span><span class="r-unit">${esc(all.get(id).tag)} · ${esc(fieldById(n.field).name)}</span><span class="r-tex">${tex(n.tex)}</span></li>`; }).join('')
      : `<li class="r-none">찾는 공식이 없어요.${exam ? ' 다른 낱말로 찾아보세요.' : ' 대학 수준 공식이면 「임용」을 켜고 다시 찾아보세요.'}</li>`;
    results.hidden = false; qIn.setAttribute('aria-expanded', 'true'); mark();
  }
  function mark() { results.querySelectorAll('li[data-id]').forEach((li, i) => li.setAttribute('aria-selected', String(i === hitI))); if (hitI >= 0) { qIn.setAttribute('aria-activedescendant', 'r' + hitI); const li = $('r' + hitI); if (li) li.scrollIntoView({block: 'nearest'}); } else qIn.removeAttribute('aria-activedescendant'); }
  function choose(id) { shut(); if (narrow.matches) qIn.blur(); finish(); select(id, {push: true}); }
  qIn.addEventListener('input', showResults); qIn.addEventListener('focus', () => { needKatex().catch(() => {}); if (qIn.value.trim()) showResults(); });
  qIn.addEventListener('keydown', e => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) { hitI = (hitI + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(); e.preventDefault(); }
    else if (e.key === 'Enter' && hitI >= 0 && !results.hidden) { choose(hits[hitI]); e.preventDefault(); } else if (e.key === 'Escape') shut();
  });
  results.addEventListener('pointerdown', e => e.preventDefault());
  results.addEventListener('click', e => { const li = e.target.closest('li[data-id]'); if (li) choose(li.dataset.id); });
  document.addEventListener('click', e => { if (!e.target.closest('.fm-search')) shut(); });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== qIn && !e.ctrlKey && !e.metaKey) { qIn.focus(); qIn.select(); e.preventDefault(); }
    else if (e.key === 'Escape' && document.activeElement !== qIn) { if (chain) { finish(); setChain(null); } else if (panelMode === 'node') deselect(true); else if (panelMode) { closePanel(); area = visibleArea(); redraw(); } }
  });

  // ───────── 테마 · 주소 · 크기 ─────────
  const retheme = () => { P.theme(); hovDrawn = null; if (L) buildMini(); redraw(); };
  $('themeBtn').addEventListener('click', () => {
    const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    r.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', r.dataset.theme); retheme();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1)), c = (p.get('c') || '').split(',').map(Number);
    return {any: location.hash.length > 1, m: MODES[p.get('m')], x: p.has('x') ? p.get('x') === '1' : null, f: p.get('f'), c: c.length === 3 && c.every(isFinite) && c[2] > 0 ? c : null};
  }
  const hashStr = () => `#m=${KEY[mode]}${exam ? '&x=1' : ''}${cur ? `&f=${encodeURIComponent(cur)}` : ''}` + (chain ? '' : `&c=${Math.round((area.w / 2 - view.x) / view.k)},${Math.round((area.h / 2 - view.y) / view.k)},${view.k.toFixed(3)}`);
  let hashT = 0;
  function hashSoon() { if (morph) return; clearTimeout(hashT); hashT = setTimeout(() => { try { history.replaceState(null, '', hashStr()); } catch (e) {} }, 400); }
  function pushHash() { clearTimeout(hashT); try { history.pushState(null, '', hashStr()); } catch (e) {} }
  const viewOf = c => { const k = mode === 'sheet' ? sheetK() : clamp(c[2], kMin(), K_MAX); return {k, x: area.w / 2 - c[0] * k, y: area.h / 2 - c[1] * k}; };
  window.addEventListener('popstate', async () => {
    const h = readHash(); finish(); chain = null;
    if (h.x !== null || exam) await setExam(!!h.x, {quiet: true});
    mode = h.m || mode;
    if (h.f && IX.byId.has(h.f)) { cur = h.f; pick(cur); showNode(cur); } else { cur = null; sel = null; closePanel(); }
    relayout({ms: 420, view: q => h.c ? viewOf(h.c) : around(q, cur)});
  });
  let sizeT = 0;
  new ResizeObserver(() => {
    P.resize(map.clientWidth, map.clientHeight); area = visibleArea(); if (!L) return; redraw(); clearTimeout(sizeT);
    sizeT = setTimeout(() => { area = visibleArea(); if (mode === 'sheet' && !chain) relayout({ms: 0, anchor: cur || nearest()}); else { buildMini(); hold(view); touch(); } }, 160);
  }).observe(map);

  // ───────── 시작 ─────────
  async function start() {
    if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = '끌어서 이동 · 두 손가락으로 확대 · 공식을 누르면 유도 과정';
    const h = readHash();
    const [d, g] = await Promise.all([getJSON('formulas.json'), getJSON('formulas.glyphs.json')]);
    BASE = d; P.add(g); P.theme(); P.resize(map.clientWidth, map.clientHeight); area = visibleArea();
    const fonts = P.loadFonts(g, d.nodes.map(n => n.name).join('') + JSON.stringify([d.units, d.fields, d.fieldGroups, d.bigUnits, d.subjects]) + '출발점유도응용정의법칙실험원리모형측정값심화임용밖');
    mode = h.m || MODES[KEY[store.get('mode')]] || 'field';
    const wantX = h.x !== null ? h.x : h.any ? !!(h.f && !d.nodes.some(n => n.id === h.f && n.scope !== 'out')) : store.get('exam') === '1';
    if (wantX) await loadExam().then(() => { exam = true; }).catch(() => {});
    setData(); await Promise.race([fonts, new Promise(r => setTimeout(r, 1500))]);
    if (h.f && IX.byId.has(h.f)) { cur = h.f; pick(cur); showNode(cur); area = visibleArea(); goneHint(); }
    relayout({ms: 0, view: q => h.c && h.m ? viewOf(h.c) : cur ? around(q, cur) : firstView()});
    $('loading').remove(); fonts.then(redraw); setTimeout(goneHint, 9000);
    window.__fm = {view, S: () => ({mode, exam, chain, cur, n: drawList.length, L}), select, setMode, setExam, setChain, all, P, redraw, D: () => D, flyTo, viewBox, area: () => area};   // 확인용
    const later = window.requestIdleCallback || (f => setTimeout(f, 600));
    later(() => { needKatex().catch(() => {}); Promise.all([getJSON('physics_concepts.json').catch(() => ({concepts: []})), getJSON('built.json').catch(() => ({built: []}))]).then(([c, b]) => { concepts = new Map(c.concepts.map(x => [x.id, x])); built = new Set(b.built); if (panelMode === 'node') showNode(cur, true); }); });
  }
  start().catch(err => { console.error(err); const l = $('loading'); if (l) l.textContent = '공식 지도를 불러오지 못했어요. 새로고침해 주세요.'; });
})();
