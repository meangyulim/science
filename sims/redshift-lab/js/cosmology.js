export const LIGHT_KM_S = 299_792.458;
const KILOMETRES_PER_MPC = 3.0856775814913673e19;
const SECONDS_PER_GYR = 1e9 * 365.25 * 86400;

export function makeModels(omegaMatter) {
  const omegaLambda = 1 - omegaMatter;
  const matterTerm = (z) => omegaMatter * (1 + z) ** 3;

  return {
    lcdm: {
      curvature: 0,
      e: (z) => Math.sqrt(matterTerm(z) + omegaLambda),
      q: (z) => (0.5 * matterTerm(z) - omegaLambda) / (matterTerm(z) + omegaLambda),
    },
    deSitter: { curvature: 0, e: () => 1, q: () => -1 },
    milne: { curvature: 1, e: (z) => 1 + z, q: () => 0 },
    coasting: { curvature: 0, e: (z) => 1 + z, q: () => 0 },
    matter: { curvature: 0, e: (z) => (1 + z) ** 1.5, q: () => 0.5 },
  };
}

export function accelerationTransition(omegaMatter) {
  if (omegaMatter <= 0 || omegaMatter >= 1) return null;
  return Math.cbrt((2 * (1 - omegaMatter)) / omegaMatter) - 1;
}

function transverseDistance(lineOfSight, hubbleDistance, curvature) {
  if (Math.abs(curvature) < 1e-12) return lineOfSight;
  const root = Math.sqrt(Math.abs(curvature));
  const coordinate = root * lineOfSight / hubbleDistance;
  const curvedCoordinate = curvature > 0 ? Math.sinh(coordinate) : Math.sin(coordinate);
  return hubbleDistance * curvedCoordinate / root;
}

// Integrate each interval with Simpson's rule so every sample includes its
// light-travel time and line-of-sight comoving distance from the observer.
export function sampleHistory(model, hubble, endZ, intervals = 240) {
  const hubbleDistance = LIGHT_KM_S / hubble;
  const hubbleTime = KILOMETRES_PER_MPC / (hubble * SECONDS_PER_GYR);
  const step = endZ / intervals;
  const samples = [];
  let chi = 0;
  let timeIntegral = 0;
  let lastZ = 0;
  let lastInverseE = 1 / model.e(0);

  for (let i = 0; i <= intervals; i += 1) {
    const z = i === intervals ? endZ : i * step;
    const scale = 1 / (1 + z);
    const inverseE = 1 / model.e(z);

    if (i > 0) {
      const midZ = (lastZ + z) / 2;
      const midInverseE = 1 / model.e(midZ);
      const weight = (z - lastZ) / 6;
      chi += weight * (lastInverseE + 4 * midInverseE + inverseE);
      timeIntegral += weight * (lastInverseE / (1 + lastZ)
        + 4 * midInverseE / (1 + midZ) + inverseE * scale);
    }

    const comovingMpc = hubbleDistance * chi;
    const transverseMpc = transverseDistance(comovingMpc, hubbleDistance, model.curvature);
    const luminosityMpc = transverseMpc / scale;

    samples.push({
      z,
      scale,
      lookbackGyr: hubbleTime * timeIntegral,
      comovingMpc,
      properMpc: scale * comovingMpc,
      luminosityMpc,
      modulus: z > 0 ? 25 + 5 * Math.log10(luminosityMpc) : null,
      expansion: model.e(z) * scale,
      deceleration: model.q(z),
    });
    lastZ = z;
    lastInverseE = inverseE;
  }

  return samples;
}

export function compareBrightness(luminosityDistance, referenceDistance) {
  if (luminosityDistance === 0 && referenceDistance === 0) {
    return { deltaModulus: 0, relativeFlux: 1 };
  }

  const ratio = luminosityDistance / referenceDistance;
  return { deltaModulus: 5 * Math.log10(ratio), relativeFlux: ratio ** -2 };
}

export function photonAt(samples, lookbackGyr, emittedWavelength) {
  const emission = samples.at(-1);
  const stretch = 1 + emission.z;
  if (lookbackGyr > emission.lookbackGyr + 1e-9) {
    return { phase: 'waiting', properMpc: emission.properMpc, wavelength: emittedWavelength };
  }
  if (lookbackGyr <= 0) {
    return { phase: 'arrived', properMpc: 0, wavelength: emittedWavelength * stretch };
  }

  let lower = 0;
  let upper = samples.length - 1;
  while (upper - lower > 1) {
    const mid = Math.floor((upper + lower) / 2);
    if (samples[mid].lookbackGyr < lookbackGyr) lower = mid;
    else upper = mid;
  }

  const a = samples[lower];
  const b = samples[upper];
  const fraction = Math.min(1, (lookbackGyr - a.lookbackGyr) / (b.lookbackGyr - a.lookbackGyr));
  const z = a.z + (b.z - a.z) * fraction;
  const comoving = a.comovingMpc + (b.comovingMpc - a.comovingMpc) * fraction;

  return {
    phase: 'travelling',
    properMpc: comoving / (1 + z),
    wavelength: emittedWavelength * stretch / (1 + z),
  };
}
