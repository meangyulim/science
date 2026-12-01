import { accelerationTransition, compareBrightness, makeModels, sampleHistory } from './cosmology.js';
import { Plot } from './charts.js';
import { PhotonView, wavelengthColor } from './animation.js';

const REDSHIFT = { min: 0.01, max: 2.5 };
const WAVELENGTH = 400;
const MAX_WAVELENGTH = WAVELENGTH * (1 + REDSHIFT.max);
const PLAYBACK_MS = 8600;

const DEFAULTS = Object.freeze({
  z: 0.50,
  hubble: 70,
  omegaMatter: 0.30,
  primary: 'lcdm',
  baseline: 'milne',
  expansionMode: 'expansion',
  distanceMode: 'deltaModulus',
  progress: 0.28,
});

const MODEL_STYLE = {
  lcdm: { label: 'ΛCDM', shortLabel: 'ΛCDM', role: '평탄 · 물질과 Λ', color: '#83d9ee' },
  deSitter: { label: '드 지터', shortLabel: '드 지터', role: '평탄 · 지속적 가속', color: '#83d9ee' },
  milne: { label: '열린 Milne', shortLabel: 'Milne', role: '등속 기준', color: '#f0bd7e', dashed: true },
  coasting: { label: '평탄 등속', shortLabel: '평탄 등속', role: '등속 기준', color: '#f0bd7e', dashed: true },
  matter: { label: '물질 우주', shortLabel: '물질 우주', role: '평탄 · 지속적 감속', color: '#bdaaff' },
};

const byId = (id) => document.getElementById(id);
const ui = {
  z: byId('redshift'),
  zNumber: byId('redshift-number'),
  lambda: byId('observed-wavelength'),
  spectrum: byId('spectrum-mark'),
  baseline: byId('baseline'),
  baselineDetail: byId('baseline-detail'),
  advanced: byId('advanced'),
  summary: byId('condition-summary'),
  hubble: byId('hubble'),
  omegaMatter: byId('matter-density'),
  omegaLambda: byId('lambda-density'),
  primary: byId('primary-model'),
  progress: byId('timeline'),
  remaining: byId('remaining-time'),
  play: byId('play'),
  playLabel: byId('play-label'),
  expansionMode: byId('expansion-mode'),
  expansionDescription: byId('expansion-description'),
  transition: byId('transition-info'),
  expansionLegend: byId('expansion-legend'),
  results: byId('results'),
  resultsZ: byId('results-redshift'),
  distanceMode: byId('distance-mode'),
  distanceTitle: byId('distance-chart-title'),
  distanceDescription: byId('distance-description'),
  distanceLegend: byId('distance-legend'),
  comparisonKicker: byId('comparison-kicker'),
  comparisonValue: byId('comparison-value'),
  comparisonInterpretation: byId('comparison-interpretation'),
};

const state = { ...DEFAULTS };
const expansionPlot = new Plot(byId('expansion-plot'), setRedshift);
const distancePlot = new Plot(byId('distance-plot'), setRedshift);
const photons = new PhotonView(byId('photon-axis'), byId('lanes'), byId('lane-template'), WAVELENGTH);

let chartModels = [];
let isPlaying = false;
let animationFrame = 0;
let lastFrame = null;

const resultCards = Array.from({ length: 3 }, () => byId('result-template').content.firstElementChild.cloneNode(true));
ui.results.append(...resultCards);

function signed(value, precision) {
  const rounded = Number(value.toFixed(precision));
  const prefix = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return prefix + Math.abs(rounded).toFixed(precision);
}

function setRangeFill(input, fraction) {
  input.style.setProperty('--range-fill', `${fraction * 100}%`);
}

function setPressed(group, value) {
  group.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.value === value));
  });
}

function buildChartModels() {
  const models = makeModels(state.omegaMatter);
  chartModels = [state.primary, state.baseline, 'matter'].map((key) => ({
    ...MODEL_STYLE[key],
    model: models[key],
    chart: sampleHistory(models[key], state.hubble, REDSHIFT.max, 250),
  }));
}

