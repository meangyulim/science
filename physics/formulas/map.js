/* 공식 지도: 화면의 뼈대. 데이터를 읽고, 주소를 보고 무엇을 보일지 정한다.
     #page   과목 하나를 위아래로 넘겨 읽는다. 단원별 · 분야별은 묶음마다 노선 하나(nets.js 가 놓고 view.js 가 그린다), 공식표는 이름과 수식만 늘어놓은 목록
     #route  공식 하나의 길. 출발점부터 그 공식까지의 노선과, 한 줄씩 넘기는 유도 과정
     #plane  「전체」: 모든 과목을 하나로 이은 노선도(whole.js · paint.js · plane.js). 이것들은 「전체」를 열 때 불러온다
   과목(s): P 물리학 · M 역학과 에너지 · E 전자기와 양자 · X 임용 물리(켰을 때) · A 전체.  보기(m): u 단원별 · f 분야별 · s 공식표. 전체에는 지도(u · f 가 같다)와 공식표만 있다
   주소: #s=<과목>&m=<보기>&x=1(임용)&f=<공식 id>(그 공식의 길)&u=<단원 · 분야>&c=<가운데 x>,<y>,<배율>(전체). 모두 빼도 된다. 과목이 없는 예전 주소도 열린다 */
(function () {
  'use strict';
  const FG = window.FormulaGraph, FN = window.FormulaNets, FV = window.FormulaView, $ = id => document.getElementById(id), {esc, raise} = FV;
  let quick = false;      // 새로 연 길(기록에서 돌아온 것이 아니다)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {get(k) { try { return localStorage.getItem('formulas.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('formulas.' + k, v); } catch (e) { /* 저장을 막은 브라우저 */ } }};
  const getJSON = f => fetch(f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  const MODES = {f: 'field', u: 'unit', s: 'sheet'}, KEY = {field: 'f', unit: 'u', sheet: 's'};
  let BASE = null, EXAM = null, D = null, IX = null, R = null, plane = null, hues = {}, tint = {}, labs = new Map();
  const S = {s: 'P', m: 'unit', x: false, f: null, u: '', c: null};
  const node = id => IX.byId.get(FN.baseId(id)), hue = id => hues[FG.hueOf((node(id) || {}).field)];
  const sidOf = id => IX.sidOf(id), subj = s => D.subjects.find(q => q.id === s);

  /* ── 말 ── */
  const NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], num = n => NUM[n] || String(n);
  /** 받침이 있으면 a, 없으면 b. 괄호 안의 글자, 숫자와 로마자는 읽는 소리로 */
  function josa(word, a, b) {
    const c = [...word.replace(/[^가-힣0-9A-Za-z½]/g, '')].pop() || '', k = c.charCodeAt(0);
    const last = k >= 0xac00 && k <= 0xd7a3 ? (k - 0xac00) % 28 > 0 : /[013678LMNRlmnr½]/.test(c);
    return word + (last ? a : b);
  }
  const quote = t => `「${t}」`;

  /* ───────── 과목 하나: 단원(분야)마다 노선 하나 ───────── */
  const pageEl = $('page'), pages = new Map();
  let pageKey = '', rest = null;      // rest = 아직 놓지 않은 묶음을 마저 놓는 함수
  const isPlane = q => !q.f && q.s === 'A' && q.m !== 'sheet', isPage = q => !q.f && !isPlane(q);
  const inner = e => { const c = getComputedStyle(e); return Math.floor(e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)); };
  const pickOf = s => { if (!pages.has(s)) pages.set(s, s === 'A' ? D : FG.pick(D, s)); return pages.get(s); };
  const link = id => '#f=' + encodeURIComponent(FN.baseId(id));
  function showPage() {
    const W = Math.min(1440, inner(pageEl)), key = [S.s, S.m, S.x, W].join();
    if (key === pageKey) return;
    pageKey = key;
    rest = null;
    if (seen) seen.disconnect();
    seen = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('run', e.isIntersecting)));
    pageEl.replaceChildren();
    pageEl.className = 'pg by-' + S.m;
    if (S.m === 'sheet') { showSheet(pickOf(S.s), W); return; }
    /* 묶음을 하나씩 놓는다. 첫 화면을 먼저 보이고, 나머지는 짬짬이 */
    const V = pickOf(S.s), it = FN.steps(S.m === 'field' ? FN.byField(V) : V, D, W, R), down = W < 960;
    const some = ms => { const t = performance.now(); while (performance.now() - t < ms) { const q = it.next(); if (q.done) { rest = null; return; } if (q.value) { pageEl.append(area(q.value, down)); if (ms < 1e4) return; } } };
    const mine = rest = () => some(1e9), slice = () => { if (rest !== mine) return; some(8); if (rest === mine) setTimeout(slice, 0); };
    slice();
  }
  /** 영역 하나(분야별은 통째로 하나) */
  function area(b, down) {
    const s = document.createElement('section');
    s.className = 'ar';
    s.id = 'a-' + b.id;
    if (b.b.name) s.innerHTML = `<h2>${esc(b.b.name)}</h2>`;
    const unit = q => {
      const e = document.createElement('section'), t = b.b.name ? 'h3' : 'h2';
      e.className = 'un';
      e.id = 'u-' + q.code;
      e.style.width = Math.ceil(q.w) + 'px';
      e.innerHTML = `<${t}>${esc(q.u.name)}</${t}>${q.u.about || q.u.note ? `<p class="no">${esc(q.u.about ? tell(q.u.about) : q.u.note)}</p>` : ''}`;
      const box = document.createElement('div');
      box.className = 'la';
      box.style.height = Math.ceil(q.h) + 'px';
      for (const p of q.parts) { const n = FV.draw(p, {hue, node, href: link, down}); n.style.left = p.x + 'px'; n.style.top = p.y + 'px'; box.append(n); seen.observe(n); }
      e.append(box);
      return e;
    };
    for (const row of b.rows || [b.cols]) { const e = document.createElement('div'); e.className = b.rows ? 'rw' : 'cl'; for (const q of row) { if (b.rows) e.append(unit(q)); else { const c = document.createElement('div'); c.append(...q.units.map(unit)); e.append(c); } } s.append(e); }
    requestAnimationFrame(() => FV.fill(s).catch(() => {}));
    return s;
  }
  /** 분야의 설명은 낱말을 늘어놓은 것이라 한 문장으로 잇는다 */
  const tell = t => (/[.요]$/.test(t) ? t : `${josa(t, '을', '를')} 다뤄요.`);
  /* 화면에 보이는 노선에서만 점이 움직인다 */
  let seen = null;

  /* ───────── 공식표: 이름과 수식만. 단원마다(전체는 분야마다) ───────── */
  function showSheet(V, W) {
    const T = FN.sheet(V, W, R, S.s === 'A' ? tint : null);
    const row = ({n, f, long}) => `<li${long ? ' class="long"' : ''}><a href="${link(n.id)}" data-id="${esc(n.id)}" style="--c:${hue(n.id)[1]}"><i class="${n.role}"></i><span class="nn">${esc(n.name).replace(/·/g, "\u2060·")}</span><span class="ff">${FV.forms(n, f)}</span></a></li>`;
    for (const p of T.parts) {
      const s = document.createElement('section');
      const group = g => `<section${g.on || p.only ? '' : ` id="u-${g.id}"`} class="un">${p.only ? '' : `<h3>${esc(g.name)}${g.on ? '<small>이어서</small>' : ''}</h3>`}<ul>${g.rows.map(row).join('')}</ul></section>`;
      s.className = p.only ? 'ar un' : 'ar';
      s.id = p.only ? 'u-' + p.cols[0][0].id : 'a-' + p.id;
      s.innerHTML = `<h2>${esc(p.name)}</h2><div class="sh" style="grid-template-columns:repeat(${T.n},minmax(0,1fr));gap:0 ${T.gap}px;--nw:${T.nameW}px">${p.cols.map(c => `<div>${c.map(group).join('')}</div>`).join('')}</div>`;
      pageEl.append(s);
    }
    /* 수식이 다 차면 줄 높이가 조금 달라진다. 단원을 찾아온 길이면 제목을 다시 제자리에 */
    const key = pageKey;
    FV.fill(pageEl).then(() => { const e = key === pageKey && S.u && place(S.u), y = e ? e.getBoundingClientRect().top - 78 : 0; if (Math.abs(y) < 60) scrollBy(0, y); }).catch(() => {});
  }
  /** 정거장에 마우스를 올리면 그 공식이 나온 길만 남긴다. 여기서 시작하는 역이면 뻗어 나가는 길을 */
  let hot = null;
  function trail(a) {
    const box = a && a.closest('.nt');
    if (hot && hot !== box) { hot.classList.remove('hot'); }
    hot = box;
    if (!box) return;
    const {line, el} = box.net, me = Object.keys(el).find(k => el[k] === a), up = new Set([me]), [from, to] = line.some(l => l.b === me) ? ['a', 'b'] : ['b', 'a'];
    for (const k of up) for (const l of line) if (l[to] === k) up.add(l[from]);
    for (const l of line) l.p.classList.toggle('on', up.has(l[to]));
    for (const id in el) el[id].classList.toggle('on', up.has(id));
    box.classList.toggle('hot', true);
    box.flow && box.flow.setAttribute('d', line.filter(l => up.has(l[to])).map(l => l.d).join('') || 'M0 0');
  }
  function cool() { if (!hot) return; hot.classList.remove('hot'); if (hot.flow) hot.flow.setAttribute('d', hot.net.line.map(l => l.d).join('')); hot = null; }
  if (matchMedia('(hover: hover)').matches) {
    pageEl.addEventListener('pointerover', e => { const a = e.target.closest('.sn'); if (a) trail(a); });
    pageEl.addEventListener('pointerout', e => { if (hot && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.sn'))) cool(); });
  }

  /* 제목: 이 과목의 공식이 어디에서 시작하는지. 정거장의 모양도 여기서 한 번만 설명한다 */
  function head() {
    const map = isPlane(S), all = S.s === 'A', B = document.querySelectorAll('[data-m]');
    $('head').classList.toggle('slim', map);
    $('head').classList.toggle('short', !map && S.m !== 'unit');
    B.forEach(b => { const m = b.dataset.m; b.setAttribute('aria-pressed', String(all && m === 'unit' ? map : m === S.m)); if (m === 'unit') b.textContent = all ? '노선도' : '단원별'; if (m === 'field') b.hidden = all; });
    $('examBtn').setAttribute('aria-checked', String(S.x));
    const V = pickOf(S.s), n = V.nodes.length, b = V.nodes.filter(q => q.role === 'basis').length, name = all ? '모든 과목' : subj(S.s).name, h1 = $('h1'), p = $('legend');
    if (map) { h1.textContent = `모든 과목의 공식 ${n}개를 하나로 이었어요`; p.textContent = ''; return; }
    if (S.m === 'sheet') { h1.textContent = `${name} 공식표`; p.textContent = '공식을 누르면 어디에서 나왔는지 볼 수 있어요.'; return; }
    if (S.m === 'field') { h1.textContent = `${name} 공식을 분야별로 모았어요`; p.textContent = '배우는 단원이 달라도 같은 분야의 공식은 한 노선에 있어요.'; return; }
    const from = V.inherit.length;
    h1.textContent = from && S.s !== 'P' ? `${josa(name, '은', '는')} 앞에서 배운 공식에 출발점 ${b}개를 더해 시작해요` : `${name} 공식 ${n}개는 출발점 ${b}개에서 나와요`;
    p.innerHTML = `<span class="nw"><i class="k a"></i>출발점에서</span> <span class="nw"><i class="k b"></i>새 공식을</span> <span class="nw">이끌어 내고</span> <span class="nw"><i class="k c"></i>여러</span> 상황에 응용해요. <span class="lg">공식을 누르면 어디에서 나왔는지 <span class="nw">한 줄씩</span> 따라갈 수 있어요.</span>`;
  }

  /* ───────── 공식 하나의 길 ───────── */
  const routeEl = $('route'), routes = {id: null, k: 0, open: false, all: false, W: 0};
  let net = null;
  const BASIS = {정의: n => `${josa(n, '은', '는')} 이렇게 정하고 시작해요`, 법칙: n => `${josa(n, '은', '는')} 유도하지 않고 받아들이는 법칙이에요`, '실험 법칙': n => `${josa(n, '은', '는')} 실험으로 찾아낸 법칙이에요`,
    원리: n => `${josa(n, '은', '는')} 바탕으로 삼는 원리예요`, 모형: n => `${josa(n, '은', '는')} 현상을 설명하려고 세운 모형이에요`, 측정값: n => `${josa(n, '은', '는')} 재어서 얻은 값이에요`};
  const title = n => (n.role === 'basis' ? (BASIS[n.basis.type] || BASIS.법칙)(n.name) : `${josa(n.name, '은', '는')} ${num(new Set(IX.inE.get(n.id).map(e => e.from)).size)} 공식에서 나와요`);
  function lead(n) {
    if (n.role === 'basis') { const k = IX.outE.get(n.id).length; return k ? `여기서 출발하는 공식이 ${k}개 있어요. 이름을 누르면 이어서 따라갈 수 있어요.` : '다른 공식에서 나오지 않는 출발점이에요.'; }
    const roots = [...FG.ancestors(IX, n.id)].filter(a => node(a).role === 'basis').length;
    return `출발점 ${num(roots)} 개에서 시작한 선이 여기로 모여요.`.replace(/(\d) 개/, '$1개') + ` <span class="nw">유도는 ${num(n.steps.length)} 줄이에요.</span>`;
  }
  function showRoute() {
    const n = node(S.f), same = routes.id === n.id;
    if (!same) Object.assign(routes, {id: n.id, k: 0, open: false, all: false});
    if (at().k && !quick) routes.k = at().k;
    routeEl.style.cssText = `--c:${hue(n.id)[1]};--d:${hue(n.id)[0]}`;
    const steps = n.steps || [], b = n.basis;
    routeEl.innerHTML = `<header class="rh"><h1 tabindex="-1">${esc(title(n)).replace(esc(n.name), m => (n.name.length < 15 ? `<span class="nw">${m}</span>` : m))}</h1><p>${lead(n)}</p></header><div class="rb" id="rb"><div class="nb" id="nb"></div>`
      + (b ? `<div class="bs"><section><h2>무엇을 정했나요?</h2><p>${raise(b.what)}</p></section><section><h2>어떻게 확인하나요?</h2><p>${raise(b.check)}</p></section></div></div>`
        : `</div><div class="nav" id="nav"><button type="button" class="nx"></button><button type="button" class="pl">이전</button><button type="button" class="pl al">한꺼번에 보기</button><span class="cn"></span></div><ol class="ls" id="ls" aria-live="polite" aria-label="유도 과정">${steps.map((s, i) => lineOf(n, s, i)).join('')}</ol>`)
      + `<section class="kd" id="kd" hidden><h2>여기에서 이어지는 공식</h2><div></div></section><div class="xt">${more(n)}</div>`;
    FV.fill(routeEl).then(room).catch(() => {});
    layRoute(!same);
    step(routes.k, true);
  }
  function lineOf(n, s, i) {
    const uses = (s.uses || []).map(u => `<a data-id="${esc(u)}" href="#f=${encodeURIComponent(u)}" style="--c:${hue(u)[1]}"><i${node(u).role === 'basis' ? ' class="a"' : ''}></i>${esc(node(u).name)}</a>`).join('');
    return `<li hidden data-i="${i + 1}"><i class="so" aria-hidden="true"></i>${s.tex ? `<div class="fx big" data-fit data-tex="${esc(s.tex)}"></div>` : ''}<div class="sy"><p>${raise(s.say)}</p>${uses ? `<p class="us">${uses}</p>` : ''}</div></li>`;
  }
  /** 다른 꼴 · 미적분 · 심화인 까닭 · 실험 · 교육과정의 자리 */
  function more(n) {
    const out = [], sec = (h, body) => out.push(`<section><h2>${h}</h2>${body}</section>`), one = t => `<div class="ms">${(/\\quad/.test(t) ? FN.pieces(t)[1] : [t]).map(p => `<div class="fx mid" data-fit data-tex="${esc(p)}"></div>`).join('')}</div>`;
    if (n.forms) sec('다른 모양으로도 써요', n.forms.map(one).join(''));
    if (n.note) sec('알아 두면 좋아요', `<p>${raise(n.note)}</p>`);
    if (n.calc) sec('미적분으로 보면', n.calc.map(s => one(s.tex) + `<p>${raise(s.say)}</p>`).join(''));
    if (n.scope) sec(n.scope === 'out' ? '2022 개정 교육과정에는 없어요' : '왜 심화인가요?', `<p>${raise(n.why || '성취기준에 따로 나오지 않거나 뜻만 간단히 다루는 내용이에요. 앞뒤 공식을 잇고 이해를 돕기 위해 함께 두었어요.')}</p>`);
    const L = (n.concepts || []).filter(c => labs.has(c)).map(c => labs.get(c));
    if (L.length) sec('실험으로 보기', `<ul class="lb">${L.map(x => `<li><a href="../${x.id.replace('-', '/')}/"><b>${esc(x.ask)}</b><small>${esc(x.name)}</small></a></li>`).join('')}</ul>`);
    const u = IX.unitOf.get(n.unit), g = IX.bigOf.get(u.big), s = IX.subjOf.get(g.subject);
    sec('어디에서 배우나요?', `<p><a class="wh" href="#s=${s.id}&m=u&u=${u.code}" data-u="${u.code}" data-s="${s.id}">${esc(s.name)}의 ${quote(esc(u.name))}</a>${u.std ? ` <span class="std">${u.std.map(x => `[${x}]`).join(' ')}</span>` : ''}</p>${n.exam ? `<p>임용 ${n.exam.map(x => `${x.slice(0, 4)}학년도 전공 ${x[4]}`).join(', ')}에 나온 소재예요.</p>` : ''}<p><a class="wh" href="#s=A&m=u${S.x ? '&x=1' : ''}" data-all="${esc(n.id)}">전체 노선도에서 자리 보기</a></p>`);
    return out.join('');
  }
  /** 노선을 놓는다(폭이 바뀌거나 접은 것을 펼칠 때도) */
  function layRoute(fresh) {
    const box = $('nb'), W = Math.min(1440, inner(routeEl)), H = Math.max(330, innerHeight - 440), L = FN.route(D, IX, routes.id, W, H, R, {open: routes.open, all: routes.all});
    routes.W = W;
    const o = {hue: id => (id[0] === '+' ? ['#566472', '#aab5be'] : hue(id)), node, href: id => (id[0] === '+' ? '' : '#f=' + encodeURIComponent(id)), down: L.down, each: true};
    net = FV.draw(L, o);
    net.classList.add('run', 'way');
    if (fresh && !reduced) net.classList.add('grow');
    $('rb').classList.toggle('beside', !L.down && !!node(routes.id).basis && L.w + 420 < W);      // 출발점의 짧은 길: 설명을 옆에
    box.replaceChildren(net);
    net.net.el[routes.id].setAttribute('aria-current', 'true');
    for (const l of net.net.line) { if (l.a === routes.id) { l.kid = true; l.p.classList.add('kid'); l.f.remove(); } if (net.classList.contains('grow')) { const x = (L.down ? L.at[l.a].y / L.h : L.at[l.a].x / L.w) * .9; l.p.style.animationDelay = l.f.style.animationDelay = x + 's'; } }
    if (net.classList.contains('grow')) for (const id in net.net.el) net.net.el[id].style.animationDelay = (L.down ? L.at[id].y / L.h : L.at[id].x / L.w) * .9 + 's';
    net.style.marginTop = (L.up || 0) + 'px';
    if (L.note) { const c = document.createElement('p'); c.className = 'nk'; c.textContent = '여기에서 이어져요'; c.style.cssText = `left:${L.note.x}px;top:${L.note.y - (L.up || 0)}px`; net.append(c); }
    const kd = $('kd');
    kd.hidden = !L.kids;
    if (L.kids) { const k = FV.draw(L.kids, {...o, each: false}); k.classList.add('kids'); kd.lastElementChild.replaceChildren(k); }
    FV.fill(box).catch(() => {});
  }
  /** 유도의 k 번째 줄까지. 0 = 길 전체 */
  function step(k, quiet) {
    const n = node(routes.id), T = (n.steps || []).length;
    if (!T) return;
    routes.k = k = Math.max(0, Math.min(T, k));
    const now = new Set(k ? n.steps[k - 1].uses || [] : []), past = new Set(n.steps.slice(0, Math.max(0, k - 1)).flatMap(s => s.uses || [])), {el, line} = net.net;
    net.classList.toggle('go1', k > 0);
    for (const id in el) { el[id].classList.toggle('lit', now.has(id) || id === n.id); el[id].classList.toggle('was', !now.has(id) && past.has(id)); }
    for (const l of line) { const on = l.b === n.id && now.has(l.a); l.p.classList.toggle('lit', on); l.f.classList.toggle('lit', on); l.p.classList.toggle('was', !on && l.b === n.id && past.has(l.a)); }
    const L = [...$('ls').children];
    L.forEach((li, i) => { li.hidden = i >= k; li.classList.toggle('now', i === k - 1); });
    const left = T - k;
    /* 단추는 그대로 두고 글만 바꾼다(누른 단추의 초점이 옮겨 다니지 않게) */
    const [nx, pv, al, cn] = $('nav').children;
    nx.dataset.k = left ? k + 1 : 0;
    nx.textContent = !k ? '한 줄씩 따라가기' : left ? '다음 줄' : '처음부터 다시 보기';
    pv.dataset.k = k - 1;
    pv.hidden = !k;
    al.dataset.k = T;
    al.hidden = !!k || T < 2;
    cn.textContent = k ? `${T}줄 가운데 ${['', '첫', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][k] || k}째 줄` : '';
    room();
    if (quiet || !k) return;
    const li = L[k - 1], r = li.getBoundingClientRect(), foot = innerWidth < 1000 ? 92 : 24;
    if (r.bottom > innerHeight - foot) scrollBy({top: r.bottom - innerHeight + foot, behavior: reduced ? 'auto' : 'smooth'});
  }
  /** 넓은 화면: 수식 칸의 폭을 지금 보이는 수식에 맞춘다(설명이 바로 옆에 오게) */
  function room() {
    const L = $('ls');
    if (!L) return;
    if (innerWidth < 700) { L.querySelectorAll('li:not([hidden]) .big').forEach(FV.shrink); return; }
    L.querySelectorAll('.big').forEach(e => { e.style.fontSize = ''; });
    const W = L.clientWidth - 46, w = Math.max(200, ...[...L.querySelectorAll('li:not([hidden]) .big')].map(e => { const b = [...e.querySelectorAll('.katex-html>.base')]; return b.length ? b[b.length - 1].getBoundingClientRect().right - b[0].getBoundingClientRect().left : 0; }));
    L.style.setProperty('--fw', Math.min(W * .6, w + 8) + 'px');
    L.querySelectorAll('li:not([hidden]) .big').forEach(FV.shrink);
  }
  /* 수식 글꼴이 늦게 오면 폭을 다시 잰다 */
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (S.f) { routeEl.querySelectorAll('.mid').forEach(FV.shrink); room(); } });
  routeEl.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (b) { step(+b.dataset.k); if (b.hidden && !e.detail) $('nav').firstElementChild.focus({preventScroll: true}); return; }      // 글쇠로 누른 단추가 사라지면 초점을 옆 단추로
    const m = e.target.closest('button.sn');
    if (m) { if (m.dataset.id === '+far') { open(net.net.L.deeper); return; } if (m.dataset.id === '+up') routes.open = true; else routes.all = true; layRoute(); step(routes.k, true); }
  });

  /* ───────── 무엇을 보일지 ───────── */
  const goneY = new Map();
  function render() {
    const page = isPage(S), way = !!S.f;
    cool();
    document.body.className = way ? 'on-route' : page ? 'on-page' : 'on-plane';
    $('head').hidden = way;
    pageEl.hidden = !page;
    routeEl.hidden = !way;
    $('plane').hidden = way || page;
    for (const b of $('subj').children) { if (b.dataset.s === 'X') b.hidden = !S.x; const on = b.dataset.s === S.s; if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
    $('backName').textContent = way ? '지도로 돌아가기' : '물리 실험실';
    $('back').setAttribute('href', way ? mapHash() : '../');
    if (!way) head();
    if (page) showPage(); else if (way) showRoute();
    if (!way && !page) showPlane(); else if (plane) plane.hide();
    document.title = way ? `${node(S.f).name} · 공식 지도` : `${S.s === 'A' ? '전체' : subj(S.s).name} · 공식 지도`;
  }

  /* ── 「전체」 노선도: 처음 열 때 코드 · 배치 · 수식의 글자 자리를 불러온다 ── */
  const script = f => new Promise((ok, no) => { const e = document.createElement('script'); e.src = f; e.async = false; e.onload = ok; e.onerror = () => no(new Error(f)); document.head.append(e); });
  let codeJob = null, planeKey = '';
  const files = new Map(), file = f => { if (!files.has(f)) files.set(f, getJSON(f).catch(e => { files.delete(f); throw e; })); return files.get(f); };
  async function needPlane() {
    const x = S.x, key = 'x' + x;
    if (plane && planeKey === key) return;
    codeJob = codeJob || Promise.all(['whole.js', 'paint.js', 'plane.js'].map(script)).catch(e => { codeJob = null; throw e; });
    const [, J, ...glyphs] = await Promise.all([codeJob, file(x ? 'whole-exam.json' : 'whole.json'), file('../data/formulas.glyphs.json'), ...(x ? [file('../data/formulas-exam.glyphs.json')] : [])]);
    if (!plane) plane = window.FormulaPlane.create({open, moved: () => { clearTimeout(movedT); movedT = setTimeout(() => { if (isPlane(S) && !plane.busy()) keepY(); }, 300); }});
    for (const g of glyphs) if (!g.done) { plane.P.add(g); g.done = plane.P.loadFonts(g, D.nodes.map(n => n.name).join('')); }
    await Promise.race([Promise.all(glyphs.map(g => g.done)), new Promise(ok => setTimeout(ok, 1500))]);
    if (x !== S.x) return needPlane();
    plane.data(D, IX, J, hues);
    planeKey = key;
    Promise.all(glyphs.map(g => g.done)).then(() => plane.redraw());
  }
  let movedT = 0;
  async function showPlane() {
    const to = {u: S.u, c: S.c, near: S.near, pin: S.pin};
    S.near = S.pin = null;
    $('map').classList.toggle('wait', !plane || planeKey !== 'x' + S.x);
    try { await needPlane(); } catch (e) { console.warn(e); say('노선도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
    $('map').classList.remove('wait');
    if (isPlane(S)) plane.show(to);
  }

  /* ── 주소와 기록. state = {i 몇 번째인지, m 마지막으로 본 지도가 몇 번째인지, y 읽던 높이, k 유도의 몇째 줄} ── */
  const at = () => history.state || {i: 0, m: -1, y: 0};
  function hash(q) {
    const p = [`s=${q.s}`, `m=${KEY[q.m]}`];
    if (q.x) p.push('x=1');
    if (q.f) p.push('f=' + encodeURIComponent(q.f)); else if (isPlane(q)) { if (plane && plane.S() && planeKey === 'x' + S.x && !$('plane').hidden && !q.near) p.push(plane.place()); else if (q.c) p.push('c=' + q.c.join()); else if (q.u) p.push('u=' + q.u); } else if (q.u) p.push('u=' + q.u);
    return '#' + p.join('&');
  }
  /** 길에서 돌아갈 지도 주소: 그 공식의 단원 */
  const mapHash = () => (S.s === 'A' ? `#s=A&m=${KEY[S.m]}${S.x ? '&x=1' : ''}` : hash({...S, f: null, s: sidOf(S.f), m: 'unit', u: node(S.f).unit}));
  function read() {
    const p = new URLSearchParams(location.hash.slice(1)), c = (p.get('c') || '').split(',').map(Number), s = p.get('s');
    return {any: location.hash.length > 1, s: /^[PMEXA]$/.test(s || '') ? s : null, m: MODES[p.get('m')], x: p.has('x') ? p.get('x') === '1' : null, f: p.get('f'), u: p.get('u') || '', c: c.length === 3 && c.every(isFinite) && c[2] > 0 ? c : null};
  }
  /** 주소 → 상태. 과목이 없는 예전 주소: 보기(m)만 있으면 전체, 공식(f)이나 단원(u)이 있으면 그 과목 */
  function apply(h) {
    S.f = h.f && IX.byId.has(h.f) ? h.f : null;
    S.u = h.u;
    S.c = h.c;
    const uOf = IX.unitOf.get(h.u);
    S.m = h.m || (h.any ? 'unit' : MODES[store.get('m2')] || 'unit');
    S.s = h.s || (h.any ? (S.f ? (h.m ? 'A' : sidOf(S.f)) : uOf ? IX.bigOf.get(uOf.big).subject : h.m ? 'A' : 'P') : store.get('s2') || 'P');
    if (S.s !== 'A' && !subj(S.s)) S.s = 'P';
  }
  const keepY = () => { try { history.replaceState({...at(), y: scrollY, k: S.f ? routes.k : 0}, '', hash(S)); } catch (e) { /* 너무 잦은 기록 */ } };
  /** 새 화면으로. 지금 자리를 적어 두고 넘어간다 */
  function go(q, o) {
    keepY();
    const was = at(), map = S.f ? was.m : was.i;
    Object.assign(S, {f: null, u: '', c: null}, q);
    store.set('m2', S.m); store.set('s2', S.s);
    quick = true;
    render();
    quick = false;
    try { history.pushState({i: was.i + 1, m: S.f ? map : was.i + 1, y: 0}, '', hash(S)); } catch (e) { /* 기록을 막은 브라우저 */ }
    land(o);
  }
  const station = id => pageEl.querySelector(`[data-id="${CSS.escape(id)}"]:not(.via)`);
  /** 주소의 u(단원 · 영역 · 분야)가 지금 보기에서 놓인 곳. 분야별에서 단원을 찾으면 그 단원의 첫 공식이 있는 분야로 */
  function place(u) {
    const e = $('u-' + u) || $('a-' + u), n = e ? null : pickOf(S.s).nodes.find(q => q.unit === u || q.field === u || IX.unitOf.get(q.unit).big === u);
    return e || (n && ($('u-' + n.field) || $('u-' + n.unit)));
  }
  /** 도착한 자리: 단원이나 공식이 있으면 거기로, 없으면 y */
  function land(o) {
    o = o || {};
    if (isPlane(S)) { scrollTo(0, 0); return; }
    if (rest && !S.f && (o.y || o.show || S.u)) rest();
    const e = !S.f && !o.y && ((o.show && station(o.show)) || (S.u && place(S.u)));
    if (!e) { scrollTo(0, o.y || 0); return; }
    const r = e.getBoundingClientRect();
    scrollTo(0, Math.max(0, scrollY + r.top - (o.show ? innerHeight * .36 : 78)));
    if (o.show) { e.classList.add('hi'); setTimeout(() => e.classList.remove('hi'), 2600); }
  }
  const open = id => { if (IX.byId.has(id) && id !== S.f) go({f: id}); };
  /** 지도로: 보던 지도가 기록에 있으면 그 자리로 되돌아가고, 바로 들어온 길이면 그 공식의 단원으로 */
  function toMap() {
    const t = at(), id = S.f;
    if (t.m >= 0 && t.m < t.i) { back = id; history.go(t.m - t.i); return; }
    go({s: S.s === 'A' ? 'A' : sidOf(id), m: S.s === 'A' ? S.m : 'unit', near: id, pin: id}, {show: id});
  }
  let back = null;
  addEventListener('popstate', async e => {
    const h = read(), st = e.state;
    if (!st) { const t = lastI + 1; history.replaceState({i: t, m: h.f ? -1 : t, y: 0}, '', location.hash); }
    lastI = at().i;
    if ((h.x === null ? false : h.x) !== S.x) await setExam(!!h.x);
    apply(h);
    const id = back;
    back = null;
    S.pin = id;
    render();
    S.pin = null;
    land(st ? {y: st.y} : {});
    if (isPage(S) && id) { const a = station(id); if (a) { a.focus({preventScroll: true}); a.classList.add('hi'); setTimeout(() => a.classList.remove('hi'), 2600); } }
  });
  let lastI = 0, tick = 0;
  addEventListener('scroll', () => {
    clearTimeout(tick);
    pageEl.classList.add('still');      // 넘기는 동안에는 점을 멈춰 폰에서도 매끄럽게
    tick = setTimeout(() => {
      pageEl.classList.remove('still');
      if (!D || S.f || !isPage(S)) return;
      /* 방금 찾아온 단원이 아직 제자리에 있으면 주소도 그대로. 공식표는 여러 줄이라 맨 왼쪽 줄만 본다 */
      const at = S.u && place(S.u), y = at ? at.getBoundingClientRect().top : 0;
      if (!(y > 60 && y < 96)) {
        const L = [...pageEl.querySelectorAll('.un[id]')].map(u => [u, u.getBoundingClientRect()]), top = (L.filter(([, q]) => q.top < 120 && (S.m !== 'sheet' || q.left < 100)).pop() || [])[0];
        S.u = top && scrollY > 80 ? top.id.slice(2) : '';
      }
      keepY();
    }, 220);
  }, {passive: true});

  /* ───────── 임용 물리 ───────── */
  let job = null;
  const loadExam = () => job || (job = getJSON('../data/formulas-exam.json').then(x => { EXAM = x; }).catch(e => { job = null; throw e; }));
  async function setExam(on) {
    if (on && !EXAM) {
      $('examBtn').classList.add('busy');
      try { await loadExam(); } catch (e) { say('임용 물리 공식을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return false; } finally { $('examBtn').classList.remove('busy'); }
    }
    S.x = on;
    store.set('exam', on ? '1' : '0');
    setData();
    return true;
  }
  function setData() {
    D = FG.compose(BASE, S.x ? EXAM : null);
    IX = FG.index(D);
    pages.clear();
    pageKey = '';
    routes.id = null;
  }
  $('examBtn').addEventListener('click', async () => {
    const on = !S.x, near = isPlane(S) && plane ? plane.center() : null;
    if (!(await setExam(on))) return;
    go({s: on ? (S.s === 'A' ? 'A' : 'X') : S.s === 'X' ? 'P' : S.s, near: near && IX.byId.has(near) ? near : null});
    say(on ? (S.s === 'A' ? '임용 물리 공식까지 이었어요.' : '「임용 물리」 과목이 생겼어요.') : '임용 물리를 껐어요.');
  });
  let sayT = 0;
  function say(t) { const e = $('say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 2800); }

  /* ───────── 막대 ───────── */
  /* 좁은 화면에서는 과목 이름이 막대 아래로 내려온다. 막대는 위에 붙어 있고 과목은 함께 넘어간다 */
  const slim = matchMedia('(max-width: 860px)'), seat = () => { const t = $('subj'); if (slim.matches) document.querySelector('main').prepend(t); else document.querySelector('.top strong').after(t); };
  seat();
  slim.addEventListener('change', seat);
  $('subj').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; if (b.dataset.s === S.s && !S.f) scrollTo({top: 0, behavior: reduced ? 'auto' : 'smooth'}); else go({s: b.dataset.s}); });
  document.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { const m = b.dataset.m; if (b.getAttribute('aria-pressed') !== 'true') go({m, u: S.s === 'A' ? '' : S.u}); }));
  $('back').addEventListener('click', e => { if (S.f && !e.ctrlKey && !e.metaKey) { e.preventDefault(); toMap(); } });
  document.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    const a = e.target.closest('a[data-id], a[data-u], a[data-all]');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.all) { go({s: 'A', m: 'unit', near: a.dataset.all, pin: a.dataset.all}); return; }
    if (outEl.contains(a) && innerWidth < 1000) outline(false);
    if (a.dataset.id) open(a.dataset.id); else go({s: a.dataset.s, m: 'unit', u: a.dataset.u});
  });

  /* ── 목차: 글쇠와 화면 낭독기로 다니는 길 ── */
  const outEl = $('outline');
  function outline(on) {
    outEl.hidden = !on;
    $('outlineBtn').setAttribute('aria-expanded', String(on));
    if (!on) return;
    const role = {basis: ' (출발점)', derived: '', applied: ''};
    outEl.innerHTML = `<div class="oh"><h2>목차</h2><button type="button" id="outClose">닫기</button></div>` + D.subjects.map(s => `<section><h3>${esc(s.name)}</h3>${D.bigUnits.filter(b => b.subject === s.id).map(b => `<h4>${esc(b.name)}</h4>${D.units.filter(u => u.big === b.id).map(u => {
      const L = D.nodes.filter(n => n.unit === u.code);
      return `<details${S.f && node(S.f).unit === u.code ? ' open' : ''}><summary>${esc(u.name)}</summary><p><a data-s="${s.id}" data-u="${u.code}" href="#s=${s.id}&m=u&u=${u.code}">지도에서 보기</a></p>${L.length ? `<ul>${L.map(n => `<li><a data-id="${esc(n.id)}" href="#f=${encodeURIComponent(n.id)}"${S.f === n.id ? ' aria-current="true"' : ''}>${esc(n.name)}<span class="sr">${role[n.role]}</span></a></li>`).join('')}</ul>` : `<p class="no">${esc(u.note || '')}</p>`}</details>`;
    }).join('')}`).join('')}</section>`).join('') + '<p class="no">교육부 고시 제2022-33호 [별책 9] 과학과 교육과정의 차례예요.</p>';
    $('outClose').onclick = () => { outline(false); $('outlineBtn').focus(); };
    const cur = outEl.querySelector('[aria-current]') || outEl.querySelector('summary');
    cur.focus();
    if (S.f) cur.scrollIntoView({block: 'center'});
  }
  $('outlineBtn').addEventListener('click', () => outline(outEl.hidden));

  /* ── 찾기 ── */
  const qIn = $('q'), results = $('results');
  let hits = [], hitI = -1;
  const shut = () => { results.hidden = true; qIn.setAttribute('aria-expanded', 'false'); qIn.removeAttribute('aria-activedescendant'); };
  function showResults() {
    const q = qIn.value.trim();
    if (!q || !D) { shut(); return; }
    hits = FG.search(D, q, 14);
    hitI = hits.length ? 0 : -1;
    results.innerHTML = hits.length ? hits.map((id, i) => { const n = node(id); return `<li role="option" id="r${i}" data-id="${esc(id)}" style="--c:${hue(id)[1]}"><i class="${n.role}"></i><b>${esc(n.name)}</b><small>${esc(subj(sidOf(id)).name)}</small><span data-one data-tex="${esc(n.tex)}"></span></li>`; }).join('')
      : `<li class="none">찾는 공식이 없어요. ${S.x ? '다른 낱말로 찾아보세요.' : '대학 수준의 공식이면 임용 물리까지 켜고 찾아보세요.'}</li>`;
    results.hidden = false;
    qIn.setAttribute('aria-expanded', 'true');
    FV.fill(results).catch(() => {});
    mark();
  }
  function mark() {
    [...results.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === hitI)));
    if (hitI < 0) return;
    qIn.setAttribute('aria-activedescendant', 'r' + hitI);
    results.children[hitI].scrollIntoView({block: 'nearest'});
  }
  const choose = id => { shut(); qIn.blur(); open(id); };
  qIn.addEventListener('input', showResults);
  qIn.addEventListener('focus', () => { if (qIn.value.trim()) showResults(); });
  qIn.addEventListener('keydown', e => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) { hitI = (hitI + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(); e.preventDefault(); }
    else if (e.key === 'Enter' && hitI >= 0 && !results.hidden) { choose(hits[hitI]); e.preventDefault(); } else if (e.key === 'Escape') shut();
  });
  results.addEventListener('pointerdown', e => e.preventDefault());
  results.addEventListener('click', e => { const li = e.target.closest('li[data-id]'); if (li) choose(li.dataset.id); });
  document.addEventListener('click', e => { if (!e.target.closest('.fd')) shut(); });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/' && document.activeElement !== qIn) { qIn.focus(); qIn.select(); e.preventDefault(); }
    else if (e.key === 'Escape' && document.activeElement !== qIn) { if (!outEl.hidden) { outline(false); $('outlineBtn').focus(); } else if (S.f) toMap(); }
    else if (S.f && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !node(S.f).basis && document.activeElement !== qIn) { step(routes.k + (e.key === 'ArrowRight' ? 1 : -1)); }
  });

  /* 폭이 바뀌면 다시 놓는다. 읽던 단원은 그대로 */
  let sizeT = 0;
  addEventListener('resize', () => {
    clearTimeout(sizeT);
    sizeT = setTimeout(() => {
      if (!D) return;
      if (S.f) { if (Math.min(1440, inner(routeEl)) !== routes.W) { layRoute(); step(routes.k, true); } return; }
      if (!isPage(S)) return;
      const key = pageKey, u = S.u, e = u && $('u-' + u), y = e ? e.getBoundingClientRect().top : 0;
      showPage();
      if (pageKey !== key && u) { if (rest) rest(); if ($('u-' + u)) scrollBy(0, $('u-' + u).getBoundingClientRect().top - y); }
    }, 120);
  });

  /* ───────── 시작 ───────── */
  async function start() {
    const [d, sizes, L] = await Promise.all([getJSON('../data/formulas.json'), getJSON('sizes.json'), getJSON('../data/labs.json')]);
    BASE = d;
    R = FN.ruler(sizes);
    hues = Object.fromEntries(Object.entries(L.fields).map(([k, f]) => [k, f.c]));
    tint = Object.fromEntries(Object.entries(L.fields).map(([k, f]) => [k, f.name]));
    labs = new Map(L.labs.map(x => [x.id, x]));
    const h = read(), known = !h.f || d.nodes.some(n => n.id === h.f);
    if (h.x !== null ? h.x : h.any ? h.s === 'X' || !known : store.get('exam') === '1') await loadExam().then(() => { S.x = true; }).catch(() => {});
    setData();
    apply(h);
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const st = history.state;
    if (!st || st.i === undefined) history.replaceState({i: 0, m: S.f ? -1 : 0, y: 0}, '', location.hash || location.pathname);
    lastI = at().i;
    render();
    land(st && st.y ? {y: st.y} : {});
    window.__fm = {S, D: () => D, IX: () => IX, R, FN, go, open, step, plane: () => plane, net: () => net, idle: () => !rest && !(plane && plane.busy())};      // 확인용
  }
  start().catch(err => { console.error(err); $('h1').textContent = '공식 지도를 불러오지 못했어요. 새로고침해 주세요.'; });
})();
