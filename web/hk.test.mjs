// Checks the JS model against hand-computed cases and the notebook's numbers.
// Run: node web/hk.test.mjs
import assert from "node:assert/strict";
import { findGroups, mulberry32, runUntilStable, startOpinions, stepTogether } from "./hk.js";

const close = (a, b) => Math.abs(a - b) < 1e-12;
const run = (start, eps, strategy = "together", seed = 1) =>
  runUntilStable(start, {
    epsLeft: eps,
    epsRight: eps,
    strategy,
    rng: mulberry32(seed),
    maxSteps: 1000,
  });

// Same hand-made cases as the notebook's self-check
const random = startOpinions(625, "random", mulberry32(7));
assert.deepEqual(stepTogether(random, 0, 0), random);
const mean = random.reduce((a, b) => a + b) / random.length;
assert.ok(stepTogether(random, 1, 1).every((x) => Math.abs(x - mean) < 1e-12));
const three = stepTogether(Float64Array.of(0, 0.1, 0.5), 0.2, 0.2);
assert.ok([0.05, 0.05, 0.5].every((x, i) => close(three[i], x)));
assert.equal(findGroups(run(Float64Array.of(0, 0.1, 0.5), 0.2).trajectory.at(-1)).length, 2);
const oneSided = stepTogether(Float64Array.of(0, 0.1), 0, 0.2);
assert.ok(close(oneSided[0], 0.05) && close(oneSided[1], 0.1));

// Notebook: 38.0 ± 0.6 groups at ε = 0.01 and always one group at ε = 0.30 (50 runs, 625 agents)
const rng = mulberry32(2002);
const meanGroups = (eps) => {
  let total = 0;

  for (let r = 0; r < 20; r++) {
    total += findGroups(run(startOpinions(625, "random", rng), eps).trajectory.at(-1)).length;
  }

  return total / 20;
};
const groupsSmall = meanGroups(0.01);
assert.ok(groupsSmall > 36 && groupsSmall < 40, `ε = 0.01 gave ${groupsSmall} groups`);
assert.equal(meanGroups(0.3), 1);

// One-by-one updating still ends in agreement for large trust
const serial = run(startOpinions(200, "random", mulberry32(3)), 0.3, "one-by-one");
assert.ok(serial.isStable);
assert.equal(findGroups(serial.trajectory.at(-1)).length, 1);

console.log(`hk.js checks passed (ε = 0.01: ${groupsSmall.toFixed(1)} groups)`);
