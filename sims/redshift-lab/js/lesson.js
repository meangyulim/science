import { EQUAL_BRIGHTNESS_Z, MPC_TO_100MLY, stretchSteps, timeOfZ, TRANSITION_Z, UNIVERSES } from './journey.js?v=20261205';

export const EMITTED_NM = 400;
// 수업 예시: 가까운 초신성 (400 nm → 600 nm, 우주가 1.5배로 커지는 동안 온 빛)
export const LESSON_Z = 0.5;

// 보충 자료 순서: 파장이 늘어남 → 가까운 초신성 '멀게'(가속) → 왜 꺾이나(감속) → 보충 자료 그래프 ①~④
export const SCENES = [
  {
    id: 'spring', label: '파장이 늘어난다',
    title: '우주가 커지면 빛의 파장은 어떻게 될까?',
    description: '용수철을 공간이라고 생각해 보세요. 1.5배로 늘리면 눈금 한 칸도, 그 위를 지나는 빛의 파장도 1.5배가 됩니다. 400 nm가 600 nm로 — 이것이 적색편이입니다.',
  },
  {
    id: 'time', label: '걸린 시간', view: 'size', z: LESSON_Z,
    title: '1.5배로 커지는 데 얼마나 걸렸을까?',
    description: '높이는 우주 크기(오늘 = 1)입니다. 오늘 600 nm로 도착하려면 두 우주 모두 크기가 오늘의 0.67배일 때 빛이 출발해야 합니다. 같은 높이를 오르는 데 어느 쪽이 더 오래 걸릴까요?',
  },
  {
    id: 'distance', label: '출발한 곳', view: 'size', z: LESSON_Z,
    title: '더 오래 걸린 빛은 어디서 출발했을까?',
    description: '초신성이 빛을 내는 순간마다 멈춥니다. 그 순간 초신성에서 지구까지의 거리(각 줄 아래 막대)를 비교해 보세요. 멀리서 낸 빛일수록 지구에 올 때까지 넓게 퍼져 어둡게 보입니다.',
  },
  {
    id: 'steps', label: '왜 꺾일까',
    title: '과거로 갈수록 느렸다가 다시 빨라지면?',
    description: '2장면처럼 ‘같은 비율로 커지는 데 걸린 시간’을 한 단계씩 잽니다. 막대는 그 단계에서 우리 우주가 등속 팽창보다 더 걸린 시간입니다. 그동안 두 우주의 크기가 같으므로, 더 오래 걸린 만큼 빛이 더 멀리 갑니다. 그래서 막대들의 평균(금색 선) = 출발한 곳이 더 먼 정도입니다.',
  },
  {
    id: 'handout', label: '보충 자료 그래프',
    title: '더 먼 초신성은 왜 다시 가깝게 찍힐까?',
    description: '보충 자료의 그래프입니다. 점을 따라가며 0선보다 위(예상보다 어둡다 = 멀게)인지, 아래(예상보다 밝다 = 가깝게)인지 읽어 보세요.',
  },
];

// 4장면: 단계 막대를 몇 개까지 보일지
export const STEP_COUNT = 11;
export const STEPS = stretchSteps(STEP_COUNT);
export const STEP_STOPS = [
  { count: 4, hint: '가속이 시작된 때까지 단계를 늘립니다.' },
  { count: 5, hint: '감속 팽창 시기의 단계를 더합니다.' },
  { count: 8, hint: '약 104억 년 전까지 단계를 더합니다.' },
  { count: 11, hint: '보충 자료 그래프에서 확인합니다.' },
];

