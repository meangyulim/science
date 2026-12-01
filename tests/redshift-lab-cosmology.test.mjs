import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LIGHT_KM_S, accelerationTransition, compareBrightness, makeModels, photonAt, sampleHistory,
} from '../sims/redshift-lab/js/cosmology.js';

const h0 = 70;
const models = makeModels(0.30);
const hubbleDistance = LIGHT_KM_S / h0;
const hubbleTime = 13.9684603;
const at = (model, z, hubble = h0) => sampleHistory(model, hubble, z).at(-1);

function near(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
}

test('Milne and flat coasting share radial distance and time and have different luminosity distances', () => {
  for (const z of [0.01, 0.5, 1, 2.5]) {
    const open = at(models.milne, z);
    const flat = at(models.coasting, z);
    near(open.comovingMpc, hubbleDistance * Math.log1p(z), 1e-5);
    near(open.properMpc, open.comovingMpc / (1 + z));
    near(open.lookbackGyr, hubbleTime * z / (1 + z), 1e-6);
    near(open.lookbackGyr, flat.lookbackGyr);
    near(open.properMpc, flat.properMpc);
    near(open.luminosityMpc, hubbleDistance * z * (1 + z / 2), 1e-5);
    near(flat.luminosityMpc, hubbleDistance * (1 + z) * Math.log1p(z), 1e-5);
    assert.ok(open.luminosityMpc > flat.luminosityMpc);
  }
});

test('Einstein–de Sitter and de Sitter match analytic distances and lookback times', () => {
  for (const z of [0.01, 0.5, 2.5]) {
    const matter = at(models.matter, z);
    near(matter.comovingMpc, hubbleDistance * 2 * (1 - (1 + z) ** -0.5), 1e-5);
    near(matter.lookbackGyr, hubbleTime * (2 / 3) * (1 - (1 + z) ** -1.5), 1e-6);
    const vacuum = at(models.deSitter, z);
    near(vacuum.comovingMpc, hubbleDistance * z, 1e-5);
    near(vacuum.lookbackGyr, hubbleTime * Math.log1p(z), 1e-6);
  }
});

test('slower expansion across the path gives a longer journey and fainter supernova at fixed curvature', () => {
  for (const z of [0.01, 0.5, 2.5]) {
    const accelerating = at(models.deSitter, z);
    const coasting = at(models.coasting, z);
    const decelerating = at(models.matter, z);
    for (const key of ['lookbackGyr', 'properMpc', 'luminosityMpc', 'modulus']) {
      assert.ok(accelerating[key] > coasting[key] && coasting[key] > decelerating[key]);
    }
  }
});

test('ΛCDM acceleration changes sign at the predicted redshift', () => {
  const transition = accelerationTransition(0.30);
  near(transition, 0.67109931165);
  near(models.lcdm.q(transition), 0);
  assert.ok(models.lcdm.q(0) < 0);
  assert.ok(models.lcdm.q(2.5) > 0);
  assert.ok(accelerationTransition(0.85) < 0);
  assert.equal(accelerationTransition(1), null);
  assert.equal(at(models.lcdm, 0).modulus, null);
});

test('flux ratios and residuals obey the logarithmic magnitude identity and cancel H₀', () => {
  const compareAt = (z, hubble) => {
    const primary = at(models.lcdm, z, hubble);
    const reference = at(models.milne, z, hubble);
    const comparison = compareBrightness(primary.luminosityMpc, reference.luminosityMpc);
    near(comparison.deltaModulus, primary.modulus - reference.modulus);
    near(comparison.relativeFlux, 10 ** (-0.4 * comparison.deltaModulus));
    return comparison;
  };

  const result = compareAt(0.5, h0);
  near(result.deltaModulus, 0.123172, 1e-6);
  near(result.relativeFlux, 0.892753, 1e-6);
  near(result.deltaModulus, compareAt(0.5, 88).deltaModulus);
  assert.ok(compareAt(2.5, h0).deltaModulus < 0);
  assert.deepEqual(compareBrightness(0, 0), { deltaModulus: 0, relativeFlux: 1 });
});

test('photons emit from their inferred distances and arrive at once with the same wavelength', () => {
  for (const model of Object.values(models)) {
    const history = sampleHistory(model, h0, 0.5);
    const emission = history.at(-1);
    const before = photonAt(history, emission.lookbackGyr + 0.01, 400);
    const first = photonAt(history, emission.lookbackGyr, 400);
    const between = photonAt(history, emission.lookbackGyr / 2, 400);
    const arrived = photonAt(history, 0, 400);
    assert.equal(before.phase, 'waiting');
    assert.equal(first.phase, 'travelling');
    near(first.properMpc, emission.properMpc);
    near(first.wavelength, 400);
    assert.ok(between.wavelength > 400 && between.wavelength < 600);
    assert.deepEqual(arrived, { phase: 'arrived', properMpc: 0, wavelength: 600 });
  }
});

test('the proper-distance trajectory may initially move away from the observer', () => {
  const history = sampleHistory(models.matter, h0, 2.5);
  const emission = history.at(-1);
  const shortlyAfterEmission = photonAt(history, emission.lookbackGyr - 0.2, 400);
  assert.ok(shortlyAfterEmission.properMpc > emission.properMpc);
});
