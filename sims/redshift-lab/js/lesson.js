import { MPC_TO_100MLY, UNIVERSES } from './journey.js?v=20261203';

export const EMITTED_NM = 400;
export const REDSHIFT_EXAMPLE = 1.5;

export const SCENES = [
  {
    id: 'spring', label: '용수철',
    title: '공간이 늘어나면 빛의 파장은 어떻게 될까?',
    description: '용수철을 늘리면 오른쪽 눈금과 빛의 파장도 달라집니다. 세 그림에서 금색 표시 사이를 비교해 보세요.',
  },
  {
    id: 'common-time', label: '그래프 넓이', view: 'speed', z: REDSHIFT_EXAMPLE,
    title: '같은 시간 동안 얼마나 커질까?',
    description: '두 그래프에서 같은 시간만큼 칠해 보세요. 색칠한 넓이가 클수록 그동안 공간의 눈금 한 칸이 더 많이 늘었습니다.',
  },
  {
    id: 'redshift', label: '같은 적색편이', view: 'size', z: REDSHIFT_EXAMPLE,
    title: '오늘 같은 파장으로 도착하려면?',
    description: '두 빛은 같은 파장으로 출발해 오늘 같은 파장으로 도착합니다. 금색 선을 따라가 보세요. 눈금 한 칸이 오늘의 0.4배였던 때는 두 우주에서 같을까요?',
  },
  {
    id: 'duration', label: '걸린 시간', view: 'speed', z: REDSHIFT_EXAMPLE,
    title: '같은 넓이를 채우는 데 얼마나 걸릴까?',
    description: '이번에는 눈금이 0.4에서 1까지 늘어난 구간만 칠합니다. 넓이는 같습니다. 어느 쪽 색칠이 가로로 더 길까요? 가로 길이가 빛이 오는 데 걸린 시간입니다.',
  },
  {
    id: 'distance', label: '출발 거리', view: 'speed', z: 7,
    title: '더 오래 걸린 빛은 어디서 출발했을까?',
    description: '먼저 어느 쪽 별이 먼저 빛나는지 보세요. 두 번째 별도 빛나면, 확대된 자에서 어느 별이 지구에 더 가까웠는지 짚어 보세요.',
  },
  {
    id: 'brightness', label: '거리와 밝기', view: 'speed', z: 0.5,
    title: '빛을 낸 때가 다르면 밝기 비교는 어떻게 달라질까?',
    description: '두 별이 똑같은 밝기로 빛을 냈다고 가정합니다. 먼저 최근에 빛을 낸 별을 보고, 다음에는 아주 오래전에 빛을 낸 별을 보세요. 우리 우주 쪽이 두 번 다 어둡게 보일까요?',
  },
  {
    id: 'boundary', label: '거리 뒤집힘',
    title: '언제부터 우리 우주 쪽의 출발 거리가 더 짧아질까?',
    description: '두 별이 각각 빛을 낸 순간을 사진으로 찍었다고 생각해 보세요. 두 사진에 같은 자를 대고, 지구에서 별까지의 거리를 비교합니다.',
  },
];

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

function comparisonTable(comparison, includeBrightness) {
  const { ours, coast, fluxRatio } = comparison;
  const row = (j, flux) => `<tr>
      <th scope="row" class="model-${j.key}">${UNIVERSES[j.key].name}</th>
      <td>${emitTime(j).toFixed(1)}억 년</td>
      <td>${emitDistance(j).toFixed(1)}억 광년</td>
      ${includeBrightness ? `<td><div class="brightness-value"><span>${Math.round(100 * flux)}%</span>
        <span class="brightness-track model-${j.key}" aria-hidden="true" style="--brightness-width: ${(100 * Math.min(1, flux / 1.2)).toFixed(2)}%"></span>
      </div></td>` : ''}
    </tr>`;
  return `<div class="lesson-data">
    <table class="tbl">
      <thead><tr><th scope="col">우주 모형</th><th scope="col">빛이 오는 데 걸린 시간</th>
      <th scope="col">빛을 낸 순간 지구까지</th>${includeBrightness ? '<th scope="col">오늘의 밝기<small>등속을 100%로 비교</small></th>' : ''}</tr></thead>
      <tbody>${row(ours, fluxRatio)}${row(coast, 1)}</tbody>
    </table>
  </div>`;
}