// 5장면: 보충 자료 그래프를 ① → ④ 순서로 읽는다 (z: null → 0선을 지나는 곳)
export const HANDOUT_STOPS = [
  { z: 0, mark: '①', label: '그래프 읽는 법', hint: '3장면에서 본 가까운 초신성을 그래프에서 찾습니다.' },
  { z: 0.5, mark: '②', label: '가까운 초신성', hint: '더 먼 초신성으로 갑니다.' },
  { z: 1.0, mark: '③', label: '먼 초신성', hint: '곡선이 0선을 지나는 곳으로 갑니다.' },
  { z: null, mark: '0선', label: '0선을 지나는 곳', hint: '더 먼 초신성으로 갑니다.' },
  { z: 1.5, mark: '④', label: '더 먼 초신성', hint: '이전 버튼으로 점들을 다시 비교할 수 있습니다.' },
];
export const TRANSITION_TIME = timeOfZ(TRANSITION_Z);   // 감속 → 가속 전환, 약 61억 년 전
export const ZERO_TIME = timeOfZ(EQUAL_BRIGHTNESS_Z);  // 0선을 지나는 곳, 약 86억 년 전
export const GAP_STOP = 3;                             // 이 점부터 '출발한 곳 차이만 따진' 점선을 함께 보인다

const number = new Intl.NumberFormat('ko-KR');
const scaleNumber = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const springScale = (gap) => scaleNumber.format(gap / 4);
export const nm = (value) => number.format(Math.round(value));
export const emitDistance = (journey) => MPC_TO_100MLY * journey.emit.properMpc;
export const emitTime = (journey) => 10 * journey.emit.lookbackGyr;

export function drawOptics(svg, gap) {
  const stretch = gap / 4;
  const wavelength = EMITTED_NM * stretch;
  const period = 51 * stretch;
  const left = (520 - period) / 2;
  const right = left + period;
  const yRuler = 69, yWave = 168, amplitude = 22;
  const ticks = Array.from({ length: 13 }, (_, i) => left + (i - 6) * period)
    .filter((x) => x > 27 && x < 493);
  const wave = Array.from({ length: 236 }, (_, i) => {
    const x = 25 + 2 * i;
    const y = yWave - amplitude * Math.cos(2 * Math.PI * (x - left) / period);
    return `${i ? 'L' : 'M'} ${x} ${y.toFixed(2)}`;
  }).join(' ');

  svg.innerHTML = `
    <defs>
      <linearGradient id="optics-projection" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#ffdc8a" stop-opacity=".23"/>
        <stop offset=".72" stop-color="#ffdc8a" stop-opacity=".06"/>
        <stop offset="1" stop-color="#ffdc8a" stop-opacity=".15"/>
      </linearGradient>
    </defs>
    <text x="25" y="27" class="t-m optics-label">공간에 찍힌 눈금</text>
    <rect x="${left}" y="48" width="${period}" height="143" rx="8" fill="url(#optics-projection)"/>
    <path d="M25 ${yRuler} H495 M25 ${yWave} H495" class="optics-axis"/>
    <path d="${ticks.map((x) => `M ${x} ${yRuler - 12} v24`).join(' ')}" class="optics-ticks"/>
    <path d="M ${left} ${yRuler} V ${yWave - amplitude} M ${right} ${yRuler} V ${yWave - amplitude}" class="optics-guide"/>
    <path d="M ${left} ${yRuler - 12} v24 M ${right} ${yRuler - 12} v24" class="optics-marker"/>
    <circle cx="${left}" cy="${yRuler}" r="4.8" class="optics-dot"/>
    <circle cx="${right}" cy="${yRuler}" r="4.8" class="optics-dot"/>
    <text x="25" y="128" class="t-m optics-label">빛의 이웃한 마루</text>
    <path d="${wave}" class="optics-wave-glow"/>
    <path d="${wave}" class="optics-wave"/>
    <circle cx="${left}" cy="${yWave - amplitude}" r="4.8" class="optics-dot"/>
    <circle cx="${right}" cy="${yWave - amplitude}" r="4.8" class="optics-dot"/>
    <path d="M ${left} 196 V205 H ${right} V196" class="optics-marker"/>
    <text x="260" y="231" text-anchor="middle" class="optics-value">${nm(wavelength)} nm</text>`;
  svg.setAttribute('aria-label', `공간의 눈금 간격과 파장이 처음의 ${springScale(gap)}배. 빛의 파장 ${nm(wavelength)} 나노미터.`);
}

