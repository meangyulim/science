/* 물리 실험실 첫 화면
   1) 과목 문 다섯: 누르면 그 과목의 색으로 이어진 실험 목록이 열린다. 아래에서는 분야로도 들어간다
   2) 움직여 보기: 분야마다 실험 하나의 장면과 노선을 줄여서 그 자리에서 움직여 본다
   3) 공식의 길: 그 실험의 공식이 어디에서 나왔는지 노선으로 보여 준다
   4) 목록: 실험을 「바꾸는 것 → 변하는 것」으로 보여 준다. 과목은 영역 · 성취기준별, 분야는 과목별, 찾기는 낱말로
   주소: #M 과목, #M2 과목의 영역, #wave 분야. 이름과 차례는 data/labs.json · concepts_2022.json · concepts_exam.json 에서 읽는다 */
(function () {
  'use strict';
  const {$, el, esc, num, C, mount, Stage, Line, still} = Flow;
  const get = f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  const href = id => id.replace('-', '/') + '/';
  const keep = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* 저장을 막은 브라우저 */ } };
  const kept = (s, k) => { try { return JSON.parse(window[s].getItem(k)); } catch (e) { return null; } };
  /* 과목의 색: bg 문의 바탕, t 글자, main · hot · shade 그림, soft 카드의 바탕, deep 카드의 진한 색, pop 카드에서 눈에 띄는 색 */
  const DOOR = {
    P: {bg: '#1f58d6', t: '#ffffff', main: '#ffffff', hot: '#ffd23f', shade: '#1746b3', soft: '#eaf1fe', deep: '#1b4bb8', pop: '#e0701c'},
    M: {bg: '#ce460d', t: '#ffffff', main: '#ffffff', hot: '#ffd98a', shade: '#a93707', soft: '#fdeee6', deep: '#ad3a08', pop: '#1f58d6'},
    E: {bg: '#6a41c8', t: '#ffffff', main: '#ffffff', hot: '#ffc247', shade: '#5330a5', soft: '#f2edfc', deep: '#5a35b0', pop: '#e0701c'},
    G: {bg: '#15304e', t: '#ffffff', main: '#cfe3fb', hot: '#ff8a4c', shade: '#0d2239', soft: '#e9eef4', deep: '#1d4066', pop: '#d8531a'},
    X: {bg: '#ffc928', t: '#2c2200', main: '#3a2c00', hot: '#d8361f', shade: '#f2b300', soft: '#fff6d8', deep: '#6a4d00', pop: '#d8361f'},
  };
  let field = {}, labs = [], lab = new Map(), subjects = [], home = new Map();

  /* ── 1. 과목 그림 ── */
  const arts = new Map();
  const near = new IntersectionObserver(es => es.forEach(e => { if (arts.has(e.target)) arts.get(e.target).see = e.isIntersecting; }), {rootMargin: '40px'});
  /* 글이 그림 위에 있으면 top: 넓은 화면의 과목 문 */
  const art = (c, id) => { arts.set(c, {id, see: false, top: () => !c.dataset.art && innerWidth >= 1000}); near.observe(c); };
  function drawArt(c, a, t) {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d);
    if (!w || !h || (still && a.w === w && a.h === h)) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    a.w = w;
    a.h = h;
    const g = c.getContext('2d'), s = a.top() ? g.createLinearGradient(0, 0, 0, h * .3 * d) : g.createLinearGradient(0, 0, w * .34 * d, 0);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    HomeArt[a.id](g, w, h, t, DOOR[a.id]);
    /* 글 쪽 가장자리는 바탕으로 스며든다 */
    s.addColorStop(0, '#000');
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }

  /* ── 2. 움직여 보기 ── */
  const warmer = (n, k, at) => ({at, n, u: '°C', c: C.plum, f: s => k * s.Q / 2.5, fmt: v => '+' + num(v), tag: () => ''});
  const TILE = {
    'A1-08': {s: {v: 20, h: 20}, ui: {ghost: 1, level: 1}, l: [['v', 'R']], pick: n => ({v: n.v, R: {...n.R, at: [1, 0]}, t: {...n.t, at: [2, 0]}})},
    'B2-11': {s: {v: 10, B: .5}, ui: {cur: 1}, l: [['v', 'V'], ['V', 'P']], pick: n => ({v: n.v, V: {...n.V, at: [1, 0], n: '생긴 전압', d: 1}, P: {...n.P, at: [2, 0], n: '전구의 전력', d: 1}})},
    'A2-09': {s: {Q: 500, lock: 0}, ui: {both: 1}, l: [['Q', 'b'], ['Q', 'a']], pick: n => ({Q: n.Q, a: warmer('움직이는 쪽', .6, [1, 0]), b: warmer('고정한 쪽', 1, [2, 0])})},
    'III1-11': {s: {x: -1.5, lam: 2}, ui: {k: 1, len: 1, more: 1, map: 1, res: 1}, l: [['x', 'dl'], ['dl', 'A']], pick: n => ({x: n.x, dl: {...n.dl, at: [1, 0]}, A: {...n.A, at: [2, 0]}})},
    'III2-02': {s: {E: 1.8, n: 60, W: 2.3}, ui: {}, l: [['E', 'hf'], ['hf', 'N']], pick: n => ({E: n.E, hf: {...n.hf, at: [1, 0], n: '광자 하나', tag: () => ''}, N: {...n.N, at: [2, 0], n: '나오는 전자', tag: () => ''}})},
  };
  const tiles = new Map();
  let now = '';
  function tile(id) {
    const o = TILE[id], X = Flow.lab[id].parts[0], x = lab.get(id);
    const m = mount({...X, n: o.pick(X.n), l: o.l, fork: 0, flow: 0, cols: ''}, {s: o.s});
    m.ui = {...o.ui};
    m.act = o.l[0][0];
    if (X.enter) X.enter(m, {});
    const box = el('div', {class: 'tl'}), sc = el('div', {class: 'sc'});
    const cv = el('canvas', {role: 'img', 'aria-label': `${x.name} 장면`});
    const ask = el('a', {class: 'qa', href: href(id)}, `<h3>${esc(x.ask)}</h3>`);
    const line = el('div', {class: 'ch'}), go = el('a', {class: 'go', href: href(id), 'aria-label': `${x.ask} 하나씩 알아보기`}, '왜 그럴까요?');
    sc.append(cv, ask);
    box.append(sc, line, go);
    $('tls').append(box);
    const t = {m, box, see: false, draw: Stage(cv, m, {area: (w, h) => ({x0: 0, y0: ask.offsetTop + ask.offsetHeight + (w < 520 ? 8 : 4), x1: w, y1: h})}), line: Line(line, m, {flat: 1, pre: 'h-' + id, touch: k => X.touch && X.touch(m, k)})};
    /* 손잡이가 아닌 곳을 누르면 그 실험으로 간다 */
    let press = false;
    cv.addEventListener('pointerdown', () => { press = !m.hold; });
    cv.addEventListener('click', () => { if (press && !m.used) location.href = href(id); m.used = false; });
    cv.style.cursor = 'pointer';
    new IntersectionObserver(e => { t.see = e[0].isIntersecting; }, {rootMargin: '60px'}).observe(cv);
    t.line.paint();
    return t;
  }
  /* 분야 하나를 고르면 장면과 공식의 길이 함께 바뀐다 */
  function play(f) {
    const id = Object.keys(TILE).find(i => lab.get(i).f === f);
    if (!id) return;
    now = f;
    if (!tiles.has(id)) tiles.set(id, tile(id));
    tiles.forEach((t, k) => { t.box.hidden = k !== id; });
    tiles.get(id).line.layout();
    [...$('fs').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
    $('fm').style.cssText = `--q:${field[f].c[3]}`;
    if (ways) { way = trace(ways, ROUTE.find(r => r[1] === id)[0]); drawWay(); }
  }

  /* ── 3. 공식의 길: 공식 하나가 나오기까지. [공식, 그 공식을 쓰는 실험] ── */
  const ROUTE = [['A1.range', 'A1-08'], ['B2.rail', 'B2-11'], ['I2.isobaric', 'A2-09'], ['III1.interf', 'III1-11'], ['III2.stop', 'III2-02']];
  /* 공식의 분야(formulas.json 의 field) → 색. 없는 것은 역학 */
  const HUE = {thermo: 'heat', wave: 'wave', relativity: 'modern', quantum: 'modern', electric: 'em', circuit: 'em', magnetic: 'em'};
  let ways = null, way = null;
  /* id 로 이어지는 공식들과 선. 다른 공식을 거쳐 가는 길이 있으면 지름길은 뺀다 */
  function trace(D, id) {
    const up = new Set([id]);
    for (const k of up) for (const e of D.edges) if (e.to === k) up.add(e.from);
    const E = D.edges.filter(e => up.has(e.to)), reach = (a, b) => a === b || E.some(e => e.from === a && reach(e.to, b));
    const R = E.filter(e => !E.some(k => k.from === e.from && k.to !== e.to && reach(k.to, e.to)));
    const far = k => (k === id ? 0 : 1 + Math.max(...R.filter(e => e.from === k).map(e => far(e.to))));
    const n = new Map(D.nodes.filter(k => up.has(k.id)).map(k => [k.id, {id: k.id, name: k.name, c: field[HUE[k.field] || 'mech'].c, base: k.role === 'basis', far: far(k.id), in: R.filter(e => e.to === k.id).map(e => e.from)}]));
    const long = k => 1 + Math.max(0, ...n.get(k).in.map(long)), deep = Math.max(...[...n.values()].map(k => k.far));
    /* 넓은 화면의 자리: col 왼쪽에서 오른쪽으로, row 위에서 아래로. 가지의 차례를 바꿔 보며 가장 덜 엉키는 것을 고른다 */
    let sd = 5, best = 1e9, early = null;
    const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, set = [...n.values()];
    for (let turn = 0; turn < 240; turn++) {
      const row = new Map();
      let leaf = 0;
      const put = k => {
        if (row.has(k)) return row.get(k);
        const y = n.get(k).in.map(p => [turn ? rnd() : 0, p]).sort((a, b) => a[0] - b[0]).map(p => put(p[1]));
        row.set(k, y.length ? y.reduce((a, b) => a + b) / y.length : leaf++);
        return row.get(k);
      };
      put(id);
      /* 같은 칸에서는 한 줄씩 떨어지게 */
      for (let c = 0; c <= deep; c++) {
        const L = set.filter(o => o.far === c).sort((a, b) => row.get(a.id) - row.get(b.id));
        for (let k = 0; k < 9; k++) for (let i = 1; i < L.length; i++) { const p = L[i - 1].id, q = L[i].id, d = 1 - row.get(q) + row.get(p); if (d > .001) { row.set(p, row.get(p) - d / 2); row.set(q, row.get(q) + d / 2); } }
      }
      const y = k => row.get(k), v = [...row.values()], tall = Math.max(...v) - Math.min(...v);
      const cross = R.reduce((t, e, i) => t + R.slice(i + 1).filter(f => n.get(e.to).far === n.get(f.to).far && (y(e.from) - y(f.from)) * (y(e.to) - y(f.to)) < 0).length, 0);
      /* 칸을 건너뛰는 선: 정거장이나 이름을 덜 덮는 쪽으로 일찍 꺾거나 늦게 꺾는다 */
      const hit = (e, k) => set.filter(o => o.far < n.get(e.from).far && o.far > n.get(e.to).far && y(k) > y(o.id) - .3 && y(k) < y(o.id) + .8).length;
      const over = R.reduce((t, e) => t + Math.min(hit(e, e.from), hit(e, e.to)), 0);
      const cost = tall * 1.5 + cross * 4 + over * 6 + R.reduce((t, e) => t + Math.abs(y(e.from) - y(e.to)), 0);
      if (cost < best) { best = cost; const lo = Math.min(...v); set.forEach(o => { o.col = deep - o.far; o.row = y(o.id) - lo; }); early = new Set(R.filter(e => hit(e, e.to) < hit(e, e.from))); }
    }
    /* 좁은 화면의 자리: no 위에서 아래로 한 줄씩, tr 옆 칸. 긴 가지가 맨 왼쪽 */
    let no = 0;
    const down = (k, tr) => { const o = n.get(k); if (o.no != null) return; [...o.in].sort((a, b) => long(b) - long(a)).forEach((p, i) => down(p, tr + i)); o.no = no++; o.tr = tr; };
    down(id, 0);
    return {id, n, deep, rows: Math.max(...set.map(o => o.row)) + 1, wide: Math.max(...set.map(o => o.tr)), e: R.map(e => [n.get(e.from), n.get(e.to), early.has(e)])};
  }
  function drawWay() {
    const box = $('net'), W = box.clientWidth, wide = W >= 640;
    if (!way || !W) return;
    const {n, rows, deep, e} = way, cw = W / (deep + 1), rh = wide ? Math.min(92, 400 / rows) : 42, H = wide ? 400 : n.size * rh + 10, top = wide ? (H - rows * rh) / 2 + 14 : 20;
    const X = o => (wide ? cw * (o.col + .5) : 14 + o.tr * 26), Y = o => top + (wide ? o.row : o.no) * rh, late = o => `${(wide ? o.col : o.no / n.size * deep) * .28}s`;
    const path = (a, b, early) => {
      const [x1, y1, x2, y2] = [X(a), Y(a), X(b), Y(b)];
      if (!wide) return Math.abs(x1 - x2) < 1 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}V${y2 - 34}C${x1} ${y2 - 12} ${x2} ${y2 - 26} ${x2} ${y2}`;
      const c = cw * .8, z = c * .55, q = Math.max(x1, x2 - c), p = x1 + c;
      if (Math.abs(y1 - y2) < 1) return `M${x1} ${y1}H${x2}`;
      return early ? `M${x1} ${y1}C${x1 + z} ${y1} ${p - z} ${y2} ${p} ${y2}H${x2}` : `M${x1} ${y1}H${q}C${q + z} ${y1} ${x2 - z} ${y2} ${x2} ${y2}`;
    };
    const wideName = o => (o.far ? cw - 8 : Math.min(cw * 1.25, (W - X(o)) * 2));
    box.className = 'nt' + (wide ? '' : ' tall');
    box.style.height = H + 'px';
    box.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${e.map(([a, b, k]) => `<path class="ln" pathLength="1" d="${path(a, b, k)}" style="stroke:${a.c[1]};animation-delay:${late(a)}"/>`).join('')}${e.map(([a, b, k]) => `<path class="fl" d="${path(a, b, k)}"/>`).join('')}</svg>`
      + [...n.values()].sort((a, b) => a.no - b.no).map(o => `<a class="s${o.base ? ' base' : ''}${o.far ? '' : ' end'}" href="formulas/#f=${o.id}" style="--c:${o.c[1]};--d:${o.c[0]};left:${X(o)}px;top:${Y(o)}px;${wide ? `width:${wideName(o)}px;margin-left:${-wideName(o) / 2}px;` : ''}animation-delay:${late(o)}"><i></i><span${wide ? '' : ` style="margin-left:${(way.wide - o.tr) * 26 + (o.far ? 14 : 10)}px"`}>${esc(o.name)}</span></a>`).join('');
  }
  function setWay() {
    const close = new IntersectionObserver(e => {
      if (!e[0].isIntersecting) return;
      close.disconnect();
      get('formulas').then(D => { ways = D; play(now); }).catch(() => {});
    }, {rootMargin: '500px'});
    close.observe($('fm'));
    let w = 0;
    new ResizeObserver(() => { if (Math.abs($('net').clientWidth - w) > 1) { w = $('net').clientWidth; drawWay(); } }).observe($('net'));
  }

  /* ── 4. 목록 ── */
  const done = () => kept('localStorage', 'physics.done') || {};
  const per = () => (innerWidth < 600 ? 2 : innerWidth < 1000 ? 4 : innerWidth < 1200 ? 5 : innerWidth < 1500 ? 6 : 7);
  const norm = s => s.toLowerCase().replace(/[\s·,:()[\]]/g, '');
  const all = s => s.areas.flatMap(a => a.units.flatMap(u => u.labs));
  /* 카드 하나. hue 가 있으면 과목의 색, 없으면 분야의 색 */
  function card(id, D, hue) {
    const x = lab.get(id), c = field[x.f].c, [soft, deep, pop] = hue ? [hue.soft, hue.deep, hue.pop] : [c[3], c[0], x.f === 'mech' || x.f === 'heat' ? C.blue : '#e0701c'];
    return `<li style="--q:${soft};--d:${deep}"${D[id] ? ' class="done"' : ''}><a href="${href(id)}"><canvas data-id="${id}" data-ink="${deep}" data-hot="${pop}" aria-hidden="true"></canvas><span>${esc(x.from)}</span><b>${esc(x.to)}</b><small>${esc(x.name)}${D[id] ? '<span class="sr"> (끝까지 해 봄)</span>' : ''}</small></a></li>`;
  }
  /* 묶음 하나: 카드 수만큼 자리를 차지해서 작은 묶음은 옆으로 이어 붙는다 */
  const pack = (L, D, hue, head = '') => { const k = Math.min(L.length, per()); return `<section class="un" style="--k:${k}">${head}<ol>${L.map(i => card(i, D, hue)).join('')}</ol></section>`; };
  const group = (id, name, n, html) => `<section class="ar"${id ? ` id="${id}"` : ''}><h2>${name} <small>${n}편</small></h2><div class="us" style="--n:${per()}">${html}</div>`;
  const other = id => `<nav class="ot" aria-label="다른 과목">${subjects.map(s => `<a href="#${s.id}"${s.id === id ? ' aria-current="page"' : ''} style="--b:${DOOR[s.id].bg};--t:${DOOR[s.id].t}">${s.name}</a>`).join('')}</nav>`;

  /* 과목 하나: 영역마다 한 묶음, 그 안에서 성취기준(임용 물리는 단원)마다 */
  function bySubject(s, D) {
    const hue = DOOR[s.id], L = all(s), old = L.filter(c => home.get(c).s !== s).length;
    const say = `실험 ${L.length}편` + (s.id === 'X' ? '. 앞 과목에서 본 것을 끝까지 계산해 봐요.' : old ? `, 그 가운데 ${old}편은 앞 과목에서 이어서 써요.` : '');
    return `<div class="band" style="--b:${hue.bg};--t:${hue.t}"><canvas data-art="${s.id}" aria-hidden="true"></canvas><h1>${s.name}</h1><p>${say}</p><nav class="jp" aria-label="영역">${s.areas.map(a => `<a href="#${a.id}">${esc(a.name)}</a>`).join('')}</nav></div>`
      + s.areas.map(a => {
        const U = a.units.filter(u => u.labs.length), also = [...new Set(a.units.flatMap(u => u.also))].filter(c => !a.units.some(u => u.labs.includes(c)));
        return group(a.id, esc(a.name), U.reduce((n, u) => n + u.labs.length, 0), U.map(u => pack(u.labs, D, hue, `<h3>${esc(u.name)}${u.std ? ` <small>${esc(u.std)}</small>` : ''}</h3>`)).join(''))
          + (also.length ? `<p class="as"><span>${s.id === 'X' ? '먼저' : '함께'} 보면 좋은 실험</span> ${also.map(c => `<a href="${href(c)}">${esc(lab.get(c).name)}</a>`).join(' ')}</p>` : '') + '</section>';
      }).join('') + other(s.id);
  }
  /* 분야 하나: 과목마다 한 묶음. 여러 과목에서 쓰는 실험은 처음 나오는 과목에 둔다 */
  function byField(f, D) {
    const F = field[f], L = labs.filter(x => x.f === f);
    return `<div class="band flat" style="--b:${F.c[0]};--t:#fff"><h1>${F.name}</h1><p>실험 ${L.length}편</p><nav class="jp" aria-label="분야">${Object.entries(field).filter(([k]) => k !== f).map(([k, o]) => `<a href="#${k}">${o.name}</a>`).join('')}</nav></div>`
      + subjects.map(s => { const M = L.filter(x => (home.get(x.id) || {}).s === s).map(x => x.id); return M.length ? group('', s.name, M.length, pack(M, D)) + '</section>' : ''; }).join('') + other('');
  }
  /* 낱말로 찾기 */
  function byWord(q, D) {
    const place = id => { const p = home.get(id); return p ? `${p.s.name} ${p.a.name} ${p.u.name} ${p.u.std || ''} ${p.u.text || ''}` : ''; };
    /* 실험의 이름과 질문이 맞는 것이 먼저, 단원이나 성취기준이 맞는 것이 다음 */
    const k = norm(q), hit = x => (norm(`${x.id} ${x.name} ${x.from} ${x.to} ${x.ask}`).includes(k) ? 1 : norm(`${field[x.f].name} ${place(x.id)}`).includes(k) ? 2 : 0);
    const L = [1, 2].flatMap(n => labs.filter(x => hit(x) === n)).map(x => x.id);
    return L.length ? group('', `「${esc(q)}」 실험`, L.length, pack(L, D)) + '</section>' : '<p class="mt">찾는 실험이 없어요. 다른 낱말로 찾아보세요.</p>';
  }

  /* 그림은 화면에 가까워졌을 때 그린다 */
  const figs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    figs.unobserve(e.target);
    const c = e.target.dataset;
    Flow.fig(e.target, c.id, {ink: c.ink, hot: c.hot});
  }), {rootMargin: '300px'});

  /* 주소가 가리키는 곳. 모르는 주소(예전의 #find 등)는 첫 화면 */
  const at = () => { const h = location.hash.slice(1), m = /^([PMEGX])([1-9]?)$/.exec(h); return m ? {s: subjects.find(s => s.id === m[1]), a: m[2] && h} : field[h] ? {f: h} : {}; };
  let shown = '';
  function show(again) {
    const q = $('q').value.trim(), P = at(), key = q ? 'q:' + q : P.s ? P.s.id : P.f || '';
    if (key !== shown || again) {
      shown = key;
      const D = key && done();
      arts.forEach((a, c) => { if (c.dataset.art) { near.unobserve(c); arts.delete(c); } });
      figs.disconnect();
      $('view').innerHTML = key ? (q ? byWord(q, D) : P.s ? bySubject(P.s, D) : byField(P.f, D)) + (Object.keys(D).length ? '<p class="mt dn">체크 표시는 끝까지 해 본 실험이에요.</p>' : '') : '';
      $('view').hidden = !key;
      $('home').hidden = !!key;
      $('view').querySelectorAll('canvas[data-id]').forEach(c => figs.observe(c));
      $('view').querySelectorAll('canvas[data-art]').forEach(c => art(c, c.dataset.art));
      document.title = (q ? `「${q}」 찾기 · ` : P.s ? P.s.name + ' · ' : P.f ? field[P.f].name + ' · ' : '') + '물리 실험실';
      if (!key) tiles.forEach(t => { if (!t.box.hidden) t.line.layout(); });
    }
    return P;
  }
  const go = P => { const to = P.a && !$('q').value && $(P.a); if (to) to.scrollIntoView(); else scrollTo(0, 0); };

  /* ── 시작 ── */
  document.querySelectorAll('.door').forEach(d => { const o = DOOR[d.dataset.s]; d.style.cssText = `--b:${o.bg};--t:${o.t}`; art(d.querySelector('canvas'), d.dataset.s); });
  let last = 0, clock = 2.6;
  const frame = n => {
    const e = Math.min(.05, (n - last) / 1000 || 0);
    last = n;
    if (!still) clock += e;
    arts.forEach((a, c) => { if (a.see) drawArt(c, a, clock); });
    /* 화면에 보이는 장면만 움직인다 */
    tiles.forEach(t => { if (t.see && !t.box.hidden) { t.m.tick(e); t.draw(); t.line.paint(); } });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  Promise.all(['labs', 'concepts_2022', 'concepts_exam'].map(get)).then(([d, T, exam]) => {
    field = d.fields;
    labs = d.labs;
    lab = new Map(labs.map(x => [x.id, x]));
    const ok = L => (L || []).filter(c => lab.has(c));
    subjects = [...T.subjects, exam.subject].map(s => ({...s, areas: s.areas.map(a => ({...a, units: a.units.map(u => ({...u, labs: ok(u.labs), also: ok(u.also)}))}))}));
    for (const s of subjects) for (const a of s.areas) for (const u of a.units) for (const c of u.labs) if (!home.has(c)) home.set(c, {s, a, u});
    subjects.forEach(s => {
      const b = $('doors').querySelector(`[data-s="${s.id}"]`);
      b.querySelector('p').innerHTML = s.areas.map(a => `<span>${esc(a.name)}</span>`).join('');
      b.querySelector('small').textContent = `${all(s).length}편`;
    });
    $('q').placeholder = `실험 ${labs.length}편에서 찾기: 굴절, 전동기`;
    Object.entries(field).forEach(([k, F]) => {
      $('fl').append(el('a', {href: '#' + k, style: `--q:${F.c[3]};--d:${F.c[0]}`}, `${F.name} <small>${labs.filter(x => x.f === k).length}</small>`));
      const b = el('button', {type: 'button', 'data-f': k}, F.name);
      b.onclick = () => play(k);
      $('fs').append(b);
    });

    /* 실험을 보고 돌아오면 보던 목록의 보던 자리로 */
    const was = kept('sessionStorage', 'physics.home') || {}, nav = performance.getEntriesByType('navigation')[0];
    const back = (nav && nav.type !== 'navigate') || document.referrer.startsWith(new URL('.', location.href));
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (back && was.view && !location.hash) history.replaceState(null, '', was.view);
    const same = back && was.view === location.hash;
    if (same) $('q').value = was.q || '';
    play(field[was.play] ? was.play : Object.keys(field)[0]);
    setWay();
    const land = () => { const P = show(); if (same) scrollTo(0, was.y || 0); else go(P); };
    land();
    /* 글꼴이 오거나 브라우저가 주소의 자리로 옮긴 뒤에도 제자리로. 먼저 만지기 시작했으면 그대로 둔다 */
    let free = true;
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { free = false; }, {once: true, passive: true}));
    const again = () => { if (free) land(); };
    document.fonts.ready.then(() => { tiles.forEach(t => t.line.layout()); again(); });
    const loaded = () => { again(); requestAnimationFrame(() => requestAnimationFrame(again)); };
    if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded);

    addEventListener('pagehide', () => keep('physics.home', JSON.stringify({view: location.hash, q: $('q').value, y: scrollY, play: now})));
    addEventListener('pageshow', e => { if (e.persisted) show(1); });
    addEventListener('hashchange', () => { $('q').value = ''; go(show()); });
    /* 찾기를 시작한 자리로 되돌아올 수 있게 적어 둔다 */
    let y = 0;
    $('q').addEventListener('input', () => {
      if (!shown.startsWith('q:')) y = scrollY;
      show();
      scrollTo(0, $('q').value.trim() ? 0 : y);
    });
    /* 지금 있는 과목을 다시 누르면 맨 위로 */
    document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && (a.getAttribute('href') === location.hash || (a.getAttribute('href') === '#' && !location.hash))) { e.preventDefault(); $('q').value = ''; go(show()); } });
    let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; show(1); } });
  }).catch(() => { $('home').hidden = true; $('view').hidden = false; $('view').innerHTML = '<p class="mt">실험 목록을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.</p>'; });
})();
