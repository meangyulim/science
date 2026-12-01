import { accelerationTransition, compareBrightness, makeModels, photonAt, sampleHistory } from './cosmology.js';
import { canvasSurface } from './charts.js';
import { wavelengthColor } from './animation.js';
import { drawEmissionReference, drawExpandingSpace, EMITTED_NM, expansionMoment } from './expansion-scene.js';

const HUBBLE = 70;
const MATTER_DENSITY = 0.30;
const MS_PER_GYR = 1240;
const models = makeModels(MATTER_DENSITY);

const referenceNames = { milne: '열린 Milne', coasting: '평탄 등속' };

function makeScene(z) {
  const samples = sampleHistory(models.lcdm, HUBBLE, z);
  const emission = samples.at(-1);
  const flux = Object.fromEntries(Object.keys(referenceNames).map((key) => {
    const reference = sampleHistory(models[key], HUBBLE, z).at(-1);
    return [key, compareBrightness(emission.luminosityMpc, reference.luminosityMpc).relativeFlux];
  }));
  return { samples, emission, flux, endStretch: 1 + z };
}

const scenes = { near: makeScene(0.50), far: makeScene(2.00) };
const maxSceneStretch = Math.max(...Object.values(scenes).map(({ endStretch }) => endStretch));
const transitionEvent = sampleHistory(models.lcdm, HUBBLE, accelerationTransition(MATTER_DENSITY)).at(-1);
const transition = transitionEvent.lookbackGyr;
const historyEnd = Math.ceil(scenes.far.emission.lookbackGyr);
const barScale = 1.08 * Math.max(1.25, ...Object.values(scenes).flatMap((scene) => Object.values(scene.flux)));
const fullHistory = sampleHistory(models.lcdm, HUBBLE, 3);

function speedSeries(start, end) {
  return Array.from({ length: 41 }, (_, index) => {
    const lookback = start + ((end - start) * index) / 40;
    const { wavelength } = photonAt(fullHistory, lookback, EMITTED_NM);
    const scale = wavelength / (EMITTED_NM * (1 + fullHistory.at(-1).z));
    return { lookback, speed: models.lcdm.e(1 / scale - 1) * scale };
  });
}

const earlySpeed = speedSeries(historyEnd, transition);
const recentSpeed = speedSeries(transition, 0);
const maxSpeed = Math.max(...[...earlySpeed, ...recentSpeed].map(({ speed }) => speed));

const byId = (id) => document.getElementById(id);
const ui = {
  stage: byId('stretch-stage'),
  canvas: byId('space-canvas'),
  referenceCanvas: byId('emission-canvas'),
  phase: byId('scene-phase'),
  epoch: byId('scene-epoch'),
  wavelength: byId('scene-wavelength'),
  select: byId('scene-select'),
  play: byId('scene-play'),
  playLabel: byId('scene-play-label'),
  time: byId('scene-time'),
  turnTick: byId('scene-turn-tick'),
  note: byId('scene-footnote'),
  history: byId('history-panel'),
  turn: byId('history-turn'),
  rate: byId('history-rate'),
  reference: byId('lesson-baseline'),
  curvature: byId('lesson-curvature'),
};

const sceneElements = Object.fromEntries(Object.keys(scenes).map((key) => {
  const row = ui.history.querySelector(`[data-history="${key}"]`);
  const card = document.querySelector(`[data-brightness="${key}"]`);
  return [key, { row, photon: row.querySelector('.history-photon'), card }];
}));
const sceneImages = {};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentScene = 'near';
let currentReference = 'milne';
let progress = 0;
let playing = false;
let request = 0;
let lastFrame = null;
let initialPlayback = 0;

const timeX = (lookback) => 100 * (1 - lookback / historyEnd);
const approxEpoch = (lookback) => `약 ${Math.max(1, Math.round(10 * lookback))}억 년 전`;

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function drawReference() {
  const surface = canvasSurface(ui.referenceCanvas);
  if (!surface) return;
  const { ctx, width, height } = surface;
  drawEmissionReference(ctx, width, height, maxSceneStretch);
}

