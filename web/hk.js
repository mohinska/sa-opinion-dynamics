// Hegselmann–Krause bounded confidence model, same rules as opinion_dynamics.ipynb.
// Pure functions, no DOM: the page and the test both import this file.

export const STABLE_TOLERANCE = 1e-9; // largest change that still counts as "nobody moved"
export const GROUP_GAP = 1e-3; // opinions closer than this belong to one group

/** Small seeded random generator, so a seed always gives the same start. */
export function mulberry32(seed) {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Starting opinions: "random" is uniform on [0, 1], "regular" is evenly spaced. */
export function startOpinions(nAgents, profile, rng) {
  if (profile === "regular") {
    return Float64Array.from({ length: nAgents }, (_, i) => (i + 0.5) / nAgents);
  }

  return Float64Array.from({ length: nAgents }, () => rng());
}

/** Mean opinion of everyone agent i listens to: from x_i - epsLeft to x_i + epsRight. */
function trustedMean(opinions, i, epsLeft, epsRight) {
  const own = opinions[i];
  let sum = 0;
  let count = 0;

  for (const other of opinions) {
    const gap = other - own;

    if (gap >= -epsLeft && gap <= epsRight) {
      sum += other;
      count += 1;
    }
  }

  return sum / count;
}

/** Paper's rule: every agent updates at once from the old opinions. */
export function stepTogether(opinions, epsLeft, epsRight) {
  return opinions.map((_, i) => trustedMean(opinions, i, epsLeft, epsRight));
}

/** Variant from the paper's Section 4.3: agents update one by one in random order. */
export function stepOneByOne(opinions, epsLeft, epsRight, rng) {
  const next = Float64Array.from(opinions);
  const order = Array.from(next.keys());

  for (let k = order.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [order[k], order[j]] = [order[j], order[k]];
  }

  for (const i of order) {
    next[i] = trustedMean(next, i, epsLeft, epsRight);
  }

  return next;
}

/**
 * All opinions over time until nobody moves, or maxSteps.
 * Returns { trajectory: Float64Array[], isStable }.
 */
export function runUntilStable(start, { epsLeft, epsRight, strategy, rng, maxSteps }) {
  const trajectory = [start];

  for (let step = 0; step < maxSteps; step++) {
    const current = trajectory.at(-1);
    const next =
      strategy === "one-by-one"
        ? stepOneByOne(current, epsLeft, epsRight, rng)
        : stepTogether(current, epsLeft, epsRight);
    trajectory.push(next);

    if (largestChange(current, next) <= STABLE_TOLERANCE) {
      return { trajectory, isStable: true };
    }
  }

  return { trajectory, isStable: false };
}

function largestChange(before, after) {
  let largest = 0;

  for (let i = 0; i < before.length; i++) {
    largest = Math.max(largest, Math.abs(after[i] - before[i]));
  }

  return largest;
}

/** Groups at the end: a new group starts where sorted opinions jump by more than GROUP_GAP. */
export function findGroups(opinions) {
  const sorted = Float64Array.from(opinions).sort();
  const groups = [{ opinion: sorted[0], size: 1 }];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - sorted[i - 1] > GROUP_GAP) {
      groups.push({ opinion: sorted[i], size: 1 });
    } else {
      groups.at(-1).size += 1;
    }
  }

  return groups;
}