function renderControls() {
  const z = state.z.toFixed(2);
  const observed = WAVELENGTH * (1 + state.z);
  ui.z.value = z;
  ui.zNumber.value = z;
  setRangeFill(ui.z, (state.z - REDSHIFT.min) / (REDSHIFT.max - REDSHIFT.min));
  ui.lambda.innerHTML = `${Math.round(observed)} <small>nm</small>`;
  ui.lambda.style.color = wavelengthColor(observed);

  const visibleEdge = 750;
  const visibleWidth = 0.78;
  const position = observed <= visibleEdge
    ? visibleWidth * (observed - WAVELENGTH) / (visibleEdge - WAVELENGTH)
    : visibleWidth + (1 - visibleWidth) * (observed - visibleEdge) / (MAX_WAVELENGTH - visibleEdge);
  ui.spectrum.style.left = `${100 * position}%`;

  setPressed(ui.baseline, state.baseline);
  const space = state.baseline === 'milne' ? '열린 공간 · Ω<sub>k</sub> = 1' : '평탄 공간 · Ω<sub>k</sub> = 0';
  ui.baselineDetail.innerHTML = space;
  ui.hubble.value = state.hubble;
  ui.omegaMatter.value = state.omegaMatter.toFixed(2);
  ui.omegaMatter.disabled = state.primary === 'deSitter';
  ui.omegaLambda.hidden = state.primary === 'deSitter';
  ui.omegaLambda.textContent = `ΩΛ = ${(1 - state.omegaMatter).toFixed(2)}`;
  ui.summary.textContent = state.primary === 'lcdm'
    ? `H₀ ${state.hubble} · Ωₘ ${state.omegaMatter.toFixed(2)}`
    : `H₀ ${state.hubble} · 드 지터`;
  ui.primary.value = state.primary;
  ui.resultsZ.textContent = `z = ${z} · aₑ = ${(1 / (1 + state.z)).toFixed(3)}`;
}

function renderLegend(container) {
  const entries = chartModels.map((model) => {
    const label = document.createElement('span');
    label.className = 'legend-item';
    label.style.setProperty('--model', model.color);
    const key = document.createElement('span');
    key.className = model.dashed ? 'legend-key is-dashed' : 'legend-key';
    key.setAttribute('aria-hidden', 'true');
    label.append(key, model.shortLabel);
    return label;
  });
  container.replaceChildren(...entries);
}

function plotSeries(getY) {
  return chartModels.map((model) => ({
    label: model.shortLabel,
    color: model.color,
    dashed: model.dashed,
    points: model.chart.map((point, index) => ({ z: point.z, y: getY(point, index) })),
  }));
}

function renderPlots() {
  const transition = state.primary === 'lcdm' ? accelerationTransition(state.omegaMatter) : null;
  const expansionIsQ = state.expansionMode === 'deceleration';
  if (state.primary === 'deSitter') ui.transition.textContent = '전 구간 가속 · q = −1';
  else if (transition > 0 && transition <= REDSHIFT.max) {
    ui.transition.textContent = `감속에서 가속으로 전환 · z ≈ ${transition.toFixed(2)}`;
  } else {
    ui.transition.textContent = chartModels[0].model.q(0) < 0 ? '현재 가속 팽창' : '현재 감속 팽창';
  }

  ui.expansionDescription.textContent = expansionIsQ
    ? '감속 변수 q · 음수이면 가속 팽창'
    : '팽창 속도 ȧ · 현재 값을 1로 정규화';
  setPressed(ui.expansionMode, state.expansionMode);
  const plotBounds = { startZ: REDSHIFT.min, endZ: REDSHIFT.max, selectedZ: state.z };
  expansionPlot.update({
    ...plotBounds,
    series: plotSeries((point) => point[state.expansionMode]),
    transition,
    showZero: expansionIsQ,
    format: (value) => value.toFixed(2),
  });

  const isResidual = state.distanceMode === 'deltaModulus';
  const reference = chartModels[1].chart;
  ui.distanceTitle.textContent = isResidual ? '기준 모형과의 차이' : '모형별 거리 지수';
  ui.distanceDescription.textContent = isResidual
    ? `Δμ (mag) · ${MODEL_STYLE[state.baseline].label} 기준`
    : '거리 지수 μ (mag)';
  setPressed(ui.distanceMode, state.distanceMode);
  distancePlot.update({
    ...plotBounds,
    series: plotSeries((point, i) => isResidual
      ? compareBrightness(point.luminosityMpc, reference[i].luminosityMpc).deltaModulus
      : point.modulus),
    showZero: isResidual,
    format: (value) => isResidual ? signed(value, 3) : value.toFixed(2),
  });

  renderLegend(ui.expansionLegend);
  renderLegend(ui.distanceLegend);
}

