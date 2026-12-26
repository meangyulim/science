/* 공식 지도 — 화면. 데이터 ../data/formulas.json(2022 개정 네 과목) + 「임용」 키를 켜면 ../data/formulas-exam.json
   계산 formulas-graph.js(FormulaGraph) · 그리기 paint.js(FormulaPaint, 캔버스) · 여기는 과목·보기·움직임·패널·찾기·주소.
   과목(subj): P 물리학 · M 역학과 에너지 · E 전자기와 양자 · G 고급 물리학 · X 임용 물리(키를 켰을 때) · A 전체. 처음에는 물리학.
   색은 과목이 아니라 분야(tone: 역학 mech · 열 heat · 전자기 em · 파동 wave · 현대 물리 modern)를 따른다. 물리 실험실 첫 화면과 같은 색이다.
   보기(mode): 단원별(u) · 분야별(f) · 공식표(s). 과목 × 보기로 무엇을 어떻게 볼지 정한다.
     과목 하나의 단원별과 공식표는 화면 폭에 맞춘 쪽지(flow)라 위아래로만 넘기면 된다. 전체와 분야별은 자유롭게 옮겨 다니는 지도다.
   공식을 고른 뒤 「뿌리만 모아 보기」를 누르면 그 공식의 조상만 모은다(chain). 다른 과목의 공식으로 가면 과목도 따라 바뀐다.
   움직이기: 끌기·휠 = 이동, 두 손가락·Ctrl+휠·단추 = 확대. 어느 배율에서나 수식이 보인다.
   주소: #s=<과목> & m=u|f|s & x=1(임용 켬) & f=<공식 id> 또는 u=<맨 위 단원·분야>(쪽지) 또는 c=<가운데 x>,<가운데 y>,<배율>(지도) */
