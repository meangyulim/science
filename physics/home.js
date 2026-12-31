/* 물리 실험실 첫 화면
   1) 다섯 장면: 실험의 장면과 노선을 줄여서 그 자리에서 움직여 본다
   2) 공식 지도 띠: 위에서 움직여 본 실험의 공식이 어디에서 나왔는지 노선으로 보여 준다
   3) 실험 찾기: 실험을 「바꾸는 것 → 변하는 것」으로 보여 준다. 모든 과목은 분야별, 과목을 고르면 영역 · 성취기준별
   이름과 차례는 data/labs.json, 성취기준마다 있는 실험과 만들 실험은 data/concepts_2022.json 에서 읽는다 */
(function () {
  'use strict';
  const {$, el, esc, num, C, mount, Stage, Line} = Flow;
  const get = f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  const href = id => id.replace('-', '/') + '/';
  const keep = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* 저장을 막은 브라우저 */ } };
  const kept = (s, k) => { try { return JSON.parse(window[s].getItem(k)); } catch (e) { return null; } };
  const paint = c => `--f:${c[1]};--d:${c[0]};--p:${c[2]};--q:${c[3]}`;
  let field = {}, labs = [], lab = new Map();

  /* ── 1. 다섯 장면 ── */
  const warmer = (n, k, at) => ({at, n, u: '°C', c: C.plum, f: s => k * s.Q / 2.5, fmt: v => '+' + num(v), tag: () => ''});
  const TILE = {
    'A1-08': {s: {v: 20, h: 20}, ui: {ghost: 1, level: 1}, l: [['v', 'R']], pick: n => ({v: n.v, R: {...n.R, at: [1, 0]}, t: {...n.t, at: [2, 0]}})},
    'B2-11': {s: {v: 10, B: .5}, ui: {cur: 1}, l: [['v', 'V'], ['V', 'P']], pick: n => ({v: n.v, V: {...n.V, at: [1, 0], n: '생긴 전압', d: 1}, P: {...n.P, at: [2, 0], n: '전구의 전력', d: 1}})},
    'A2-09': {s: {Q: 500, lock: 0}, ui: {both: 1}, l: [['Q', 'b'], ['Q', 'a']], pick: n => ({Q: n.Q, a: warmer('움직이는 쪽', .6, [1, 0]), b: warmer('고정한 쪽', 1, [2, 0])})},
    'III1-11': {s: {x: -1.5, lam: 2}, ui: {k: 1, len: 1, more: 1, map: 1, res: 1}, l: [['x', 'dl'], ['dl', 'A']], pick: n => ({x: n.x, dl: {...n.dl, at: [1, 0]}, A: {...n.A, at: [2, 0]}})},
    'III2-02': {s: {E: 1.8, n: 60, W: 2.3}, ui: {}, l: [['E', 'hf'], ['hf', 'N']], pick: n => ({E: n.E, hf: {...n.hf, at: [1, 0], n: '광자 하나', tag: () => ''}, N: {...n.N, at: [2, 0], n: '나오는 전자', tag: () => ''}})},
  };
  const tiles = [];
  function tile(id) {
    const o = TILE[id], X = Flow.lab[id].parts[0], x = lab.get(id), F = field[x.f];
    const m = mount({...X, n: o.pick(X.n), l: o.l, fork: 0, flow: 0, cols: ''}, {s: o.s});
    m.ui = {...o.ui};
    m.act = o.l[0][0];
    if (X.enter) X.enter(m, {});
    const box = el('section', {class: 'tl', style: `--f:${F.c[0]}`}), sc = el('div', {class: 'sc'});
    const cv = el('canvas', {role: 'img', 'aria-label': `${x.name} 장면`});
    const ask = el('a', {class: 'qa', href: href(id)}, `<span>${F.name}</span><h2>${esc(x.ask)}</h2>`);
    const line = el('div', {class: 'ch'}), go = el('a', {class: 'go', href: href(id), 'aria-label': `${x.ask} 하나씩 알아보기`}, '왜 그럴까요?');
    sc.append(cv, ask);
    box.append(sc, line, go);
    $('tls').append(box);
    const t = {m, see: false, draw: Stage(cv, m, {area: (w, h) => ({x0: 0, y0: ask.offsetTop + ask.offsetHeight + (w < 520 ? 8 : 4), x1: w, y1: h})}), line: Line(line, m, {flat: 1, pre: 'h-' + id, touch: k => X.touch && X.touch(m, k)})};
    /* 손잡이가 아닌 곳을 누르면 그 실험으로 간다 */
    let press = false;
    cv.addEventListener('pointerdown', () => { press = !m.hold; });
    cv.addEventListener('click', () => { if (press && !m.used) location.href = href(id); m.used = false; });
    cv.style.cursor = 'pointer';
    new IntersectionObserver(e => { t.see = e[0].isIntersecting; }, {rootMargin: '60px'}).observe(cv);
    tiles.push(t);
    t.line.paint();
  }

  /* ── 2. 공식 지도 띠: 공식 하나가 나오기까지의 길 ── */
  const ROUTE = [['A1.range', '공이 날아간 거리'], ['B2.rail', '막대를 막는 힘'], ['I2.isobaric', '기체에 준 열'], ['III1.interf', '두 소리의 간섭'], ['III2.stop', '튀어나온 전자']];
  /* 공식의 분야(formulas.json 의 field) → 색. 없는 것은 역학 */
  const HUE = {thermo: 'heat', wave: 'wave', relativity: 'modern', quantum: 'modern', electric: 'em', circuit: 'em', magnetic: 'em'};
  let way = null, at = 0;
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
    const go = (D, i) => {
      at = i;
      way = trace(D, ROUTE[i][0]);
      [...$('pk').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      drawWay();
    };
    const near = new IntersectionObserver(e => {
      if (!e[0].isIntersecting) return;
      near.disconnect();
      get('formulas').then(D => {
        $('fmc').textContent = `공식 ${D.nodes.length}개가`;
        ROUTE.forEach(([, t], i) => { const b = el('button', {type: 'button'}, t); b.onclick = () => go(D, i); $('pk').append(b); });
        go(D, at);
      }).catch(() => {});
    }, {rootMargin: '500px'});
    near.observe($('net'));
    let w = 0;
    new ResizeObserver(() => { if (Math.abs($('net').clientWidth - w) > 1) { w = $('net').clientWidth; drawWay(); } }).observe($('net'));
  }

  /* ── 3. 실험 찾기 ── */
  const TABS = [['A', '모든 과목'], ['P', '물리학'], ['M', '역학과 에너지'], ['E', '전자기와 양자'], ['G', '고급 물리학'], ['X', '임용 물리']];
  let tab = 'A', full = {}, fold = {}, subjects = null, plan = new Map(), home = new Map();
  const done = () => kept('localStorage', 'physics.done') || {};
  const per = () => (innerWidth < 600 ? 2 : innerWidth < 1000 ? 5 : innerWidth < 1200 ? 6 : 7);
  const norm = s => s.toLowerCase().replace(/[\s·,:()[\]]/g, '');
  const card = (x, D) => `<li style="${paint(field[x.f].c)}"${D[x.id] ? ' class="done"' : ''}><a href="${href(x.id)}"><canvas data-id="${x.id}" aria-hidden="true"></canvas><i></i><span>${esc(x.from)}</span><b>${esc(x.to)}</b><small>${esc(x.name)}${D[x.id] ? '<span class="sr"> (끝까지 해 봄)</span>' : ''}</small></a></li>`;

  /* 모든 과목: 분야마다 노선 하나 */
  function byField(D) {
    const n = per(), first = innerWidth < 600 ? 4 : n;
    return Object.entries(field).map(([k, F]) => {
      const all = labs.filter(x => x.f === k), open = full[k] || all.length <= first, L = open ? all : all.slice(0, first);
      return `<section class="rw" style="${paint(F.c)}" aria-label="${F.name}"><h3>${F.name} <small>${all.length}</small></h3><ol style="--n:${n}"${open ? '' : ' class="go-on"'}>${L.map(x => card(x, D)).join('')}</ol>`
        + (all.length > first ? `<button type="button" class="mr" data-k="${k}" aria-expanded="${!!full[k]}">${full[k] ? '접기' : `${F.name} ${all.length - first}개 더 보기`}</button>` : '') + '</section>';
    }).join('') + (subjects ? `<p class="mt">${covered(subjects.filter(s => s.id !== 'X').flatMap(s => s.areas), '2022 개정 성취기준')} ${subjects.some(s => s.areas.some(hasPlan)) ? '과목을 고르면 앞으로 만들 실험까지 볼 수 있어요.' : '과목을 고르면 단원마다 모아 볼 수 있어요.'}</p>` : '');
  }

  const hasPlan = a => a.units.some(u => u.plan.length);
  /* 성취기준 가운데 실험이 있는 것의 수 */
  function covered(areas, name) {
    const U = areas.flatMap(a => a.units), k = U.filter(u => u.labs.length).length;
    return k === U.length ? `${name} ${U.length}개에 모두 실험이 있어요.` : `${name} ${U.length}개 가운데 ${k}개에 실험이 있어요.`;
  }

  /* 만들 실험: 이름 대신 질문을 앞에 보여 준다 */
  const ask = x => `<li><p>${esc(x.ask)}</p><small>${esc(x.name)}</small>${x.formulas.length ? `<a href="formulas/#f=${x.formulas[0]}" aria-label="${esc(x.name)} 공식 보기">공식 보기</a>` : ''}</li>`;
  const std = u => `<h4>${u.std ? `<small>${esc(u.std)}</small>` : ''}${esc(u.name)}</h4>`;

  /* 과목 하나: 영역마다 노선 하나, 성취기준(임용 물리는 단원)마다 작은 이름표 */
  function bySubject(s, D) {
    const n = per(), G = s.id === 'G', X = s.id === 'X', L = s.areas.flatMap(a => a.units.flatMap(u => u.labs)), old = L.filter(c => home.get(c).s !== s).length;
    const intro = (X ? `대학 수준으로 다루는 실험 ${L.length}개가 있어요. 앞 과목에서 본 것을 끝까지 계산해 봐요.` : G ? `새 실험 ${L.length - old}개와 앞 과목에서 이어서 쓰는 실험 ${old}개가 있어요.` : covered(s.areas, `${s.name} 성취기준`)) + (s.areas.some(hasPlan) ? ' 앞으로 만들 실험은 영역마다 아래에 적어 두었어요.' : '');
    return `<p class="mt top">${intro}</p>` + s.areas.map(a => {
      const F = field[a.f], have = a.units.filter(u => u.labs.length), soon = a.units.filter(u => u.plan.length);
      const nh = have.reduce((v, u) => v + u.labs.length, 0), ns = soon.reduce((v, u) => v + u.plan.length, 0);
      const also = [...new Set(a.units.flatMap(u => u.also))].filter(c => !a.units.some(u => u.labs.includes(c)));
      return `<section class="rw" id="${a.id}" style="${paint(F.c)}"><h3>${esc(a.name)} <small>${nh ? `실험 ${nh}` : '실험을 만들고 있어요'}</small></h3>`
        + (have.length ? `<div class="gs">${have.map(u => { const k = Math.min(u.labs.length, n); return `<section style="width:${100 * k / n}%">${std(u)}<ol style="--n:${k}">${u.labs.map(c => card(lab.get(c), D)).join('')}</ol></section>`; }).join('')}</div>` : '')
        + (also.length ? `<p class="as"><span>${X ? '먼저' : '함께'} 보면 좋은 실험</span> ${also.map(c => `<a href="${href(c)}">${esc(lab.get(c).name)}</a>`).join(' ')}</p>` : '')
        + (soon.length ? `<details class="sn" data-k="${a.id}"${fold[a.id] ?? (G || X || !have.length || innerWidth >= 1000) ? ' open' : ''}><summary>만들 실험 ${ns}개</summary><div class="qs">${soon.map(u => `<section>${std(u)}<ul>${u.plan.map(ask).join('')}</ul></section>`).join('')}</div></details>` : '') + '</section>';
    }).join('');
  }

  /* 낱말로 찾기 */
  function byWord(q, D) {
    const place = id => { const p = home.get(id); return p ? `${p.s.name} ${p.a.name} ${p.u.name} ${p.u.std || ''} ${p.u.text || ''}` : ''; };
    const words = x => norm(`${x.id} ${x.name} ${x.from || ''} ${x.to || ''} ${x.ask} ${x.f ? field[x.f].name : ''} ${place(x.id)}`);
    const have = labs.filter(x => words(x).includes(q)), soon = [...plan.values()].filter(x => words(x).includes(q));
    if (!have.length && !soon.length) return '<p class="mt">찾는 실험이 없어요. 다른 낱말로 찾아보세요.</p>';
    return `<section class="rw loose" style="${paint(['#23303b', '#8b97a2', '#e4eaee', '#f4f7f9'])}"><h3>${have.length ? `실험 ${have.length}개를 찾았어요` : '아직 만들지 않은 실험이에요'}</h3>`
      + (have.length ? `<ol style="--n:${per()}">${have.map(x => card(x, D)).join('')}</ol>` : '')
      + (soon.length ? `<details class="sn"${have.length > 3 ? '' : ' open'}><summary>만들 실험 ${soon.length}개</summary><div class="qs one"><ul>${soon.map(ask).join('')}</ul></div></details>` : '') + '</section>';
  }

  let seen = null;
  function list() {
    const q = norm($('q').value), D = done(), s = subjects && subjects.find(x => x.id === tab);
    $('mp').innerHTML = (q ? byWord(q, D) : s ? bySubject(s, D) : byField(D)) + (Object.keys(D).length ? '<p class="mt">색으로 채운 동그라미는 끝까지 해 본 실험이에요.</p>' : '');
    [...$('tabs').children].forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.t === tab));
    /* 그림은 화면에 가까워졌을 때 그린다 */
    if (seen) seen.disconnect();
    seen = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const c = e.target, x = lab.get(c.dataset.id);
      seen.unobserve(c);
      Flow.fig(c, x.id, {ink: field[x.f].c[0], hot: x.f === 'mech' || x.f === 'heat' ? C.blue : '#e0701c'});
    }), {rootMargin: '300px'});
    $('mp').querySelectorAll('canvas').forEach(c => seen.observe(c));
  }
  function choose(t) { tab = t; $('q').value = ''; list(); }

  /* 실험의 자리: 과목 → 영역 → 성취기준. labs 는 있는 실험, plan 은 만들 실험(고급 물리학의 이름과 질문은 concepts_advanced.json). 임용 물리는 concepts_exam.json 의 단원을 따른다 */
  function place(T, adv, exam, areas) {
    const more = new Map(adv.concepts.map(c => [c.id, {name: c.concept.split(':')[0], ask: c.question}]));
    const ok = L => (L || []).filter(c => lab.has(c));
    subjects = [...T.subjects, exam.subject].map(s => ({...s, areas: s.areas.map(a => ({...a, f: areas[a.id] || 'mech', units: a.units.map(u => ({...u, labs: ok(u.labs), also: ok(u.also),
      plan: (u.plan || []).filter(x => !lab.has(x.id)).map(x => ({formulas: adv.formula[x.id] ? [adv.formula[x.id]] : [], ...more.get(x.id), ...x}))}))}))}));
    for (const s of subjects) for (const a of s.areas) for (const u of a.units) {
      for (const x of u.plan) { plan.set(x.id, x); home.set(x.id, {s, a, u}); }
      for (const c of u.labs) if (!home.has(c)) home.set(c, {s, a, u});
    }
  }

  /* 주소: #find 실험 찾기, #M 과목, #M2 과목의 영역, #X1 임용 물리의 영역 */
  function fromHash() {
    const h = /^#(?:find|([PMEGX])([1-9]?))$/.exec(location.hash);
    if (!h) return false;
    if (h[1]) choose(h[1]);
    const to = (h[2] && $(h[1] + h[2])) || $('find');
    to.scrollIntoView();
    document.fonts.ready.then(() => to.scrollIntoView());
    return true;
  }

  /* ── 시작 ── */
  get('labs').then(d => {
    field = d.fields;
    labs = d.labs;
    lab = new Map(labs.map(x => [x.id, x]));
    const was = kept('sessionStorage', 'physics.home') || {};
    tab = was.tab || 'A';
    full = was.full || {};
    fold = was.fold || {};
    $('q').value = was.q || '';
    TABS.forEach(([t, n]) => { const b = el('button', {type: 'button', 'data-t': t}, n); b.onclick = () => choose(t); $('tabs').append(b); });
    Object.keys(TILE).forEach(tile);
    setWay();
    list();
    const rest = Promise.all(['concepts_2022', 'concepts_advanced', 'concepts_exam'].map(get)).then(([T, adv, exam]) => { place(T, adv, exam, d.areas); list(); });

    /* 실험을 보고 돌아오면 보던 자리로 */
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const nav = performance.getEntriesByType('navigation')[0], y = (nav && nav.type !== 'navigate') || document.referrer.startsWith(new URL('.', location.href)) ? was.y || 0 : 0;
    const back = () => { if (!location.hash || !fromHash()) scrollTo(0, y); };
    back();
    rest.then(back, () => {});
    addEventListener('pagehide', () => keep('physics.home', JSON.stringify({tab, full, fold, q: $('q').value, y: scrollY})));
    addEventListener('pageshow', e => { if (e.persisted) list(); });
    addEventListener('hashchange', fromHash);
    $('q').addEventListener('input', list);
    $('mp').addEventListener('toggle', e => { if (e.target.dataset.k) fold[e.target.dataset.k] = e.target.open; }, true);
    $('mp').addEventListener('click', e => {
      const b = e.target.closest('.mr');
      if (!b) return;
      const k = b.dataset.k, top = b.getBoundingClientRect().top;
      full[k] = !full[k];
      list();
      const again = $('mp').querySelector(`.mr[data-k="${k}"]`);
      again.focus({preventScroll: true});
      if (!full[k]) scrollBy(0, again.getBoundingClientRect().top - top);
    });
    let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; list(); } });
    document.fonts.ready.then(() => tiles.forEach(t => t.line.layout()));

    /* 화면에 보이는 장면만 움직인다 */
    let last = 0;
    const frame = n => {
      const e = Math.min(.05, (n - last) / 1000 || 0);
      last = n;
      for (const t of tiles) if (t.see) { t.m.tick(e); t.draw(); t.line.paint(); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }).catch(() => { $('mp').innerHTML = '<p class="mt">실험 목록을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.</p>'; });
})();