const gridExample = `<svg class="grid-example" viewBox="0 0 320 99" role="img"
    aria-label="같은 이동 거리에서 좁은 눈금은 여섯 칸, 넓은 눈금은 세 칸입니다.">
  <path d="M 144 13 H 306 M 144 18 V 8 M 306 18 V 8" class="grid-span"/>
  <text x="225" y="34" text-anchor="middle">빛이 이동한 같은 거리</text>
  <text x="0" y="58">촘촘한 눈금</text>
  <text x="0" y="89">벌어진 눈금</text>
  <path d="M144 54H306 M144 46V62 M171 46V62 M198 46V62 M225 46V62 M252 46V62 M279 46V62 M306 46V62
           M144 85H306 M144 77V93 M198 77V93 M252 77V93 M306 77V93" class="grid-ticks"/>
</svg>`;

export function lessonResult(scene, comparison) {
  const { z, ours, coast, distanceRatio, fluxRatio } = comparison;
  const stretch = 1 + z;
  const a = ours.emit.scale;
  switch (scene) {
    case 'redshift':
      return `<dl class="lesson-metrics">
        ${metric('출발할 때 → 오늘의 거리 눈금', `${a.toFixed(2)} → 1.00`)}
        ${metric('팽창 배율', `1 ÷ ${a.toFixed(2)} = ${stretch.toFixed(1)}배`)}
        ${metric('두 빛의 파장', `${EMITTED_NM} → ${nm(EMITTED_NM * stretch)} nm`)}
      </dl>
      <p class="lesson-note">이 사례의 적색편이는 두 빛 모두 <strong>z = ${z}</strong>입니다. 중간의 같은 시각에는 두 파장이 다를 수 있습니다. 1,000 nm는 적외선입니다.</p>`;
    case 'duration':
      return `<dl class="lesson-metrics">
        ${metric('두 모형의 거리 눈금 증가량', `1.00 − ${a.toFixed(2)} = ${(1 - a).toFixed(2)}`)}
        ${metric('우리 우주의 빛이 걸린 시간', `${emitTime(ours).toFixed(1)}억 년`)}
        ${metric('평탄한 등속의 빛이 걸린 시간', `${emitTime(coast).toFixed(1)}억 년`)}
      </dl>`;
    case 'distance':
      return `<div class="lesson-result-pair">${comparisonTable(comparison, false)}
        <div class="lesson-callout lesson-distance-context">
          <p><strong>우리 우주의 빛은 더 오래 걸렸지만 더 가까운 곳에서 출발했습니다.</strong> 공간이 작아 눈금이 촘촘한 때에는 빛이 같은 시간 동안 더 많은 칸을 지납니다. 출발 거리는 지나온 칸 수를 방출 순간의 눈금 간격으로 재어 구합니다.</p>
          ${gridExample}
        </div>
      </div>`;
    case 'brightness': {
      const recent = z < 1;
      const distance = (100 * Math.abs(distanceRatio - 1)).toFixed(1);
      const brightness = Math.round(100 * Math.abs(fluxRatio - 1));
      return `<div class="lesson-result-pair">${comparisonTable(comparison, true)}
        <div class="lesson-callout">
          <p>평탄한 등속 모형과 비교하면 우리 우주의 초신성은 약 <strong>${distance}% ${recent ? '더 멀리서' : '더 가까이서'}</strong> 빛을 냈고 오늘 약 <strong>${brightness}% ${recent ? '더 어둡게' : '더 밝게'}</strong> 보입니다.</p>
          <p>${recent
            ? '이 사례에서는 빛이 오는 동안 우리 우주의 팽창 속도가 등속보다 낮았습니다. 같은 배율이 되기까지 더 오래 걸리며, 빛이 공간 눈금을 더 많이 지납니다.'
            : '눈금이 촘촘했던 초기 구간에서는 우리 우주가 같은 크기 범위를 더 빨리 지났습니다. 그때 빛이 지난 눈금이 줄어드는 효과가 이후 구간의 증가보다 커, 이 사례에서는 출발 거리가 더 짧습니다.'}</p>
        </div>
      </div>`;
    }
    default:
      return '';
  }
}