function metric(title, value) {
  return `<div><dt>${title}</dt><dd>${value}</dd></div>`;
}

const percent = (ratio) => Math.round(100 * Math.abs(ratio - 1));

// 2·3장면을 마친 뒤(오늘 도착) 보이는 결과
export function lessonResult(scene, comparison) {
  const { z, ours, coast, distanceRatio, fluxRatio, deltaMag } = comparison;
  const nmToday = nm(EMITTED_NM * (1 + z));
  switch (scene) {
    case 'time': {
      const extra = emitTime(ours) - emitTime(coast);
      return `<dl class="lesson-metrics">
        ${metric('<span class="model-ours">우리 우주</span>의 빛이 걸린 시간', `${emitTime(ours).toFixed(1)}억 년`)}
        ${metric('<span class="model-coast">등속 팽창</span>의 빛이 걸린 시간', `${emitTime(coast).toFixed(1)}억 년`)}
        ${metric('차이', `${extra.toFixed(1)}억 년 더`)}
      </dl>
      <p class="lesson-note">두 빛 모두 400 → ${nmToday} nm(우주가 ${(1 + z).toFixed(1)}배로 커짐). 등속 팽창은 늘 <strong>지금의 빠르기</strong>로 커지는 우주입니다. 우리 우주가 더 오래 걸렸다 = 과거에는 지금보다 <strong>천천히</strong> 커졌다 = 점점 빨라졌다 → <strong>가속 팽창</strong>.</p>`;
    }
    case 'distance': {
      const max = Math.max(emitDistance(ours), emitDistance(coast)) * 1.08;
      const bar = (j) => `<div class="emit-bar model-${j.key}">
          <span class="emit-name">${UNIVERSES[j.key].name}</span>
          <span class="emit-track"><i style="width:${(100 * emitDistance(j) / max).toFixed(1)}%"></i></span>
          <b>${emitDistance(j).toFixed(1)}억 광년</b>
        </div>`;
      const far = distanceRatio > 1, dimmer = fluxRatio < 1;
      return `<div class="lesson-result-pair">
        <div><p class="emit-title">빛을 낸 순간 지구까지 <small>왼쪽 끝 = 지구, 오른쪽 끝 = 초신성</small></p>${bar(ours)}${bar(coast)}</div>
        <div class="lesson-callout">
          <p>우리 우주의 초신성이 <strong>${(100 * Math.abs(distanceRatio - 1)).toFixed(1)}% ${far ? '더 멀리서' : '더 가까이서'}</strong> 빛을 냈습니다.
          멀리서 낸 빛일수록 지구에 올 때까지 넓게 퍼져 어두워지므로, 같은 초신성이라도 우리 우주 쪽이 <strong>예상보다 약 ${percent(fluxRatio)}% ${dimmer ? '어둡게' : '밝게'}</strong> 보입니다.</p>
          <p>→ 보충 자료 그래프에서 0선보다 ${deltaMag > 0 ? '위' : '아래'}(${deltaMag > 0 ? '+' : '−'}${Math.abs(deltaMag).toFixed(2)}등급) = <strong>${dimmer ? '멀게' : '가깝게'}</strong> 찍힘 → <strong>최근 가속 팽창</strong>의 증거.</p>
        </div>
      </div>`;
    }
    default:
      return '';
  }
}

const pct = (value) => `${(100 * value).toFixed(1)}%`;