(function () {
  'use strict';
  const FG = window.FormulaGraph, $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const pad = n => String(n).padStart(2, '0'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = matchMedia('(max-width: 760px)');
  const store = {get(k) { try { return localStorage.getItem('formulas.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('formulas.' + k, v); } catch (e) {} }};
  const map = $('map'), layers = $('layers'), panel = $('panel'), panelIn = $('panelIn'), qIn = $('q'), results = $('results'), chips = $('chips'), miniEl = $('mini');
  const P = window.FormulaPaint.create(layers);
  const ROLE = {basis: '출발점', derived: '유도', applied: '응용'}, LATER = {adv: '고급 물리학', ext: '임용 물리'}, K_MAX = 2.4, DATA = '../data/';
  const MODES = {f: 'field', u: 'unit', s: 'sheet'}, KEY = {field: 'f', unit: 'u', sheet: 's'}, MODE_NAME = {unit: '단원별', field: '분야별', sheet: '공식표'};

  let BASE = null, EXAM = null, D = null, IX = null, L = null, layer = null, tier = null;      // D = 모든 과목(임용은 켰을 때), IX = 그 찾아보기 표, L = 지금 배치, layer = 고교 0 · 고급 1 · 임용 2
  let subj = 'P', V = null, LK = [];           // V = 고른 과목의 데이터, LK = 지금 배치에서 그릴 선 [{from, to, a, b, ref}]
  let mode = 'unit', exam = false, chain = null, cur = null, sel = null, hov = null, tipAt = null;
  let concepts = new Map(), built = new Set();
  const all = new Map();                      // id → {n, it, c(분야 색), tag(귀퉁이 글), sub(과목 이름인가), x, y, w, h, a}
  const view = {x: 0, y: 0, k: 1}, reveal = new Map(), layouts = new Map(), picks = new Map();
  let regions = [], E = [], marks = [], drawList = [], chipKey = '', area = {w: 1, h: 1};

  // ───────── 데이터 ─────────
  const getJSON = f => fetch(DATA + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  const fieldById = id => D.fields.find(f => f.id === id), groupById = id => D.fieldGroups.find(g => g.id === id);
  const subjById = id => D.subjects.find(s => s.id === id), sidOf = id => IX.sidOf(id), unitSid = code => IX.bigOf.get(IX.unitOf.get(code).big).subject;
  function register(nodes, ext) {
    for (const n of nodes) if (!all.has(n.id)) all.set(n.id, {n, it: P.items.get(n.id), c: 'none', tag: '', x: 0, y: 0, w: 1, h: 1, a: 0, ext});
  }
  let examJob = null;
  function loadExam() {
    return examJob || (examJob = Promise.all([getJSON('formulas-exam.json'), getJSON('formulas-exam.glyphs.json')]).then(async ([x, g]) => {
      P.add(g); await P.loadFonts(g, x.nodes.map(n => n.name).join('')); EXAM = x;
    }).catch(e => { examJob = null; throw e; }));
  }
  function setData() {
    D = FG.compose(BASE, exam ? EXAM : null); IX = FG.index(D); layer = FG.layerOf(D); tier = FG.tierOf(D); layouts.clear(); picks.clear();
    register(D.nodes);
    for (const n of D.nodes) { const d = all.get(n.id); d.n = n; d.c = fieldById(n.field).tone; }
    useSubject(subj);
  }
  /** 과목을 고른다(화면은 그대로). 임용은 키를 켰을 때만 */
  function useSubject(s) {
    subj = s === 'A' || D.subjects.some(q => q.id === s) ? s : 'P';
    if (subj === 'A') V = D; else { if (!picks.has(subj)) picks.set(subj, FG.pick(D, subj)); V = picks.get(subj); }
  }
  /** 카드 귀퉁이 글: 여러 과목이 섞여 보일 때는 과목 이름, 한 과목만 볼 때는 심화 · 기출 표시 */
  function setTags() {
    const mixed = !!chain || subj === 'A';
    for (const n of D.nodes) {
      const d = all.get(n.id); d.sub = mixed;
      d.tag = mixed ? subjById(sidOf(n.id)).short : exam && n.exam ? `기출 ${n.exam.length}회` : n.scope === 'deep' ? '심화' : '';
    }
  }
  const size = id => { const it = P.items.get(id); return {w: it.w, h: it.h}; };
  /** 위아래로만 넘기는 쪽지인가: 공식표, 과목 하나의 단원별 */
  const flow = () => !chain && (mode === 'sheet' || (mode === 'unit' && subj !== 'A'));
  const page = () => flow() && mode === 'unit';
  /** 쪽지의 배율. 휴대폰에서도 카드가 두 장씩 놓이게 */
  const pageK = () => narrow.matches ? Math.min(.84, map.clientWidth / 464) : 1;
  function layoutNow() {
    if (chain) return FG.chainLayout(D, size, chain);
    const keep = (key, make) => { if (!layouts.has(key)) layouts.set(key, make()); return layouts.get(key); };
    const o = {names: id => IX.byId.get(id).name, textW: P.textW};
    if (mode === 'field') return keep('field' + subj, () => FG.fieldLayout(V, size, o));
    if (mode === 'unit' && subj === 'A') return keep('unit', () => FG.layout(V, size));
    if (mode === 'unit') { const w = Math.round(Math.min(1800, map.clientWidth / pageK())); return keep(`page${subj}${w}`, () => FG.pageLayout(V, size, w, narrow.matches ? {...o, ...FG.GP_PHONE} : o)); }
    const w = Math.round(visibleArea().w / pageK());
    return keep(`sheet${subj}${w}`, () => subj === 'A' ? FG.sheetLayout(V, size, w, V.fields.map(f => f.id)) : FG.sheetLayout(V, size, w, V.units.map(u => u.code), {by: 'unit'}));
  }

  // ───────── 바탕(상자 · 이름표)과 선 ─────────
  const stdText = u => u.std ? u.std.map(s => `[${s}]`).join(' ') : '';
  const count = f => V.nodes.filter(f).length;
  function regionsOf() {
    const boxes = [], labels = [];
    if (chain) return {a: 1, boxes, labels};
    const refs = () => { for (const r of L.refs || []) labels.push({kind: 'ref', x: r.x, y: r.y, w: r.w, h: r.h, text: IX.byId.get(r.id).name, c: all.get(r.id).c}); };
    if (page()) {
      const s = V.subjects[0], std = V.units.reduce((a, u) => a + (u.std ? u.std.length : 0), 0);
      labels.push({kind: 'title', ...L.title, c: 'none', text: s.name, sub: `${std ? '2022 개정 ' : ''}${s.kind} · ${std ? `성취기준 ${std}개 · ` : ''}공식 ${V.nodes.length}개`, tip: '둥근 이름표는 다른 단원 · 과목에서 온 공식이에요. 누르면 그리로 가요.'});
      for (const g of V.bigUnits) { const b = L.bigs[g.id]; boxes.push({...b, r: 26, c: g.tone, fill: 'soft', line: 1}); labels.push({kind: 'area', ...b, c: g.tone, text: g.name, sub: `공식 ${count(n => IX.unitOf.get(n.unit).big === g.id)}개`}); }
      for (const u of V.units) {
        const b = L.units[u.code], c = IX.bigOf.get(u.big).tone; boxes.push({...b, r: 18, c, fill: 'paper', line: 1});
        labels.push({kind: 'std', ...b, c, text: u.name, sub: stdText(u) || `공식 ${count(n => n.unit === u.code)}개`});
        if (u.note) labels.push({kind: 'note', x: b.x + 18, y: b.y + FG.GP.boxHead, w: b.w - 36, text: u.note});
      }
      refs();
    } else if (mode === 'field') {
      for (const g of V.fieldGroups) {
        const b = L.groups[g.id]; boxes.push({...b, r: 40, c: 'none', fill: 'soft', line: 1});
        labels.push({kind: 'group', x: b.x + 10, y: b.y - 24, w: b.w, text: g.name});
      }
      for (const f of V.fields) {
        const b = L.lanes[f.id], c = f.tone, last = b.ext ? 'ext' : 'adv';
        boxes.push({...b, r: 26, c, fill: 'paper'}, {x: b.x, w: b.w, ...b.basis, c, fill: 'basis'});
        if (b.applied) boxes.push({x: b.x, w: b.w, ...b.applied, c, dash: 1});
        for (const s of ['adv', 'ext']) if (b[s]) boxes.push({x: b.x + 2, y: b[s].y, w: b.w - 4, h: b[s].h - 2, r: s === last ? [0, 0, 24, 24] : 0, c, fill: s === 'adv' ? 'later' : 'basis', dash: 1});
        boxes.push({...b, r: 26, c, line: 1});
        labels.push({kind: 'lane', x: b.x, y: b.y, w: b.w, text: f.name, sub: f.about, c});
        for (const s of ['derived', 'applied', 'adv', 'ext']) if (b[s]) labels.push({kind: 'sec', x: b.x, y: b[s].y, w: b.w, c: LATER[s] ? 'none' : c, text: LATER[s] || ROLE[s], strong: !!LATER[s]});
      }
      refs();
    } else if (mode === 'unit') {
      for (const s of V.subjects) { const b = L.subjects[s.id]; labels.push({kind: 'subject', x: b.x, y: b.y + FG.G.subjTop - 34, w: b.w, c: 'none', text: s.name, sub: s.kind}); }
      for (const g of V.bigUnits) { const b = L.bigs[g.id]; boxes.push({...b, r: 40, c: g.tone, fill: 'soft', line: 1}); labels.push({kind: 'big', x: b.x, y: b.y, w: b.w, c: g.tone, text: g.name}); }
      for (const u of V.units) {
        const b = L.units[u.code]; if (!b) continue;
        const c = IX.bigOf.get(u.big).tone; boxes.push({...b, r: 26, c, fill: 'paper', line: 1});
        labels.push({kind: 'unit', x: b.x, y: b.y, w: b.w, c, text: u.name, sub: stdText(u)});
      }
    } else for (const h of L.heads) {
      const f = subj === 'A' ? fieldById(h.id) : null, u = f ? null : IX.unitOf.get(h.id);
      labels.push({kind: 'head', x: h.x, y: h.y, w: h.w, c: f ? f.tone : IX.bigOf.get(u.big).tone, text: (f || u).name, sub: f ? f.about : stdText(u)});
    }
    return {a: 1, boxes, labels};
  }
  /** 지금 배치에서 그릴 선. a·b = 두 끝의 상자, ref = 이름표에서 나오는 선 */
  function linksOf() {
    const at = e => ({from: e.from, to: e.to, a: L.nodes[e.from], b: L.nodes[e.to]});
    if (chain) return L.edges.map(at);
    if (mode === 'sheet') return [];
    return page() ? L.links : V.edges.map(at).concat(L.links || []);
  }
  /** 선 하나를 그릴 모양으로. t = 'base' | 'cross' | 'ref'(이름표에서) | 'in'(나온 곳) | 'out'(이어지는 곳). 곡선 계산은 처음 한 번만 */
  function edge(t, l) {
    if (!l.g) {
      const p = FG.edgePath(l.a, l.b).match(/-?[\d.]+/g).map(Number), xs = p.filter((v, i) => !(i % 2)), ys = p.filter((v, i) => i % 2), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      l.g = {p, x, y, w, h, s: P.chop(p, w, h)};
    }
    return {...l.g, t};
  }
  /** 다른 분야(단원)로 건너가는 선은 옅은 점선으로 */
  const far = l => { if (chain) return false; const a = IX.byId.get(l.from), b = IX.byId.get(l.to); return mode === 'field' ? a.field !== b.field : a.unit !== b.unit; };
  function buildEdges() {
    E = []; marks = [];
    for (const l of LK) {
      const t = sel && (sel.chain.has(l.to) && sel.anc.has(l.from) ? 'in' : l.from === cur ? 'out' : null);
      if (t && l.ref) marks.push({x: l.a.x, y: l.a.y, w: l.a.w, h: l.a.h, t});
      E.push(edge(t || (l.ref ? 'ref' : far(l) ? 'cross' : 'base'), l));
    }
  }
  /** 지금 배치·고른 것으로 장면을 새로 만든다. fresh = 배치가 달라졌다 */
  function post(fresh) {
    if (morph) return;                                        // 날아가는 중이면 끝날 때 만든다
    document.body.classList.toggle('has-sel', !!sel);
    buildEdges(); P.scene({regions, edges: E, marks, nodes: drawList, sel, cur, sheet: mode === 'sheet' && !chain, bounds: L.bounds}, fresh); redraw();
  }

  // ───────── 그리기 순서 ─────────
  let raf = 0, movingT = 0, moving = false, aim = null, hovDrawn = null;
  function redraw() { if (!raf) raf = requestAnimationFrame(paint); }
  /** 움직이는 중이라고 알린다. 멈추고 0.11초 뒤부터 남은 조각과 작은 전체 그림을 마저 그린다 */
  function touch() { moving = true; clearTimeout(movingT); movingT = setTimeout(() => { moving = false; redraw(); }, 110); redraw(); }
  function paint() {
    raf = 0;
    if (!D || !L) return;
    const sheet = mode === 'sheet' && !chain;
    if (morph) P.flight(view, {regions, edges: null, nodes: drawList, sel, cur, sheet});
    else {
      if (P.frame(view, {moving, aim})) redraw();
      const h = moving ? null : hov;
      if (h !== hovDrawn) { hovDrawn = h; P.hover(view, h && (h.ref || all.get(h.id)), h ? hovEdges(h) : [], sheet); }
    }
    P.tip(!morph && !moving && hov && tipAt && (hov.ref || (view.k < .6 && !sheet)) ? {d: all.get(hov.id), x: tipAt.x, y: tipAt.y, w: area.w} : null);
    P.sticky(view, morph ? [] : stickies(), area.w);
    if (!miniEl.hidden) P.miniDraw(miniEl, view, area);
    thumb(); whereSoon(); hashSoon();
  }
  /** 마우스를 올린 카드(이름표)와 닿은 선 */
  const hovEdges = h => LK.filter(l => h.ref ? l.a === h.ref : l.to === h.id || (l.from === h.id && !l.ref)).map(l => edge(l.from === h.id ? 'out' : 'in', l));
  /** 쪽지에서 지금 어디쯤인지 보여 주는 오른쪽 가장자리 막대 */
  const thumbEl = $('thumb');
  function thumb() {
    const on = flow() && !morph, H = L.bounds.h * view.k + 60; thumbEl.classList.toggle('on', on && moving && H > area.h);
    if (!on || H <= area.h) return;
    const h = Math.max(36, area.h * area.h / H); thumbEl.style.height = h + 'px'; thumbEl.style.right = Math.max(3, map.clientWidth - area.w + 3) + 'px';
    thumbEl.style.transform = `translateY(${(-view.y / (H - area.h)) * (area.h - h)}px)`;
  }
  function stickies() {
    if (chain) return [];
    const gone = (b, up) => { const y = b.y * view.k + view.y; return y < -up && (b.y + b.h) * view.k + view.y > 60; };
    if (mode === 'field' && view.k > .2) return V.fields.filter(f => gone(L.lanes[f.id], 50 * view.k + 20)).map(f => ({...L.lanes[f.id], text: f.name, c: f.tone}));
    if (page() && view.k > .5) return V.units.filter(u => gone(L.units[u.code], 44 * view.k)).map(u => ({...L.units[u.code], text: u.name, c: IX.bigOf.get(u.big).tone}));
    if (mode === 'sheet') { const h = L.heads.find(q => gone(q, 30)); return h ? [{x: h.x, w: h.w, text: subj === 'A' ? fieldById(h.id).name : IX.unitOf.get(h.id).name, c: subj === 'A' ? fieldById(h.id).tone : IX.bigOf.get(IX.unitOf.get(h.id).big).tone}] : []; }
    return [];
  }

  // ───────── 카메라 ─────────
  function visibleArea() {
    const w = map.clientWidth, h = map.clientHeight;
    if (panel.hidden) return {w, h};
    return narrow.matches ? {w, h: Math.max(120, h - panel.offsetHeight)} : {w: Math.max(240, w - panel.offsetWidth - 20), h};
  }
  const kMin = () => flow() ? pageK() * .5 : Math.min(.12, .85 * Math.min(area.w / L.bounds.w, area.h / L.bounds.h));
  /** 지도를 잃어버리지 않게. 쪽지는 폭에 맞추고 위아래 끝에서 멈춘다. 지도는 화면 가운데가 늘 지도 안에 있게 */
  function hold(v) {
    const b = L.bounds, m = 60;
    if (flow()) {
      const w = b.w * v.k, h = b.h * v.k;
      v.x = w <= area.w + 1 ? (area.w - w) / 2 : clamp(v.x, area.w - w, 0);
      v.y = clamp(v.y, Math.min(0, area.h - h - m), 0);
      return v;
    }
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
  /** 지도 가장자리 밖이 넓게 비지 않게 좌우를 당긴다 */
  const tight = v => { const b = L.bounds, w = b.w * v.k; v.x = w + 28 <= area.w ? (area.w - w) / 2 - b.x * v.k : clamp(v.x, area.w - 14 - (b.x + b.w) * v.k, 14 - b.x * v.k); return v; };
  /** 쪽지에서 상자 b 의 맨 위로(gap = 위에 남길 css px) */
  const pageAt = (b, gap) => { const k = pageK(); return {k, x: area.w / 2 - (b.x + b.w / 2) * k, y: (gap || 0) - b.y * k}; };
  /** 바로 가기: 영역 · 성취기준 · 분야 */
  function goBig(id, ms) {
    if (mode === 'sheet') { const h = L.heads.find(q => IX.unitOf.get(q.id).big === id); if (h) flyTo(pageAt(h, 6), ms); return; }
    const b = L.bigs[id]; if (page()) { flyTo(pageAt(b, 8), ms); return; }
    flyTo(tight(viewRead({x: b.x, y: b.y, w: Math.min(b.w, 1900), h: b.h}, .45, .72)), ms);
  }
  function goUnit(code, ms) {
    goal = code;
    if (mode === 'sheet') { const h = L.heads.find(q => q.id === code); if (h) flyTo(pageAt(h, 6), ms); return; }
    const b = L.units[code]; if (!b) return;
    flyTo(page() ? pageAt(b, 12) : tight(viewRead({...b, y: b.y - 20}, .45, .95)), ms);
  }
  function goField(id, ms) {
    if (mode === 'sheet') { const h = L.heads.find(q => q.id === id); if (h) flyTo(pageAt(h, 6), ms); return; }
    if (L.lanes[id]) flyTo(tight(viewRead(L.lanes[id], ...READ)), ms);
  }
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
    if (flow()) { const k = view.k < pageK() * .8 ? pageK() : view.k; flyTo({k, x: area.w / 2 - (p.x + p.w / 2) * k, y: area.h * .32 - p.y * k}, ms); return; }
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
    stop();                                                   // 날아가던 카메라가 새 배치로 이어지지 않게
    const anchor = o.anchor || cur || nearest(), A = anchor && all.get(anchor), sx = A ? A.x * view.k + view.x : 0, sy = A ? A.y * view.k + view.y : 0;
    const old = regions.filter(r => r.a > 0).slice(-1);
    setTags(); L = layoutNow(); LK = linksOf(); area = visibleArea();
    const R = regionsOf(), lag = [0, .1, .18, .21, .24], span = 1 - .24, moves = [];
    for (const d of all.values()) {
      const p = L.nodes[d.n.id], on = !!p, was = d.a > .01;
      if (!on && !was) { d.a = 0; continue; }
      moves.push({d, lag: lag[tier(d.n)], a0: was ? d.a : 0, a1: on ? 1 : 0, x0: was ? d.x : p.x, y0: was ? d.y : p.y - 46, w0: was ? d.w : p.w, h0: was ? d.h : p.h,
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
    hov = tipAt = null; hovKey = ''; let nF = 0;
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

  /** 보기 바꾸기(단원별 · 분야별 · 공식표) */
  function setMode(m, o) {
    o = o || {};
    if (m === mode && !chain) return;
    const id = cur || (view.k > .25 ? nearest() : null), jump = flow() || !!chain;
    chain = null; mode = m; store.set('m2', m);
    relayout({ms: o.ms, anchor: id, view: o.view || (jump || flow() ? q => around(q, id) : view.k < .25 ? q => viewBox(q.bounds, 16) : null)});
    refreshPanel();
    if (o.push !== false) pushHash();
  }
  /** 과목 바꾸기. 고른 공식이 새 과목에도 있으면 그대로 두고, 없으면 닫는다 */
  function setSubj(s, o) {
    o = o || {};
    if (s === subj && !chain) { flyTo(firstView(), 420); return; }
    const keep = cur && (s === 'A' || sidOf(cur) === s) ? cur : null;
    if (cur && !keep) { cur = null; sel = null; if (panelMode === 'node') closePanel(); }
    chain = null; useSubject(s); store.set('s2', subj);
    relayout({ms: o.ms === undefined ? 460 : o.ms, anchor: keep, view: q => keep ? around(q, keep) : firstView()});
    refreshPanel();
    if (o.push !== false) pushHash();
  }
  const refreshPanel = () => { if (panelMode === 'outline') showOutline(); else if (panelMode === 'node') showNode(cur, true); };
  /** 공식 id 가 잘 보이는 자리 */
  function around(q, id) {
    const p = id && q.nodes[id];
    if (!p) return firstView();
    if (flow()) { const k = pageK(); return {k, x: area.w / 2 - (p.x + p.w / 2) * k, y: area.h * .32 - p.y * k}; }
    const k = clamp(area.w / 1500, .55, .85), top = mode === 'field' ? q.lanes[q.order[0]].y : 0;      // 맨 위 빈 곳은 보이지 않게
    return tight({k, x: area.w / 2 - (p.x + p.w / 2) * k, y: Math.min(area.h * .42 - p.y * k, 14 - top * k)});
  }
  function firstView() {
    if (flow()) return {k: pageK(), x: 0, y: 0};
    if (mode === 'field') return tight(viewRead(L.lanes[L.lanes.motion ? 'motion' : L.order[0]], ...READ));
    const b = L.bigs[V.bigUnits[0].id]; return viewRead({x: b.x, y: L.subjects[V.subjects[0].id].y + 60, w: Math.min(b.w, 1900), h: b.h}, .45, .72);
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
    if (!on) {                                                // 임용 공식을 보고 있었으면 물러난다
      if (cur && all.get(cur).n.ext) { cur = null; sel = null; if (panelMode === 'node') closePanel(); }
      if (chain && all.get(chain).n.ext) chain = null;
    }
    const was = subj; setData(); if (cur) pick(cur);
    if (o.quiet) return;
    // 켰을 때 고른 공식이 없으면 「임용 물리」 과목으로 바로 간다(전체를 보고 있었으면 그 자리에서 이어 붙는다)
    if (on && !cur && subj !== 'A') useSubject('X');
    store.set('s2', subj);
    relayout({ms: o.ms, view: subj !== was || flow() ? q => around(q, cur) : null});
    refreshPanel();
    say(!on ? '임용 물리를 껐어요.' : subj === 'X' ? '「임용 물리」 과목이 생겼어요.' : subj === 'A' ? '임용 공식이 고교 공식 아래로 이어졌어요.' : '「임용 물리」 과목이 생겼어요. 고른 공식에서 이어지는 임용 공식은 패널 아래에 있어요.');
    if (o.push !== false) pushHash();
  }
  /** 뿌리 전체가 한눈에 들어오게. 너무 작아지면 고른 공식을 가운데에 */
  function chainView(q) {
    const b = q.bounds, top = 62, H = area.h - top - (narrow.matches ? 14 : 64), k = Math.min(1, (area.w - 32) / b.w, H / b.h);
    if (k >= .42) return {k, x: area.w / 2 - (b.x + b.w / 2) * k, y: top + (H - b.h * k) / 2 - b.y * k};
    const p = q.nodes[chain], z = clamp(area.w / (b.w + 60), .42, .8); return {k: z, x: area.w / 2 - (p.x + p.w / 2) * z, y: top + (area.h - top) * .5 - p.y * z};
  }
  function setChain(id, o) {
    goneHint();
    chain = id; if (id && cur !== id) { cur = id; pick(id); }
    if (!id && cur && subj !== 'A' && sidOf(cur) !== subj) useSubject(sidOf(cur));
    if (narrow.matches) panel.classList.remove('full');
    relayout({ms: o && o.ms, anchor: cur, view: id ? chainView : q => around(q, cur)});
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
    if (!chain && subj !== 'A' && sidOf(id) !== subj) {      // 다른 과목의 공식이면 그 과목으로 옮겨 간다
      useSubject(sidOf(id)); store.set('s2', subj); relayout({ms: 460, anchor: id, view: q => around(q, id)}); say(`「${subjById(subj).name}」 과목으로 옮겨 왔어요.`);
      if (o.push) pushHash(); return;
    }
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
    else { post(); if (page()) flyTo({...view}, 260); }       // 패널에 밀렸던 쪽지를 가운데로
    if (push) pushHash();
  }

  // ───────── 손 · 마우스 · 글쇠 ─────────
  const pts = new Map(); let drag = null, pinch = null, moved = false, vel = [], hintGone = false;
  const goneHint = () => { if (!hintGone) { hintGone = true; $('hint').classList.add('gone'); } };
  const at = e => { const r = map.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  /** 누른 곳의 카드 {id} 또는 이름표 {id, ref} */
  const hit = p => {
    const x = (p.x - view.x) / view.k, y = (p.y - view.y) / view.k, m = Math.min(26, 7 / view.k);
    let b = null, bd = Infinity;
    const near = (o, make) => { const dx = Math.max(o.x - x, 0, x - o.x - o.w), dy = Math.max(o.y - y, 0, y - o.y - o.h), q = Math.hypot(dx, dy); if (q <= m && q < bd) { b = make; bd = q; } };
    for (const d of drawList) if (d.a > .5) near(d, d);
    const card = b; if (!chain) for (const r of L.refs || []) near(r, r);
    return b && (b === card ? {id: b.n.id} : {id: b.id, ref: b});
  };
  const startPinch = () => { const [p, q] = [...pts.values()]; pinch = {d: Math.max(20, Math.hypot(p.x - q.x, p.y - q.y)), k: view.k, mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2, vx: view.x, vy: view.y}; drag = null; };
  layers.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stop(); pts.set(e.pointerId, at(e)); if (pts.size === 1) moved = false; vel = [];
    hov = tipAt = null; hovKey = '';
    const p = at(e); if (pts.size === 1) drag = {x: p.x, y: p.y, id: e.pointerId}; else if (pts.size === 2) startPinch();
  });
  layers.addEventListener('pointermove', e => {
    const p = at(e);
    if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') hover(p); return; }
    pts.set(e.pointerId, p);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const k = mode === 'sheet' && !chain ? view.k : clamp(pinch.k * d / pinch.d, kMin(), K_MAX), f = k / pinch.k;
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
  layers.addEventListener('click', e => { if (moved) { moved = false; return; } const p = at(e), h = hit(p); if (h) select(h.id, {push: true, soft: !h.ref}); else tapEmpty(p); });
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
    if (!chain && view.k < (page() ? .7 * pageK() : .4)) {    // 멀리서 빈 곳을 누르면 그 상자로 다가간다
      if (mode === 'field') { const f = V.fields.find(q => inn(L.lanes[q.id])); if (f) { const v = viewRead(L.lanes[f.id], ...READ); v.y = p.y - y * v.k; flyTo(v, 520); return; } }
      if (mode === 'unit') { const u = V.units.find(q => inn(L.units[q.code])); if (u) { goUnit(u.code, 520); return; } }
    }
    if (cur && !chain) deselect(true);
  }
  let hovKey = '';
  function hover(p) {
    const h = p && !morph ? hit(p) : null, key = h ? (h.ref ? h.ref.unit || h.ref.field : '') + '|' + h.id : ''; tipAt = p; layers.style.cursor = h ? 'pointer' : '';
    if (key !== hovKey) { hovKey = key; hov = h; redraw(); } else if (h && (h.ref || view.k < .6)) redraw();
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
  /** 전체 보기. 쪽지에서는 작게 보기 ↔ 원래 크기 */
  const overview = () => !flow() ? flyTo(viewBox(L.bounds, 16), 600) : mode === 'sheet' ? flyTo(firstView(), 500) : zoomAt((view.k > pageK() * .8 ? kMin() : pageK()) / view.k, area.w / 2, area.h * .3);
  $('zin').addEventListener('click', () => zoomAt(1.35, area.w / 2, area.h / 2));
  $('zout').addEventListener('click', () => zoomAt(1 / 1.35, area.w / 2, area.h / 2));
  $('zfit').addEventListener('click', overview);
  // 작은 지도: 누르거나 끌면 그리로
  let miniDown = false;
  const miniGo = e => { const r = miniEl.getBoundingClientRect(), x = (e.clientX - r.left) / P.mini.k, y = (e.clientY - r.top) / P.mini.k; stop(); view.x = area.w / 2 - x * view.k; view.y = area.h / 2 - y * view.k; hold(view); touch(); };
  miniEl.addEventListener('pointerdown', e => { miniDown = true; miniEl.setPointerCapture(e.pointerId); goneHint(); if (view.k < .3 && !flow()) view.k = .55; miniGo(e); });
  miniEl.addEventListener('pointermove', e => { if (miniDown) miniGo(e); });
  for (const t of ['pointerup', 'pointercancel']) miniEl.addEventListener(t, () => { miniDown = false; });
  function buildMini() {
    miniEl.hidden = !!chain || mode === 'sheet' || (page() && narrow.matches);
    if (!miniEl.hidden) P.miniBuild(L, drawList, narrow.matches ? 116 : 190, narrow.matches ? 96 : 150);
  }

  // ───────── 바로 가기 단추(분야 · 영역) ─────────
  function buildChips() {
    const key = mode + subj + exam; if (key === chipKey) return; chipKey = key;
    const big = b => `<button type="button" class="t-${b.tone}" data-big="${b.id}">${esc(b.name)}</button>`, field = f => `<button type="button" class="t-${f.tone}" data-field="${f.id}">${esc(f.name)}</button>`;
    if (mode === 'field') chips.innerHTML = L.order.map(id => field(fieldById(id))).join('');
    else if (subj !== 'A') chips.innerHTML = V.bigUnits.map(big).join('');
    else if (mode === 'unit') chips.innerHTML = V.subjects.map(s => `<span class="fm-chg">${esc(s.name)}</span>` + V.bigUnits.filter(b => b.subject === s.id).map(big).join('')).join('');
    else chips.innerHTML = V.fields.map(field).join('');
    active = '';
  }
  chips.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; goneHint();
    const go = () => b.dataset.field ? goField(b.dataset.field, 560) : goBig(b.dataset.big, 560);
    if (chain) { chain = null; relayout({ms: 0, view: () => firstView()}); } finish(); forget(); go();
  });
  let whereT = 0, active = '';
  function whereSoon() { if (!whereT) whereT = setTimeout(() => { whereT = 0; where(); }, 140); }
  function where() {
    if (!L || chain || morph) return;
    const x = (area.w / 2 - view.x) / view.k, y = (Math.min(area.h * .4, 260) - view.y) / view.k; let id = '';
    if (mode === 'field') { let bd = Infinity; for (const f of V.fields) { const b = L.lanes[f.id], d = Math.max(b.x - x, 0, x - b.x - b.w); if (d < bd) { bd = d; id = f.id; } } }
    else if (mode === 'sheet') { id = (L.heads.filter(h => h.y <= y).pop() || L.heads[0]).id; if (subj !== 'A') id = IX.unitOf.get(id).big; }
    else if (page()) id = (V.bigUnits.filter(b => L.bigs[b.id].y <= y).pop() || V.bigUnits[0]).id;
    else { let bd = Infinity; for (const g of V.bigUnits) { const b = L.bigs[g.id], d = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)); if (d < bd) { bd = d; id = g.id; } } }
    if (id === active) return; active = id;
    for (const b of chips.querySelectorAll('button')) {
      const on = (b.dataset.field || b.dataset.big) === id; b.setAttribute('aria-current', String(on));
      if (on) chips.scrollTo({left: b.offsetLeft - chips.clientWidth / 2 + b.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth'});
    }
  }
  const HINT = {flow: '위아래로 넘겨 보기 · 공식을 누르면 유도 과정', map: matchMedia('(pointer: coarse)').matches ? '끌어서 이동 · 두 손가락으로 확대 · 공식을 누르면 유도 과정' : '끌거나 휠로 이동 · Ctrl+휠로 확대 · 공식을 누르면 유도 과정'};
  function syncButtons() {
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    for (const b of tabs.children) { b.setAttribute('aria-pressed', String(b.dataset.subj === subj)); if (b.dataset.subj === 'X') b.hidden = !exam; }
    const t = tabs.querySelector('[aria-pressed="true"]'); if (t && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({left: t.offsetLeft - 20});
    $('optName').textContent = MODE_NAME[mode]; $('hint').textContent = HINT[flow() ? 'flow' : 'map'];
    $('examBtn').setAttribute('aria-checked', String(exam)); $('chainBar').hidden = !chain;
    document.body.classList.toggle('is-sheet', mode === 'sheet' && !chain); document.body.classList.toggle('is-exam', exam); document.body.classList.toggle('is-page', page());
    if (chain) $('chainName').textContent = `「${IX.byId.get(chain).name}」의 뿌리`;
  }
  const tabs = $('subjTabs'), opts = open => { document.body.classList.toggle('opts-open', open); $('optBtn').setAttribute('aria-expanded', String(open)); };
  tabs.addEventListener('click', e => { const b = e.target.closest('[data-subj]'); if (b) { goneHint(); finish(); setSubj(b.dataset.subj); } });
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { opts(false); finish(); setMode(b.dataset.mode); }));
  $('examBtn').addEventListener('click', () => { opts(false); finish(); setExam(!exam); });
  $('optBtn').addEventListener('click', () => opts(!document.body.classList.contains('opts-open')));
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#opts, #optBtn')) opts(false); });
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
    const s = sidOf(id), other = cur && panelMode !== 'outline' && s !== sidOf(cur) ? `<em>${esc(subjById(s).short)}</em>` : '';      // 다른 과목의 공식이면 과목 이름을 붙인다
    return `<button type="button" class="fm-chip ${n.role} t-${all.get(id).c} ${cls || ''}" data-go="${esc(id)}"><i></i><span class="nm">${esc(n.name)}</span>${other}${extra ? `<small>${esc(extra)}</small>` : ''}</button>`;
  }
  function crumb(n) {
    const u = IX.unitOf.get(n.unit), b = IX.bigOf.get(u.big), s = IX.subjOf.get(b.subject), f = fieldById(n.field), g = groupById(f.group), sep = '<span aria-hidden="true">›</span>';
    const std = u.std ? `<span class="p-std">${u.std.map(x => `[${x}]`).join(' ')}</span>` : '';
    const a = `<div class="p-crumb"><b>${esc(s.name)}</b>${sep}<span>${esc(b.name)}</span>${sep}<button type="button" data-fit-unit="${u.code}">${esc(u.name)}</button>${std}</div>`;
    const c = `<div class="p-crumb"><span>${esc(g.name)}</span>${sep}<button type="button" data-fit-field="${f.id}">${esc(f.name)}</button></div>`;
    return `<div class="p-crumbs">${a + c}</div>`;
  }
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
  function showNode(id, keep) {
    if (!window.katex) needKatex().then(() => { if (panelMode === 'node' && cur === id) showNode(id, true); }).catch(() => {});
    const n = IX.byId.get(id), y = panelIn.scrollTop; panelMode = 'node';
    let h = `<div class="p-top">${crumb(n)}${closeBtn}</div><div class="p-tags"><span class="p-role ${n.role}"><i></i>${esc(roleText(n))}</span>`;
    if (n.scope) h += '<span class="p-tag">심화</span>';
    h += `</div><h2>${esc(n.name)}</h2><div class="p-tex">${tex(n.tex, true)}</div>`;
    if (n.forms) h += `<div class="p-forms">다른 꼴 ${n.forms.map(f => `<span class="f">${tex(f)}</span>`).join('')}</div>`;
    if (n.scope) h += `<p class="p-why"><b>2022 개정에서는</b> ${esc(n.why || '성취기준에 따로 나오지 않거나 정성적으로만 다루는 내용이다. 유도를 잇거나 이해를 돕기 위해 심화로 두었다.')}</p>`;
    if (exam && n.exam) h += `<p class="p-why"><b>기출 소재</b> ${n.exam.map(x => `${x.slice(0, 4)}학년도 전공${x[4]}`).join(' · ')}</p>`;
    if (n.role === 'basis') h += `<h3>출발점 <small>유도하지 않고 정하거나 실험으로 확인한 것</small></h3><div class="p-basis"><div><b>무엇을 정한 것인지</b>${esc(n.basis.what)}</div><div><b>무엇으로 확인하는지</b>${esc(n.basis.check)}</div></div>`;
    else {
      h += `<button type="button" class="btn p-chain" data-chain>${chain === id ? '지도로 돌아가기' : '이 공식의 뿌리만 모아 보기'}</button>`;
      h += `<h3>유도 과정 <small>${n.steps.length}줄 · 칩을 누르면 그 공식으로</small></h3><div id="stepsWrap">${stepsBlock(n)}</div>`;
      const roots = [...FG.ancestors(IX, id)].filter(a => IX.byId.get(a).role === 'basis');
      h += `<h3>뿌리가 되는 출발점 <small>${roots.length}개</small></h3><div class="p-chips">${roots.map(r => chip(r, '', 'up')).join('')}</div>`;
    }
    if (n.calc) h += `<details class="p-calc"><summary>참고: 미적분으로 보면</summary>${n.calc.map(s => `<div class="s-tex">${tex(s.tex, true)}</div><p>${esc(s.say)}</p>`).join('')}</details>`;
    if (n.note) h += `<p class="p-note">${esc(n.note)}</p>`;
    const outs = IX.outE.get(id), me = layer(n);
    ['이 공식에서 이어지는 것', '고급 물리학으로 이어지는 것', '임용 물리로 이어지는 것'].forEach((t, i) => {
      const es = outs.filter(e => layer(IX.byId.get(e.to)) === i); if (es.length) h += `<h3>${i === me ? '이 공식에서 이어지는 것' : t} <small>${es.length}개</small></h3><div class="p-chips">${es.map(e => chip(e.to, D.kinds[e.kind], 'down')).join('')}</div>`;
    });
    if (n.concepts && n.concepts.length) h += `<h3>관련 개념 실험</h3><ul class="p-concepts">${n.concepts.map(cid => { const c = concepts.get(cid), name = c ? c.concept.split(':')[0] : cid; return built.has(cid) && c ? `<li><a href="../${c.unit_code}/${pad(c.no)}/"><span>${esc(name)}</span><em>실험 열기 →</em></a></li>` : `<li><span class="c"><span>${esc(name)}</span><em>준비 중</em></span></li>`; }).join('')}</ul>`;
    panelIn.innerHTML = h; panelIn.className = 'fm-panel-in t-' + all.get(id).c; openPanel('node'); panelIn.scrollTop = keep ? y : 0;
  }
  const tiers = ns => [['출발점 (정의·법칙)', n => n.role === 'basis'], ['유도', n => n.role === 'derived'], ['응용', n => n.role === 'applied']].map(([t, f]) => { const r = ns.filter(f); return r.length ? `<div><h4>${t}</h4><div class="p-chips">${r.map(x => chip(x.id)).join('')}</div></div>` : ''; }).join('');
  function showOutline() {
    panelMode = 'outline';
    const sec = (key, attr, name, sub, ns, about) => `<details class="o-unit"${cur && ns.some(n => n.id === cur) ? ' open' : ''}><summary><span>${esc(name)}${sub ? `<i>${esc(sub)}</i>` : ''}</span><small>${ns.length}</small><span class="go" data-fit-${attr}="${key}" role="button" tabindex="0">보기</span></summary><div class="o-list">${about ? `<p class="o-ab">${esc(about)}</p>` : ''}${tiers(ns)}</div></details>`;
    const byField = mode === 'field' || (mode === 'sheet' && subj === 'A'), one = subj === 'A' ? null : V.subjects[0];
    let h = `<div class="p-top"><div class="p-crumbs"><div class="p-crumb">목차 · ${byField ? (one ? esc(one.name) + ' · ' : '') + '분야 차례' : '2022 개정 과목 차례'}</div></div>${closeBtn}</div>`;
    if (byField) for (const g of V.fieldGroups) h += `<div class="o-big"><h3>${esc(g.name)}</h3>${V.fields.filter(f => f.group === g.id).map(f => sec(f.id, 'field', f.name, '', V.nodes.filter(x => x.field === f.id), f.about)).join('')}</div>`;
    else {
      for (const s of D.subjects) {
        h += `<section class="o-subj" data-s="${s.id}"><h2>${esc(s.name)} <small>${esc(s.kind)} · 공식 ${D.nodes.filter(n => sidOf(n.id) === s.id).length}개</small></h2>`;
        for (const b of D.bigUnits.filter(x => x.subject === s.id)) {
          h += `<div class="o-big t-${b.tone}"><h3>${esc(b.name)}</h3>`;
          for (const u of D.units.filter(x => x.big === b.id)) { const ns = D.nodes.filter(x => x.unit === u.code), std = stdText(u); h += ns.length ? sec(u.code, 'unit', u.name, std, ns) : `<p class="o-none">${esc(u.name)} <i>${std}</i><br>${esc(u.note || '')}</p>`; }
          h += '</div>';
        }
        h += '</section>';
      }
      h += '<p class="o-src">교육부 고시 제2022-33호 [별책 9] 과학과 교육과정, [별책 20] 과학 계열 선택 과목 교육과정</p>';
    }
    panelIn.innerHTML = h; panelIn.className = 'fm-panel-in'; openPanel('outline'); const at = one && !byField && panelIn.querySelector(`[data-s="${one.id}"]`); panelIn.scrollTop = at && one.id !== 'P' ? at.offsetTop - 60 : 0; area = visibleArea(); redraw();
  }
  panelIn.addEventListener('click', e => {
    const t = e.target, go = t.closest('[data-go]');
    if (go) { select(go.dataset.go, {push: true}); if (narrow.matches) panel.classList.remove('full'); return; }
    if (t.closest('[data-close]')) { if (panelMode === 'node') deselect(true); else { closePanel(); area = visibleArea(); redraw(); } return; }
    if (t.closest('[data-chain]')) { finish(); setChain(chain === cur ? null : cur); return; }
    const u = t.closest('[data-fit-unit]'), f = t.closest('[data-fit-field]');
    if (u || f) {
      e.preventDefault(); finish(); if (narrow.matches) panel.classList.remove('full');
      const inOutline = panelMode === 'outline', key = u ? u.dataset.fitUnit : f.dataset.fitField;
      if (inOutline) forget();
      if (u) {                                                // 그 성취기준이 있는 과목의 단원별로
        const s = unitSid(key);
        if (chain || mode !== 'unit' || (subj !== 'A' && subj !== s)) { chain = null; mode = 'unit'; if (subj !== 'A') useSubject(s); relayout({ms: 0, view: () => firstView()}); refreshPanel(); }
        goUnit(key, 560);
      } else {                                                // 그 분야의 레인으로. 고른 과목에 없는 분야면 전체로
        const has = V.fields.some(q => q.id === key), ok = mode === 'field' || (mode === 'sheet' && subj === 'A');
        if (chain || !ok || !has) { chain = null; if (!ok) mode = 'field'; if (!has) useSubject('A'); relayout({ms: 0, view: () => firstView()}); refreshPanel(); }
        goField(key, 560);
      }
      store.set('m2', mode); store.set('s2', subj); return;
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
    results.innerHTML = hits.length ? hits.map((id, i) => { const n = IX.byId.get(id); return `<li role="option" id="r${i}" data-id="${esc(id)}" aria-selected="${!i}"><span class="r-name t-${all.get(id).c}"><i></i>${esc(n.name)}</span><span class="r-unit">${esc(subjById(sidOf(id)).name)}</span><span class="r-tex">${tex(n.tex)}</span></li>`; }).join('')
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
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => {
    opts(false);
    const r = document.documentElement, dark = r.dataset.theme === 'dark';
    r.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', r.dataset.theme); retheme();
  }));
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1)), c = (p.get('c') || '').split(',').map(Number), s = p.get('s');
    return {any: location.hash.length > 1, s: /^[PMEGXA]$/.test(s || '') ? s : null, m: MODES[p.get('m')], x: p.has('x') ? p.get('x') === '1' : null, f: p.get('f'), u: p.get('u'), c: c.length === 3 && c.every(isFinite) && c[2] > 0 ? c : null};
  }
  let goal = '';                                              // 바로 가기로 찾아간 성취기준
  /** 쪽지에서 지금 맨 위에 있는 성취기준 · 분야(맨 처음이면 빈 글자) */
  function topKey() {
    if (view.y > -70 * view.k) return '';
    const y = (70 - view.y) / view.k;
    if (mode === 'sheet') return (L.heads.filter(h => h.y <= y).pop() || L.heads[0]).id;
    const up = V.units.filter(q => L.units[q.code].y <= y), top = Math.max(...up.map(q => L.units[q.code].y)), row = up.filter(q => L.units[q.code].y === top);      // 한 줄에 여럿이면 찾아간 것, 아니면 맨 왼쪽
    return row.length ? (row.find(q => q.code === goal) || row[0]).code : '';
  }
  function hashStr() {
    const q = [`s=${subj}`, `m=${KEY[mode]}`]; if (exam) q.push('x=1'); if (cur) q.push('f=' + encodeURIComponent(cur));
    if (chain) return '#' + q.join('&');
    if (!flow()) q.push(`c=${Math.round((area.w / 2 - view.x) / view.k)},${Math.round((area.h / 2 - view.y) / view.k)},${view.k.toFixed(3)}`);
    else if (!cur && topKey()) q.push('u=' + topKey());       // 쪽지는 기기마다 자리가 달라 좌표 대신 단원을 적는다
    return '#' + q.join('&');
  }
  /** 같은 기기에서 새로고침 · 뒤로 가기를 하면 그 자리 그대로(history.state) */
  const stateNow = () => ({v: [view.x, view.y, view.k], w: L.bounds.w, h: L.bounds.h});
  /** 창 크기가 바뀌면 쪽지를 새 폭으로 다시 놓는다. 보던 공식은 화면에서 같은 높이에 */
  function refit() {
    const id = cur || nearest(), y = id ? all.get(id).y * view.k + view.y : 0;
    relayout({ms: 0, anchor: id, view: q => { const p = id && q.nodes[id], k = pageK(); return p && view.y < 0 ? {k, x: 0, y: clamp(y, 50, area.h * .7) - p.y * k} : firstView(); }});
  }
  let hashT = 0;
  function hashSoon() { if (morph) return; clearTimeout(hashT); hashT = setTimeout(() => { try { history.replaceState(stateNow(), '', hashStr()); } catch (e) {} }, 400); }
  function pushHash() { clearTimeout(hashT); try { history.pushState(null, '', hashStr()); } catch (e) {} }
  /** 주소와 기록이 가리키는 자리 */
  function viewFrom(h, st) {
    if (st && st.v && Math.abs(st.w - L.bounds.w) < 1 && Math.abs(st.h - L.bounds.h) < 1) return {x: st.v[0], y: st.v[1], k: st.v[2]};
    if (cur) return around(L, cur);
    if (flow() && h.u) { goal = h.u; const b = mode === 'sheet' ? L.heads.find(q => q.id === h.u) : L.units[h.u]; if (b) return pageAt(b, 10); }
    if (!flow() && h.c) { const k = clamp(h.c[2], kMin(), K_MAX); return {k, x: area.w / 2 - h.c[0] * k, y: area.h / 2 - h.c[1] * k}; }
    return firstView();
  }
  /** 주소 → 과목 · 보기. 과목이 없는 예전 주소: 보기(m)가 있으면 전체, 공식(f)만 있으면 그 공식의 과목 */
  function applyHash(h) {
    mode = h.m || (h.any ? 'unit' : MODES[KEY[store.get('m2')]] || 'unit');
    cur = h.f && IX.byId.has(h.f) ? h.f : null; sel = null; if (cur) pick(cur);
    let s = h.s || (h.any ? (h.m ? 'A' : cur ? sidOf(cur) : 'P') : store.get('s2') || 'P');
    if (cur && s !== 'A') s = sidOf(cur);
    useSubject(s);
  }
  window.addEventListener('popstate', async e => {
    const h = readHash(); finish(); chain = null;
    if (h.x !== null || exam) await setExam(!!h.x, {quiet: true});
    applyHash(h);
    if (cur) showNode(cur); else closePanel();
    relayout({ms: 420, view: () => viewFrom(h, e.state)});
  });
  let sizeT = 0;
  new ResizeObserver(() => {
    P.resize(map.clientWidth, map.clientHeight); area = visibleArea(); if (!L) return; redraw(); clearTimeout(sizeT);
    sizeT = setTimeout(() => { area = visibleArea(); if (flow()) refit(); else { buildMini(); hold(view); touch(); } }, 160);
  }).observe(map);

  // ───────── 시작 ─────────
  async function start() {
    const h = readHash();
    const [d, g] = await Promise.all([getJSON('formulas.json'), getJSON('formulas.glyphs.json')]);
    BASE = d; P.add(g); P.theme(); P.resize(map.clientWidth, map.clientHeight); area = visibleArea();
    const fonts = P.loadFonts(g, d.nodes.map(n => n.name).join('') + JSON.stringify([d.units, d.fields, d.fieldGroups, d.bigUnits, d.subjects]) + '출발점유도응용정의법칙실험원리모형측정값심화임용물리기출회성취기준공식개대학수준');
    const known = !h.f || d.nodes.some(n => n.id === h.f), wantX = h.x !== null ? h.x : h.any ? h.s === 'X' || !known : store.get('exam') === '1';
    if (wantX) await loadExam().then(() => { exam = true; }).catch(() => {});
    setData(); applyHash(h); await Promise.race([fonts, new Promise(r => setTimeout(r, 1500))]);
    if (cur) { showNode(cur); area = visibleArea(); goneHint(); }
    relayout({ms: 0, view: () => viewFrom(h, history.state)});
    $('loading').remove(); fonts.then(() => { redraw(); }); setTimeout(goneHint, 9000);
    window.__fm = {view, S: () => ({subj, mode, exam, chain, cur, n: drawList.length, L}), select, setSubj, setMode, setExam, setChain, all, P, redraw, D: () => D, flyTo, viewBox, area: () => area};   // 확인용
    const later = window.requestIdleCallback || (f => setTimeout(f, 600));
    later(() => { needKatex().catch(() => {}); Promise.all([getJSON('physics_concepts.json').catch(() => ({concepts: []})), getJSON('concepts_advanced.json').catch(() => ({concepts: []})), getJSON('built.json').catch(() => ({built: []}))]).then(([c, a, b]) => { concepts = new Map(c.concepts.concat(a.concepts).map(x => [x.id, x])); built = new Set(b.built); if (panelMode === 'node') showNode(cur, true); }); });
  }
  start().catch(err => { console.error(err); const l = $('loading'); if (l) l.textContent = '공식 지도를 불러오지 못했어요. 새로고침해 주세요.'; });
})();