function renderResults(tracks) {
  const observations = tracks.map((track) => track.samples.at(-1));
  const reference = observations[1];
  const comparisons = observations.map((point) => compareBrightness(point.luminosityMpc, reference.luminosityMpc));
  const fullFlux = Math.max(1.25, ...comparisons.map(({ relativeFlux }) => relativeFlux)) * 1.08;

  resultCards.forEach((card, i) => {
    const model = tracks[i];
    const observation = observations[i];
    const brightness = comparisons[i].relativeFlux;
    card.style.setProperty('--model', model.color);
    card.style.setProperty('--model-tint', `${model.color}15`);
    card.querySelector('h3').textContent = model.label;
    card.querySelector('.model-role').textContent = model.role;
    card.querySelector('.result-distance').innerHTML = `${(observation.properMpc / 1000).toFixed(3)} <small>Gpc</small>`;
    card.querySelector('[data-metric="luminosity"]').textContent = `${(observation.luminosityMpc / 1000).toFixed(3)} Gpc`;
    card.querySelector('[data-metric="time"]').textContent = `${observation.lookbackGyr.toFixed(2)} Gyr`;
    card.querySelector('[data-metric="modulus"]').textContent = `${observation.modulus.toFixed(2)} mag`;
    card.querySelector('[data-metric="flux"]').textContent = `${(brightness * 100).toFixed(1)}%`;
    card.querySelector('.flux-fill').style.width = `${brightness * 100 / fullFlux}%`;
    card.querySelector('.flux-reference').style.left = `${100 / fullFlux}%`;
  });

  const { deltaModulus, relativeFlux } = comparisons[0];
  const difference = 100 * (relativeFlux - 1);
  ui.comparisonKicker.textContent = `${tracks[0].label} · ${tracks[1].label} 대비`;
  ui.comparisonValue.innerHTML = `${signed(deltaModulus, 3)} <small>mag</small>`;
  ui.comparisonInterpretation.textContent = Math.abs(difference) < 0.05
    ? '이 적색편이에서 두 모형의 밝기는 표시 정밀도에서 같습니다.'
    : `이 적색편이에서 초신성이 기준보다 ${Math.abs(difference).toFixed(1)}% ${difference > 0 ? '밝게' : '어둡게'} 보입니다.`;
}

function renderSelection() {
  renderControls();
  renderPlots();
  const tracks = chartModels.map((entry) => ({
    ...entry,
    samples: sampleHistory(entry.model, state.hubble, state.z),
  }));
  photons.update(tracks);
  renderResults(tracks);
  renderPlayback();
}

function renderPlayback() {
  const remaining = photons.setProgress(state.progress);
  ui.progress.value = Math.round(state.progress * 1000);
  setRangeFill(ui.progress, state.progress);
  const time = remaining.toFixed(2);
  if (remaining <= 0) {
    ui.remaining.textContent = '오늘 도착';
    ui.progress.setAttribute('aria-valuetext', '오늘 도착');
  } else {
    ui.remaining.innerHTML = `<strong>${time}</strong> Gyr 전`;
    ui.progress.setAttribute('aria-valuetext', `오늘로부터 ${time}십억 년 전`);
  }
}

