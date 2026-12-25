/* 공식 지도: 그래프 계산(순수 함수). 화면(map.js · plane.js), 배치(nets.js · whole.js), 테스트(tests/formulas-*.test.cjs)가 같이 쓴다. 어디에 놓을지는 nets.js 와 whole.js 가 정한다
     compose(data/formulas.json, data/formulas-exam.json 또는 null)  2022 개정 세 과목 + (임용 키를 켜면) 임용 물리. 임용 공식에는 ext: true 가 붙는다
     pick(합친 것, 과목 id)  과목 하나만. 다른 과목에서 들어오는 선은 inherit 에 따로 담는다 */
(function (root) {
  'use strict';

  /** 임용 키: 꺼짐(exam 없음) = 2022 개정 세 과목 / 켜짐 = 임용 물리까지 */
  function compose(data, exam) {
    if (!exam) return data;
    return Object.assign({}, data, {
      subjects: data.subjects.concat(exam.subjects), bigUnits: data.bigUnits.concat(exam.bigUnits), units: data.units.concat(exam.units),
      nodes: data.nodes.concat(exam.nodes.map(n => Object.assign({ext: true, level: 'exam'}, n))),
      edges: data.edges.concat(exam.edges),
    });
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

  /** 재어 둔 크기(sizes.json)와 글자 자리(glyphs)가 지금 데이터로 만든 것인지 알아보는 지문: 이름 + 수식의 해시 */
  function texKey(n) {
    let h = 5381;
    for (const c of n.name + '|' + n.tex) h = (h * 33 ^ c.codePointAt(0)) >>> 0;
    return h.toString(36);
  }

  /** 공식의 분야 → 다섯 가지 색(data/labs.json 의 fields). 없는 것은 역학. HUES 는 배우는 차례 */
  const HUES = ['mech', 'heat', 'em', 'wave', 'modern'], HUE = {thermo: 'heat', wave: 'wave', relativity: 'modern', quantum: 'modern', electric: 'em', circuit: 'em', magnetic: 'em'}, hueOf = f => HUE[f] || 'mech';

  const api = {HUES, hueOf, compose, pick, index, findCycle, ancestors, descendants, depths, search, allTex, norm, texKey};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FormulaGraph = api;
})(typeof self !== 'undefined' ? self : this);