function renderMoment() {
  const scene = scenes[currentScene];
  const moment = expansionMoment(scene.samples, progress);
  const column = sceneElements[currentScene];
  const color = wavelengthColor(moment.wavelength);
  const era = moment.lookback > transition ? 'decelerating' : 'accelerating';
  const phase = era === 'decelerating' ? '감속 팽창' : '가속 팽창';
  const epoch = progress >= 1 ? '오늘 · 지구 도착' : approxEpoch(moment.lookback);
  const wavelength = `${Math.round(moment.wavelength)} nm`;
  const flightStatus = progress === 0 ? '초신성에서 방출' : progress < 1 ? '지구로 이동 중' : '지구 도착';

  if (ui.phase.dataset.era !== era) ui.phase.dataset.era = era;
  setText(ui.phase, phase);
  setText(ui.epoch, epoch);
  setText(ui.wavelength, wavelength);
  ui.stage.style.setProperty('--wave-color', color);
  ui.time.value = Math.round(progress * 1000);
  ui.time.style.setProperty('--range-fill', `${100 * progress}%`);
  const timeLabel = progress < 1 ? `${flightStatus}, ${epoch}` : epoch;
  ui.time.setAttribute('aria-valuetext', `${timeLabel}, ${phase}, ${wavelength}`);
  column.row.style.setProperty('--cursor', `${timeX(moment.lookback)}%`);
  column.row.style.setProperty('--wave-color', color);

  const surface = canvasSurface(ui.canvas);
  if (!surface) return;
  const { ctx, width, height } = surface;
  drawExpandingSpace(ctx, width, height, moment, maxSceneStretch, scene.endStretch, sceneImages);
}

function renderHistory() {
  ui.history.style.setProperty('--turn', `${timeX(transition)}%`);
  ui.turn.textContent = `약 ${Math.round(transition) * 10}억 년 전`;
  for (const [key, { row, photon }] of Object.entries(sceneElements)) {
    const { emission } = scenes[key];
    row.style.setProperty('--departure', `${timeX(emission.lookbackGyr)}%`);
    row.classList.toggle('is-current', key === currentScene);
    photon.hidden = key !== currentScene;
    byId(`${key}-emission`).textContent = `${approxEpoch(emission.lookbackGyr)} 방출`;
  }
}

function drawHistorySpeed() {
  const surface = canvasSurface(ui.rate);
  if (!surface) return;
  const { ctx, width, height } = surface;
  const x = (lookback) => timeX(lookback) * width / 100;
  const y = (speed) => height - 10
    - (speed - transitionEvent.expansion) / (maxSpeed - transitionEvent.expansion) * (height - 20);

  for (const [series, color] of [[earlySpeed, '#baa5eb'], [recentSpeed, '#90dce9']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    series.forEach(({ lookback, speed }, i) => {
      if (i === 0) ctx.moveTo(x(lookback), y(speed));
      else ctx.lineTo(x(lookback), y(speed));
    });
    ctx.stroke();
  }

  ctx.fillStyle = '#f1eaff';
  ctx.beginPath();
  ctx.arc(x(transition), y(transitionEvent.expansion), 3.5, 0, 2 * Math.PI);
  ctx.fill();
}

function renderBrightness() {
  ui.reference.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.reference === currentReference));
  });

  for (const [key, { card }] of Object.entries(sceneElements)) {
    const relative = scenes[key].flux[currentReference];
    card.querySelector('.brightness-reference-name').textContent = referenceNames[currentReference];
    card.querySelector('.brightness-reading').textContent = relative > 1
      ? '밝아서 더 가깝게 보임'
      : '어두워서 더 멀게 보임';
    card.querySelector('.relative-brightness').textContent = `${Math.round(100 * relative)}%`;
    card.querySelector('.bar-reference').style.setProperty('--bar-length', `${100 / barScale}%`);
    card.querySelector('.bar-observed').style.setProperty('--bar-length', `${100 * relative / barScale}%`);
  }

  ui.curvature.textContent = currentReference === 'milne'
    ? '먼 빛은 두 구간을 모두 지납니다. 이 예시에서는 열린 Milne의 곡률 때문에 같은 적색편이의 빛이 더 넓게 퍼집니다. 그래서 ΛCDM의 먼 초신성이 Milne 기준보다 밝게 보입니다.'
    : '먼 빛은 두 구간을 모두 지납니다. 이 예시에서는 평탄 등속 기준에서 빛이 퍼지는 면적이 열린 Milne 기준보다 작아집니다. 기준이 밝아지면서 ΛCDM의 먼 초신성도 상대적으로 어둡게 보입니다.';
}

