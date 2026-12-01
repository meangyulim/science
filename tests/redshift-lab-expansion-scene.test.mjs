import assert from 'node:assert/strict';
import test from 'node:test';
import { accelerationTransition, makeModels, sampleHistory } from '../sims/redshift-lab/js/cosmology.js';
import { expansionMoment, waveGeometry } from '../sims/redshift-lab/js/expansion-scene.js';

const model = makeModels(0.30).lcdm;
const history = (z) => sampleHistory(model, 70, z);
const approximately = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);

test('grid width and wave crest spacing grow together at both viewport sizes', () => {
  for (const z of [0.5, 2]) {
    const samples = history(z);
    for (const [width, height] of [[310, 218], [1112, 300]]) {
      const emission = waveGeometry(width, height, 3, expansionMoment(samples, 0));
      approximately(emission.period, waveGeometry(width, height, 3, expansionMoment(history(0.5), 0)).period);
      let previousWavelength = 0;
      for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
        const moment = expansionMoment(samples, progress);
        const current = waveGeometry(width, height, 3, moment);
        approximately(current.period / emission.period, moment.stretch);
        approximately(current.gridStep / emission.gridStep, moment.stretch);
        approximately(current.gridRise / emission.gridRise, moment.stretch);
        approximately(current.amplitude, emission.amplitude);
        assert.ok(moment.wavelength > previousWavelength);
        previousWavelength = moment.wavelength;
      }
      approximately(previousWavelength, 400 * (1 + z));
    }
  }
});

test('only the far teaching example crosses the acceleration transition after emission', () => {
  const turn = history(accelerationTransition(0.30)).at(-1).lookbackGyr;
  const near = history(0.5);
  const far = history(2);
  assert.ok(expansionMoment(near, 0).lookback < turn);
  assert.ok(expansionMoment(far, 0).lookback > turn);
  assert.ok(expansionMoment(far, 0.3).lookback > turn);
  assert.ok(expansionMoment(far, 0.5).lookback < turn);
  for (const samples of [near, far]) {
    approximately(expansionMoment(samples, 0).flight, 0);
    assert.ok(expansionMoment(samples, 0.6).flight > expansionMoment(samples, 0.3).flight);
    approximately(expansionMoment(samples, 1).flight, 1);
    approximately(expansionMoment(samples, 1).lookback, 0);
  }
});

test('the wave front leaves the supernova, crosses expanding space, and reaches Earth', () => {
  for (const z of [0.5, 2]) {
    const samples = history(z);
    for (const width of [310, 1112]) {
      const frame = (progress) => waveGeometry(width, 240, 3, expansionMoment(samples, progress), 1 + z);
      const departure = frame(0);
      const arrival = frame(1);
      approximately(departure.front, departure.sourceX);
      approximately(departure.tail, departure.front);
      approximately(arrival.front, arrival.earthX);
      approximately((arrival.earthX - arrival.sourceX) / (departure.earthX - departure.sourceX), 1 + z);

      let previousFront = departure.front;
      for (let step = 1; step < 20; step += 1) {
        const { front, tail, sourceX, earthX } = frame(step / 20);
        assert.ok(front > previousFront);
        assert.ok(sourceX <= tail && tail < front && front < earthX);
        previousFront = front;
      }
    }
  }
});