// 4장면: 단계 막대 설명
export function stepInfo(index) {
  const { count } = STEP_STOPS[index];
  const last = STEPS[count - 1], before = STEPS[STEP_STOPS[Math.max(0, index - 1)].count - 1];
  const first = STEPS[0], peak = STEPS.reduce((a, b) => (b.extra > a.extra ? b : a));
  const from = index ? before.average : 0, change = last.average - from;
  const rate = change / (index ? count - STEP_STOPS[index - 1].count : count);   // 한 단계에 평균이 변한 양
  const trend = rate > 0.008 ? ['빠르게 커짐', 'up'] : rate > 0.001 ? ['천천히 커짐', 'flat'] : ['줄어듦', 'down'];
  const text = [
    `2장면의 1.5배를 4단계로 나눴습니다(한 단계에 약 11%씩 커짐). 4단계 모두 <strong>가속 팽창 시기</strong>입니다. 가속 시기에는 과거로 갈수록 더 느렸으므로 막대가 점점 길어집니다(+${(100 * first.extra).toFixed(1)} → +${(100 * last.extra).toFixed(1)}%). 평균 <strong>${pct(last.average)}</strong> = 3장면에서 본 ‘${pct(last.average)} 더 멀리서’.`,
    `가속이 시작된 때(약 ${Math.round(TRANSITION_TIME)}억 년 전)에 닿았습니다. 우리 우주가 <strong>가장 느렸던 때</strong>입니다. 여기까지는 새 막대가 늘 평균보다 길었으므로 평균이 <strong>빠르게 커졌습니다</strong>(${pct(first.average)} → ${pct(last.average)}) → 보충 자료 곡선이 <strong>올라가는</strong> 구간.`,
    `<strong>감속 팽창 시기</strong>에는 과거로 갈수록 다시 빨라져 막대가 짧아집니다(+${(100 * peak.extra).toFixed(1)} → +${(100 * last.extra).toFixed(1)}%). 여전히 등속보다는 느리지만, 새 막대가 평균과 비슷해져 평균이 <strong>조금밖에 늘지 않습니다</strong>(3단계 동안 ${pct(before.average)} → ${pct(last.average)}). 시험 점수가 떨어지기 시작하면 평균이 더 오르지 못하는 것과 같습니다 → 곡선이 <strong>꺾이는</strong> 까닭.`,
    `새 막대가 평균보다 짧아지면 평균은 오히려 <strong>줄어듭니다</strong>(${pct(before.average)} → ${pct(last.average)}). 약 104억 년 전에는 등속 팽창과 같은 빠르기가 됩니다. 정리: 가속 시기에는 ‘더 먼 정도’가 빠르게 커지고, 감속 시기에는 커지다가 멈춘 뒤 줄어듭니다.`,
  ][index];
  const metric = (title, value, cls = '') => `<div><dt>${title}</dt><dd class="${cls}">${value}</dd></div>`;
  return `<p class="handout-when">${count}단계 · 빛이 출발한 때 약 <b>${Math.round(last.time)}억 년 전</b> <span class="era era-${last.accel ? 'accel' : 'decel'}">${last.accel ? '가속 팽창 시기' : '감속 팽창 시기'}</span></p>
    <dl class="step-metrics">
      ${metric('이번 막대 (더 걸린 시간)', `+${(100 * last.extra).toFixed(1)}%`, 'model-ours')}
      ${metric('평균 = 출발한 곳이 더 먼 정도', pct(last.average), 'gold')}
      ${metric('평균의 변화', `${trend[0]} <small>${pct(from)} → ${pct(last.average)}</small>`, trend[1])}
    </dl>
    <p class="handout-text">${text}</p>`;
}