function clearInitialPlayback() {
  window.clearTimeout(initialPlayback);
}

function stopPlayback() {
  clearInitialPlayback();
  cancelAnimationFrame(request);
  lastFrame = null;
  playing = false;
  ui.play.classList.remove('is-playing');
  setText(ui.playLabel, progress >= 1 ? '다시 재생' : '재생');
}

function advance(timestamp) {
  if (!playing) return;
  if (lastFrame !== null) {
    const duration = scenes[currentScene].emission.lookbackGyr * MS_PER_GYR;
    progress = Math.min(1, progress + Math.min(90, timestamp - lastFrame) / duration);
  }

  lastFrame = timestamp;
  renderMoment();
  if (progress >= 1) stopPlayback();
  else request = requestAnimationFrame(advance);
}

function startPlayback() {
  clearInitialPlayback();
  if (playing) return;
  if (progress >= 1) {
    progress = 0;
    renderMoment();
  }
  playing = true;
  ui.play.classList.add('is-playing');
  setText(ui.playLabel, '일시정지');
  request = requestAnimationFrame(advance);
}

function selectScene(key, autoplay) {
  currentScene = key;
  progress = 0;
  stopPlayback();
  ui.select.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.scene === currentScene));
  });
  const lookback = scenes[key].emission.lookbackGyr;
  ui.turnTick.hidden = lookback <= transition;
  ui.turnTick.style.setProperty('--turn-progress', `${100 * (1 - transition / lookback)}%`);
  ui.note.textContent = key === 'far'
    ? '시간축의 보라색 눈금에서 가속 팽창이 시작됩니다. 적외선 파형에는 표시색을 썼습니다.'
    : '위아래 파형을 같은 배율로 그렸습니다.';
  renderHistory();
  drawReference();
  renderMoment();
  if (autoplay && !reduceMotion.matches) startPlayback();
}

ui.select.addEventListener('click', (event) => {
  const key = event.target.closest('button[data-scene]')?.dataset.scene;
  if (key && key !== currentScene) selectScene(key, true);
});

ui.play.addEventListener('click', () => {
  if (playing) stopPlayback();
  else startPlayback();
});

byId('scene-rewind').addEventListener('click', () => {
  progress = 0;
  stopPlayback();
  renderMoment();
});

ui.time.addEventListener('input', () => {
  progress = ui.time.valueAsNumber / 1000;
  stopPlayback();
  renderMoment();
});

ui.reference.addEventListener('click', (event) => {
  const key = event.target.closest('button[data-reference]')?.dataset.reference;
  if (!key || key === currentReference) return;
  currentReference = key;
  renderBrightness();
});

byId('reset-all').addEventListener('click', () => {
  currentReference = 'milne';
  selectScene('near', false);
  renderBrightness();
});

new ResizeObserver(() => {
  drawReference();
  renderMoment();
}).observe(ui.stage);
new ResizeObserver(drawHistorySpeed).observe(ui.rate);

selectScene('near', false);
renderBrightness();
drawHistorySpeed();
for (const [kind, filename] of [['source', 'tycho.webp'], ['earth', 'earth.webp']]) {
  const image = document.createElement('img');
  image.addEventListener('load', () => {
    sceneImages[kind] = image;
    renderMoment();
  }, { once: true });
  image.src = new URL(`../assets/${filename}`, import.meta.url).href;
}
if (!reduceMotion.matches) initialPlayback = window.setTimeout(startPlayback, 400);