function stopPlayback() {
  isPlaying = false;
  lastFrame = null;
  cancelAnimationFrame(animationFrame);
  ui.play.classList.remove('is-playing');
  ui.playLabel.textContent = state.progress >= 1 ? '다시 재생' : '재생';
}

function animate(timestamp) {
  if (!isPlaying) return;
  if (lastFrame !== null) state.progress = Math.min(1, state.progress + Math.min(100, timestamp - lastFrame) / PLAYBACK_MS);
  lastFrame = timestamp;
  renderPlayback();
  if (state.progress >= 1) stopPlayback();
  else animationFrame = requestAnimationFrame(animate);
}

function setRedshift(value) {
  if (!Number.isFinite(value)) return;
  state.z = Math.round(Math.min(REDSHIFT.max, Math.max(REDSHIFT.min, value)) * 100) / 100;
  renderSelection();
}

function onNumericChange(input, key, decimals) {
  input.addEventListener('change', () => {
    const next = input.valueAsNumber;
    if (Number.isFinite(next)) {
      const bounded = Math.max(Number(input.min), Math.min(Number(input.max), next));
      state[key] = Number(bounded.toFixed(decimals));
    }
    buildChartModels();
    renderSelection();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') input.blur();
  });
}

function onSwitch(group, callback) {
  group.addEventListener('click', (event) => {
    const value = event.target.closest('button[data-value]')?.dataset.value;
    if (value) callback(value);
  });
}

ui.z.addEventListener('input', () => setRedshift(ui.z.valueAsNumber));
ui.zNumber.addEventListener('change', () => {
  if (Number.isFinite(ui.zNumber.valueAsNumber)) setRedshift(ui.zNumber.valueAsNumber);
  else ui.zNumber.value = state.z.toFixed(2);
});
ui.zNumber.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') setRedshift(ui.zNumber.valueAsNumber);
});

onNumericChange(ui.hubble, 'hubble', 0);
onNumericChange(ui.omegaMatter, 'omegaMatter', 2);
ui.primary.addEventListener('change', () => {
  state.primary = ui.primary.value;
  buildChartModels();
  renderSelection();
});
onSwitch(ui.baseline, (value) => {
  state.baseline = value;
  buildChartModels();
  renderSelection();
});
onSwitch(ui.expansionMode, (value) => {
  state.expansionMode = value;
  renderPlots();
});
onSwitch(ui.distanceMode, (value) => {
  state.distanceMode = value;
  renderPlots();
});

ui.progress.addEventListener('input', () => {
  state.progress = ui.progress.valueAsNumber / 1000;
  stopPlayback();
  renderPlayback();
});
byId('rewind').addEventListener('click', () => {
  state.progress = 0;
  stopPlayback();
  renderPlayback();
});
ui.play.addEventListener('click', () => {
  if (isPlaying) {
    stopPlayback();
    return;
  }
  if (state.progress >= 1) state.progress = 0;
  isPlaying = true;
  ui.play.classList.add('is-playing');
  ui.playLabel.textContent = '일시정지';
  animationFrame = requestAnimationFrame(animate);
});
byId('reset-all').addEventListener('click', () => {
  Object.assign(state, DEFAULTS);
  stopPlayback();
  ui.advanced.open = false;
  buildChartModels();
  renderSelection();
});

function updateNavigation() {
  const section = location.hash || '#light';
  const insideAnalysis = ['#analysis-panel', '#distance', '#experiment'].includes(section);
  if (insideAnalysis) byId('analysis-panel').open = true;
  const activeLink = insideAnalysis ? '#analysis-panel' : section;
  document.querySelectorAll('.site-nav a').forEach((link) => {
    if (link.hash === activeLink) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

window.addEventListener('hashchange', updateNavigation);
document.querySelector('.site-nav a[href="#analysis-panel"]').addEventListener('click', () => {
  byId('analysis-panel').open = true;
});
buildChartModels();
renderSelection();
updateNavigation();