// 5장면: 보충 자료 그래프 위 한 점의 설명 (index 0은 그래프 읽는 법)
export function handoutInfo(index, comparison) {
  const stop = HANDOUT_STOPS[index];
  if (!comparison) {
    return `<p class="handout-when">${stop.mark} ${stop.label}</p>
      <p class="handout-text">가로축은 <strong>적색편이 z</strong>(클수록 먼 과거)이고, 위쪽 눈금은 그 초신성의 빛이 출발한 때입니다. 1장면처럼 파장이 1.5배로 늘어난 빛은 z = 0.5입니다.</p>
      <p class="handout-text">세로축은 <strong>등속 팽창으로 예상한 밝기와의 차이</strong>입니다. 0선보다 <strong>위</strong>면 예상보다 어둡다(= 멀게 찍힌다), <strong>아래</strong>면 예상보다 밝다(= 가깝게 찍힌다)는 뜻입니다.</p>`;
  }
  const { fluxRatio, deltaMag, distanceRatio } = comparison;
  const t = emitTime(comparison.ours);
  const accel = comparison.z < TRANSITION_Z;
  const same = Math.abs(deltaMag) < 0.005;
  const farther = pct(distanceRatio - 1);
  const verdict = same ? '예상과 같은 밝기' : deltaMag > 0 ? `예상보다 약 ${percent(fluxRatio)}% 어둡다 → 멀게` : `예상보다 약 ${percent(fluxRatio)}% 밝다 → 가깝게`;
  const text = [
    '',
    `4장면의 처음 4단계입니다. 빛이 오는 동안 줄곧 <strong>가속 팽창 시기</strong>였고, 과거로 갈수록 더 느렸으므로 빛은 등속 팽창보다 ${farther} 더 멀리서 왔습니다 → 예상보다 어둡다 → <strong>최근 가속 팽창</strong>의 증거.`,
    `빛이 <strong>감속 팽창 시기</strong>에 출발했습니다. 감속 시기에는 과거로 갈수록 다시 빨라졌으므로(그래도 등속보다는 느림) ‘더 먼 정도’가 거의 늘지 않습니다(${farther}). 그래서 곡선이 더 오르지 못하고 <strong>꺾입니다</strong> = <strong>과거 감속 팽창</strong>의 증거. 곡선이 내려간다고 초신성이 가까워진 것은 아닙니다.`,
    `출발한 곳은 여전히 <strong>${farther} 더 멉니다</strong>. 그런데도 밝기가 예상과 같습니다. 기준인 등속 팽창 우주는 물질이 없는 텅 빈 우주라 공간이 휘어 있어서, 먼 초신성의 빛을 더 넓게 퍼뜨립니다. 그래서 <strong>기준 예상 자체가 멀수록 더 어두워집니다</strong>(점선과 실선 사이). 주의: 이곳(약 ${Math.round(t)}억 년 전)은 가속이 시작된 때(약 ${Math.round(TRANSITION_TIME)}억 년 전)가 아닙니다.`,
    `‘더 먼 정도’는 더 커지지 않는데(${farther}), 기준 예상은 계속 더 어두워집니다. 그래서 등속 팽창 예상보다 오히려 <strong>밝게</strong>, 즉 <strong>가깝게</strong> 찍힙니다.`,
  ][index];
  const bar = (name, key, value) => `<div class="glow-bar model-${key}"><span>${name}</span>
      <span class="glow-track"><i style="width:${(100 * value / 1.15).toFixed(1)}%"></i></span><b>${Math.round(100 * value)}%</b></div>`;
  return `<p class="handout-when">${stop.mark} ${stop.label} · 빛이 출발한 때 약 <b>${Math.round(t)}억 년 전</b> <span class="era era-${accel ? 'accel' : 'decel'}">${accel ? '가속 팽창 시기' : '감속 팽창 시기'}</span></p>
    <div class="handout-glow" aria-label="오늘 보이는 밝기 비교">${bar('등속 팽창으로 예상한 밝기', 'coast', 1)}${bar('우리 우주에서 실제 밝기', 'ours', fluxRatio)}
      <p class="glow-note">출발한 곳: 등속 팽창보다 <b>${farther} 더 멂</b></p></div>
    <p class="handout-verdict ${same ? 'is-same' : deltaMag > 0 ? 'is-dim' : 'is-bright'}">${verdict} <small>(그래프 ${deltaMag >= 0.005 ? '+' : deltaMag <= -0.005 ? '−' : ''}${Math.abs(deltaMag).toFixed(2)}등급)</small></p>
    <p class="handout-text">${text}</p>
    ${index === HANDOUT_STOPS.length - 1 ? '<p class="handout-sum"><b>정리</b> 올라가는 구간 = 가속 시기(과거일수록 더 느림 → 더 먼 정도가 빠르게 커짐) · 꺾임 = 감속 시기(과거일수록 다시 빨라짐 → 더 먼 정도가 멈춤) · 0선 아래 = 그사이 기준 예상이 더 어두워짐</p>' : ''}`;
}
