// 3D view of the Hegselmann–Krause model: people stand on an opinion line and walk to the
// average of the people they listen to. Everything on screen is a function of time t, so
// playback, scrubbing and GIF export all use the same poseAt(t).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { findGroups, mulberry32, runUntilStable, startOpinions } from "./hk.js";

// Fictional parties spread over the opinion line; a view takes the colour of the nearest ones.
const PARTIES = [
  { name: "Crimson", opinion: 0.1, color: "#c62e4a" },
  { name: "Orange", opinion: 0.3, color: "#ee8434" },
  { name: "Sand", opinion: 0.5, color: "#d9a92e" },
  { name: "Teal", opinion: 0.7, color: "#2a9d8f" },
  { name: "Indigo", opinion: 0.9, color: "#3d4fa3" },
];
const PRESETS = {
  many: { eps: 0.05, ratio: 1 },
  camps: { eps: 0.15, ratio: 1 },
  one: { eps: 0.25, ratio: 1 },
  drift: { eps: 0.25, ratio: 0.3 },
};

const LINE_HALF_WIDTH = 20; // opinion 0 sits at x = -20, opinion 1 at x = +20 (world units)
const CROWD_DEPTH = 9; // people stand between z = -9 and z = +9
const MAX_STEPS = 300;
const START_S = 1.2; // seconds the Start state is shown
const END_HOLD_S = 2.5; // seconds the Stable state is shown before playback stops
const VISIBLE_CHANGE = 0.04; // a step that moves someone this far gets the full step length
const GIF_FPS = 15;
const GIF_WIDTH = 1280;
const GIF_HEIGHT = 720;
const GIF_SCENE_WIDTH = 820; // left part of the GIF is the scene, the rest is the chart
const SEED = 2002; // fixed, so the same settings always show the same crowd
const INK = "#2d3142";

const $ = (id) => document.getElementById(id);
const canvas = $("scene");
const stageBox = canvas.parentElement;

// ---------- colours ----------

const partyColors = PARTIES.map((party) => new THREE.Color(party.color));

/** Colour of a view: blend of the two nearest parties, clamped at the ends. */
function opinionColor(opinion, target = new THREE.Color()) {
  if (opinion <= PARTIES[0].opinion) return target.copy(partyColors[0]);

  for (let k = 1; k < PARTIES.length; k++) {
    if (opinion <= PARTIES[k].opinion) {
      const share = (opinion - PARTIES[k - 1].opinion) / (PARTIES[k].opinion - PARTIES[k - 1].opinion);

      return target.copy(partyColors[k - 1]).lerp(partyColors[k], share);
    }
  }

  return target.copy(partyColors.at(-1));
}

const opinionToX = (opinion) => (opinion - 0.5) * 2 * LINE_HALF_WIDTH;

// ---------- settings and simulation ----------

function readSettings() {
  const checked = (name) => document.querySelector(`input[name="${name}"]:checked`).value;

  return {
    eps: Number($("eps").value),
    ratio: Number($("ratio").value),
    nAgents: Number($("n").value),
    profile: checked("profile"),
    strategy: checked("strategy"),
    seed: SEED,
  };
}

function largestChange(before, after) {
  let largest = 0;

  for (let i = 0; i < before.length; i++) {
    largest = Math.max(largest, Math.abs(after[i] - before[i]));
  }

  return largest;
}

/** Run the model and lay its steps out in time: big moves get long steps, tiny ones fly by. */
function simulate(settings) {
  const rng = mulberry32(settings.seed);
  const epsRight = settings.eps;
  const epsLeft = settings.ratio * settings.eps;
  const start = startOpinions(settings.nAgents, settings.profile, rng);
  const { trajectory, isStable } = runUntilStable(start, {
    epsLeft,
    epsRight,
    strategy: settings.strategy,
    rng,
    maxSteps: MAX_STEPS,
  });
  const steps = [];
  let clock = START_S;

  for (let k = 0; k + 1 < trajectory.length; k++) {
    const share = Math.min(1, largestChange(trajectory[k], trajectory[k + 1]) / VISIBLE_CHANGE);
    const listenS = 0.35 + 0.65 * share;
    const moveS = 0.35 + 1.05 * share;
    steps.push({ start: clock, listenS, moveS });
    clock += listenS + moveS;
  }

  return { settings, epsLeft, epsRight, trajectory, isStable, steps, endS: clock, totalS: clock + END_HOLD_S };
}

const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

/** Where everyone stands at time t, and which model state we are in. */
function poseAt(run, t) {
  const { trajectory, steps } = run;

  if (t < START_S || steps.length === 0) {
    return { state: t < START_S ? "start" : "stable", step: 0, opinions: trajectory[0], moveProgress: 0, listenProgress: 0 };
  }

  if (t >= run.endS) {
    return { state: "stable", step: steps.length, opinions: trajectory.at(-1), moveProgress: 0, listenProgress: 0 };
  }

  let k = steps.length - 1;
  while (k > 0 && steps[k].start > t) k--;
  const { start, listenS, moveS } = steps[k];
  const since = t - start;

  if (since < listenS) {
    return { state: "listen", step: k + 1, opinions: trajectory[k], moveProgress: 0, listenProgress: since / listenS };
  }

  const progress = ease(Math.min(1, (since - listenS) / moveS));
  const from = trajectory[k];
  const to = trajectory[k + 1];
  const opinions = from.map((x, i) => x + (to[i] - x) * progress);

  return { state: "move", step: k + 1, opinions, moveProgress: (since - listenS) / moveS, listenProgress: 1 };
}

// ---------- 3D scene ----------

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color("#f5f5f5");
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 300);
const VIEW_DIRECTION = new THREE.Vector3(0, 31, 41).normalize();
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0, 1.8);

/** Set the camera aspect and move it back just far enough to see the whole floor. */
function fitCamera(aspect) {
  const halfVertical = THREE.MathUtils.degToRad(camera.fov / 2);
  const halfHorizontal = Math.atan(Math.tan(halfVertical) * aspect);
  const distance = Math.max(22.5 / Math.tan(halfHorizontal), 12.5 / Math.tan(halfVertical));
  camera.aspect = aspect;
  camera.position.copy(controls.target).addScaledVector(VIEW_DIRECTION, distance);
  camera.updateProjectionMatrix();
}
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 18;
controls.maxDistance = 110;

scene.add(new THREE.HemisphereLight("#ffffff", "#9aa3b5", 1.6));
const sun = new THREE.DirectionalLight("#ffffff", 1.8);
sun.position.set(-14, 30, 18);
scene.add(sun);

/** Floor with party zones and an opinion ruler drawn into a texture. */
function makeFloor() {
  const widthWorld = 2 * LINE_HALF_WIDTH + 6;
  const depthWorld = 2 * CROWD_DEPTH + 8;
  const pxPerUnit = 48;
  const board = document.createElement("canvas");
  board.width = widthWorld * pxPerUnit;
  board.height = depthWorld * pxPerUnit;
  const g = board.getContext("2d");
  const toPx = (opinion) => (opinionToX(opinion) + widthWorld / 2) * pxPerUnit;
  const rulerY = board.height - 3.4 * pxPerUnit;

  g.fillStyle = "#ececec";
  g.fillRect(0, 0, board.width, board.height);

  for (const party of PARTIES) {
    const left = toPx(party.opinion - 0.1);
    g.fillStyle = party.color + "26";
    g.fillRect(left, 0, toPx(party.opinion + 0.1) - left, rulerY);
    g.fillStyle = party.color;
    g.font = `800 ${1.05 * pxPerUnit}px Geist, sans-serif`;
    g.textAlign = "center";
    g.fillText(party.name, toPx(party.opinion), rulerY + 2.6 * pxPerUnit);
  }

  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(toPx(0), rulerY);
  g.lineTo(toPx(1), rulerY);
  g.stroke();
  g.fillStyle = INK;
  g.font = `500 ${0.8 * pxPerUnit}px Geist, sans-serif`;

  for (let tick = 0; tick <= 10; tick++) {
    const x = toPx(tick / 10);
    g.fillRect(x - 2.5, rulerY - 0.3 * pxPerUnit, 5, 0.6 * pxPerUnit);

    if (tick % 5 === 0) g.fillText(String(tick / 10), x, rulerY + 1.1 * pxPerUnit);
  }

  g.textAlign = "right";
  g.fillText("left", toPx(0) - 0.6 * pxPerUnit, rulerY + 0.3 * pxPerUnit);
  g.textAlign = "left";
  g.fillText("right", toPx(1) + 0.6 * pxPerUnit, rulerY + 0.3 * pxPerUnit);

  const texture = new THREE.CanvasTexture(board);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(widthWorld, depthWorld),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 1.2;

  return floor;
}

scene.add(makeFloor());

const BODY_RADIUS = 0.32;
const BODY_LENGTH = 0.55;
const BODY_Y = BODY_RADIUS + BODY_LENGTH / 2;
const HEAD_Y = 2 * BODY_RADIUS + BODY_LENGTH + 0.3;
const bodyGeometry = new THREE.CapsuleGeometry(BODY_RADIUS, BODY_LENGTH, 4, 12);
const headGeometry = new THREE.SphereGeometry(0.27, 16, 12);
const personMaterial = new THREE.MeshStandardMaterial({ roughness: 0.55 });
let bodies = null;
let heads = null;
let crowd = null; // fixed spot of every person in the crowd: small x offset and z lane

function buildPeople(nAgents) {
  for (const mesh of [bodies, heads]) {
    if (mesh) {
      scene.remove(mesh);
      mesh.dispose();
    }
  }

  bodies = new THREE.InstancedMesh(bodyGeometry, personMaterial, nAgents);
  heads = new THREE.InstancedMesh(headGeometry, personMaterial, nAgents);

  for (const mesh of [bodies, heads]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
  }

  const rng = mulberry32(99); // layout seed, separate from the model seed
  crowd = Array.from({ length: nAgents }, () => ({
    dx: (rng() - 0.5) * 1.1,
    z: (rng() * 2 - 1) * CROWD_DEPTH,
    bobPhase: rng() * Math.PI * 2,
  }));
}

const focusRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.6, 0.07, 8, 32),
  new THREE.MeshBasicMaterial({ color: INK }),
);
focusRing.rotation.x = -Math.PI / 2;
focusRing.position.y = 0.03;
scene.add(focusRing);

const band = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 2 * CROWD_DEPTH + 2),
  new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.1, depthWrite: false }),
);
band.rotation.x = -Math.PI / 2;
band.position.y = 0.02;
scene.add(band);

const bandEdges = new THREE.LineSegments(
  new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Array(12).fill(0), 3)),
  new THREE.LineBasicMaterial({ color: INK, transparent: true }),
);
scene.add(bandEdges);

const MAX_LINKS = 700;
const links = new THREE.LineSegments(
  new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(MAX_LINKS * 6), 3).setUsage(THREE.DynamicDrawUsage),
  ),
  new THREE.LineBasicMaterial({ color: INK, transparent: true }),
);
scene.add(links);

const dummy = new THREE.Object3D();
const scratchColor = new THREE.Color();
let focus = 0;

/** Put every person where the pose says, colour them, and draw who the followed person hears. */
function applyPose(run, pose) {
  const { opinions } = pose;
  const isWalking = pose.state === "move";

  for (let i = 0; i < opinions.length; i++) {
    const spot = crowd[i];
    const bob = isWalking ? 0.12 * Math.abs(Math.sin(pose.moveProgress * Math.PI * 5 + spot.bobPhase)) : 0;
    const scale = i === focus ? 1.15 : 1;
    const x = opinionToX(opinions[i]) + spot.dx;
    dummy.scale.setScalar(scale);
    dummy.position.set(x, BODY_Y * scale + bob, spot.z);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, HEAD_Y * scale + bob, spot.z);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
    opinionColor(opinions[i], scratchColor);
    bodies.setColorAt(i, scratchColor);
    heads.setColorAt(i, scratchColor);
  }

  for (const mesh of [bodies, heads]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }

  const focusX = opinionToX(opinions[focus]) + crowd[focus].dx;
  focusRing.position.set(focusX, 0.03, crowd[focus].z);

  // The trust window and the links show only while people listen
  const windowStrength = pose.state === "listen" ? Math.min(1, pose.listenProgress * 3) : 0;
  const leftX = opinionToX(opinions[focus] - run.epsLeft);
  const rightX = opinionToX(opinions[focus] + run.epsRight);
  band.visible = windowStrength > 0;
  band.scale.x = rightX - leftX;
  band.position.x = (leftX + rightX) / 2;
  band.material.opacity = 0.1 * windowStrength;
  const edge = bandEdges.geometry.attributes.position;
  const zFar = -CROWD_DEPTH - 1;
  const zNear = CROWD_DEPTH + 1;
  edge.array.set([leftX, 0.04, zFar, leftX, 0.04, zNear, rightX, 0.04, zFar, rightX, 0.04, zNear]);
  edge.needsUpdate = true;
  bandEdges.visible = band.visible;
  bandEdges.material.opacity = windowStrength;

  const linkPositions = links.geometry.attributes.position;
  let count = 0;

  if (band.visible) {
    for (let j = 0; j < opinions.length && count < MAX_LINKS; j++) {
      const gap = opinions[j] - opinions[focus];

      if (j === focus || gap < -run.epsLeft || gap > run.epsRight) continue;

      const jx = opinionToX(opinions[j]) + crowd[j].dx;
      linkPositions.array.set([focusX, HEAD_Y * 1.15, crowd[focus].z, jx, HEAD_Y, crowd[j].z], count * 6);
      count += 1;
    }
  }

  linkPositions.needsUpdate = true;
  links.geometry.setDrawRange(0, count * 2);
  links.material.opacity = 0.35 * windowStrength;

  return count;
}

// ---------- chart: opinions over steps ----------

const chart = $("chart");
const COLOR_BUCKETS = 48;
const bucketColors = Array.from({ length: COLOR_BUCKETS }, (_, b) => `#${opinionColor(b / (COLOR_BUCKETS - 1)).getHexString()}`);

/** How much of the run the chart shows: it grows only while people walk, never while they stand. */
function chartProgress(pose) {
  if (pose.state === "move") return pose.step - 1 + pose.moveProgress;
  if (pose.state === "listen") return pose.step - 1;

  return pose.step;
}

/**
 * Opinions over steps inside `box`. "horizontal" (page): steps run to the right.
 * "vertical" (GIF): opinion runs to the right like the floor in the scene, steps run down.
 */
function drawOpinionChart(g, run, pose, box, { orientation, fontPx }) {
  const isVertical = orientation === "vertical";
  const pad = isVertical
    ? { left: 3.6 * fontPx, right: 1.4 * fontPx, top: 4.6 * fontPx, bottom: 1.2 * fontPx }
    : { left: 4.3 * fontPx, right: fontPx, top: 0.7 * fontPx, bottom: 2.8 * fontPx };
  const left = box.x + pad.left;
  const right = box.x + box.width - pad.right;
  const top = box.y + pad.top;
  const bottom = box.y + box.height - pad.bottom;
  const nSteps = Math.max(1, run.trajectory.length - 1);
  const point = (step, opinion) =>
    isVertical
      ? [left + opinion * (right - left), top + (step / nSteps) * (bottom - top)]
      : [left + (step / nSteps) * (right - left), bottom - opinion * (bottom - top)];
  const shownStep = chartProgress(pose);

  // axes: the opinion axis and the step axis meet at (step 0, opinion 0)
  g.strokeStyle = "#bfc0c0";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(...point(nSteps, 0));
  g.lineTo(...point(0, 0));
  g.lineTo(...point(0, 1));
  g.stroke();
  g.fillStyle = "#4f5d75";
  g.font = `${fontPx}px "Geist Mono", monospace`;
  const tickEvery = [1, 2, 5, 10, 20, 50].find((every) => nSteps / every <= 10);

  for (const opinion of [0, 0.5, 1]) {
    const [x, y] = point(0, opinion);
    g.textAlign = isVertical ? "center" : "right";
    g.fillText(String(opinion), isVertical ? x : x - 0.5 * fontPx, isVertical ? y - 0.6 * fontPx : y + 0.35 * fontPx);
  }

  for (let step = 0; step <= nSteps; step += tickEvery) {
    const [x, y] = point(step, 0);
    g.textAlign = isVertical ? "right" : "center";
    g.fillText(String(step), isVertical ? x - 0.5 * fontPx : x, isVertical ? y + 0.35 * fontPx : y + 1.3 * fontPx);
  }

  g.textAlign = "center";

  if (isVertical) {
    g.fillText("opinion", (left + right) / 2, top - 1.9 * fontPx);
    g.save();
    g.translate(box.x + 1.1 * fontPx, (top + bottom) / 2);
    g.rotate(-Math.PI / 2);
    g.fillText("step", 0, 0);
    g.restore();
  } else {
    g.fillText("step", (left + right) / 2, box.y + box.height - 0.3 * fontPx);
    g.save();
    g.translate(box.x + 1.1 * fontPx, (top + bottom) / 2);
    g.rotate(-Math.PI / 2);
    g.fillText("opinion", 0, 0);
    g.restore();
  }

  // lines, batched by colour so one stroke draws many segments
  const paths = Array.from({ length: COLOR_BUCKETS }, () => new Path2D());
  const fullSteps = Math.floor(shownStep);
  const partial = shownStep - fullSteps;
  const { trajectory } = run;

  for (let i = 0; i < trajectory[0].length; i++) {
    for (let s = 0; s < fullSteps + (partial > 0 ? 1 : 0) && s + 1 < trajectory.length; s++) {
      const share = s < fullSteps ? 1 : partial;
      const from = trajectory[s][i];
      const to = from + (trajectory[s + 1][i] - from) * share;
      const bucket = Math.round(to * (COLOR_BUCKETS - 1));
      paths[bucket].moveTo(...point(s, from));
      paths[bucket].lineTo(...point(s + share, to));
    }
  }

  g.lineWidth = isVertical ? 1.3 : 1;
  g.globalAlpha = 0.75;
  paths.forEach((path, b) => {
    g.strokeStyle = bucketColors[b];
    g.stroke(path);
  });
  g.globalAlpha = 1;
  g.strokeStyle = INK;
  g.setLineDash([4, 4]);
  g.beginPath();
  g.moveTo(...point(shownStep, 0));
  g.lineTo(...point(shownStep, 1));
  g.stroke();
  g.setLineDash([]);
}

function drawChart(run, pose) {
  const ratio = window.devicePixelRatio || 1;
  const width = chart.clientWidth;
  const height = chart.clientHeight;
  chart.width = width * ratio;
  chart.height = height * ratio;
  const g = chart.getContext("2d");
  g.scale(ratio, ratio);
  drawOpinionChart(g, run, pose, { x: 0, y: 0, width, height }, { orientation: "horizontal", fontPx: 12 });
}

// ---------- text: states strip, caption, stats ----------

function describe(run, pose, nHeard) {
  const { settings } = run;
  const groups = findGroups(pose.opinions);
  const trust =
    settings.ratio === 1
      ? `trust ε = ${settings.eps.toFixed(2)}`
      : `trust ${run.epsLeft.toFixed(3)} to the left, ${run.epsRight.toFixed(2)} to the right`;

  if (pose.state === "start") return `${settings.nAgents} people, ${settings.profile === "regular" ? "evenly spread" : "random"} views, ${trust}.`;
  if (pose.state === "listen") return `Step ${pose.step}: everyone finds the people within reach. The person in the ring hears ${nHeard + 1}, themselves included.`;
  if (pose.state === "move") return `Step ${pose.step}: everyone moves to the average view of the people they hear.`;
  if (!run.isStable) return `Still moving after ${MAX_STEPS} steps: ${groups.length} groups so far.`;
  if (groups.length === 1) return `Nobody moves any more: everyone shares one view (${groups[0].opinion.toFixed(2)}).`;
  if (groups.length === 2) return "Nobody moves any more: two camps that no longer hear each other.";

  return `Nobody moves any more: ${groups.length} groups that no longer hear each other.`;
}

function updateText(run, pose, nHeard) {
  for (const item of document.querySelectorAll(".states li")) {
    item.classList.toggle("active", item.dataset.state === pose.state);
  }

  $("caption").textContent = describe(run, pose, nHeard);
  const groups = findGroups(pose.opinions);
  const largest = Math.max(...groups.map((group) => group.size));
  $("stat-step").textContent = `${pose.step} / ${run.steps.length}`;
  $("stat-groups").textContent = pose.state === "start" ? "–" : String(groups.length);
  $("stat-largest").textContent = pose.state === "start" ? "–" : `${Math.round((100 * largest) / pose.opinions.length)}%`;
}

// ---------- playback ----------

let run = null;
let time = 0;
let isPlaying = true;
let lastFrame = performance.now();

function showFrame() {
  const pose = poseAt(run, time);
  const nHeard = applyPose(run, pose);
  renderer.render(scene, camera);
  drawChart(run, pose);
  updateText(run, pose, nHeard);
  $("scrub").value = String(Math.round((1000 * time) / run.totalS));
  $("clock").textContent = `${time.toFixed(1)} / ${run.totalS.toFixed(1)} s`;
}

function setPlaying(playing) {
  isPlaying = playing;
  $("play").textContent = playing ? "Pause" : "Play";
}

function loop(now) {
  const dt = Math.max(0, Math.min(0.1, (now - lastFrame) / 1000));
  lastFrame = now;
  controls.update();

  if (isPlaying) {
    time = Math.min(run.totalS, time + dt);

    if (time >= run.totalS) setPlaying(false);
  }

  showFrame();
  requestAnimationFrame(loop);
}

function restart() {
  const settings = readSettings();

  if (!crowd || crowd.length !== settings.nAgents) buildPeople(settings.nAgents);

  run = simulate(settings);
  focus = Math.min(focus, settings.nAgents - 1);
  time = 0;
  setPlaying(true);
}

function resize() {
  const { clientWidth, clientHeight } = stageBox;
  renderer.setSize(clientWidth, clientHeight, false);
  fitCamera(clientWidth / clientHeight);
}

// ---------- GIF export ----------

/** Text box drawn onto each GIF frame, since the page caption is not part of the canvas. */
function drawGifOverlay(g, pose, width) {
  const labels = { start: "Start", listen: "Listen", move: "Move", stable: "Stable" };
  const { settings } = run;
  const scale = width / 960;
  const title = `${labels[pose.state]}${pose.step > 0 ? ` · step ${pose.step}` : ""}`;
  const groups = findGroups(pose.opinions).length;
  const detail =
    `${settings.nAgents} people · ε = ${settings.eps.toFixed(2)}` +
    (settings.ratio === 1 ? "" : ` · left trust ${settings.ratio}ε`) +
    (pose.state === "stable" ? ` · ${groups} group${groups === 1 ? "" : "s"}` : "");
  g.font = `600 ${26 * scale}px Geist, sans-serif`;
  const boxWidth = Math.max(g.measureText(title).width, (g.font = `400 ${17 * scale}px Geist, sans-serif`, g.measureText(detail).width)) + 28 * scale;
  g.fillStyle = "rgba(255,255,255,0.92)";
  g.beginPath();
  g.roundRect(16 * scale, 16 * scale, boxWidth, 66 * scale, 6 * scale);
  g.fill();
  g.fillStyle = INK;
  g.font = `600 ${26 * scale}px Geist, sans-serif`;
  g.fillText(title, 30 * scale, 46 * scale);
  g.font = `400 ${17 * scale}px Geist, sans-serif`;
  g.fillStyle = "#4f5d75";
  g.fillText(detail, 30 * scale, 70 * scale);
}

async function exportGif() {
  const button = $("gif");
  const progress = $("gif-progress");
  const width = GIF_WIDTH;
  const height = GIF_HEIGHT;
  const savedTime = time;
  const savedRatio = renderer.getPixelRatio();
  setPlaying(false);
  button.disabled = true;
  button.textContent = "Making GIF…";
  progress.hidden = false;

  renderer.setPixelRatio(1);
  renderer.setSize(GIF_SCENE_WIDTH, height, false);
  fitCamera(GIF_SCENE_WIDTH / height);
  const chartBox = { x: GIF_SCENE_WIDTH, y: 0, width: width - GIF_SCENE_WIDTH, height };
  const frame = document.createElement("canvas");
  frame.width = width;
  frame.height = height;
  const g = frame.getContext("2d", { willReadFrequently: true });

  const renderAt = (t) => {
    const pose = poseAt(run, t);
    applyPose(run, pose);
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0, GIF_SCENE_WIDTH, height);
    g.fillStyle = "#ffffff";
    g.fillRect(chartBox.x, chartBox.y, chartBox.width, chartBox.height);
    g.fillStyle = INK;
    g.font = "400 26px \"Instrument Serif\", serif";
    g.textAlign = "left";
    g.fillText("Views over time", chartBox.x + 20, 34);
    drawOpinionChart(g, run, pose, chartBox, { orientation: "vertical", fontPx: 15 });
    g.textAlign = "left";
    drawGifOverlay(g, pose, 960);

    return g.getImageData(0, 0, width, height).data;
  };

  try {
    // One palette for the whole GIF, from the start, middle and end, keeps colours steady
    const samples = [0, run.totalS / 2, run.totalS].map(renderAt);
    const combined = new Uint8ClampedArray(samples.reduce((size, s) => size + s.length, 0));
    samples.reduce((offset, s) => (combined.set(s, offset), offset + s.length), 0);
    const palette = quantize(combined, 256);
    const gif = GIFEncoder();
    const nFrames = Math.ceil(run.totalS * GIF_FPS) + 1;

    for (let f = 0; f < nFrames; f++) {
      const pixels = renderAt(Math.min(run.totalS, f / GIF_FPS));
      const index = applyPalette(pixels, palette);
      gif.writeFrame(index, width, height, { palette, delay: Math.round(1000 / GIF_FPS), repeat: 0 });

      if (f % 4 === 0) {
        progress.value = f / nFrames;
        await new Promise(requestAnimationFrame);
      }
    }

    gif.finish();
    const link = document.createElement("a");
    const { settings } = run;
    link.href = URL.createObjectURL(new Blob([gif.bytes()], { type: "image/gif" }));
    link.download = `hk-eps${settings.eps.toFixed(2)}-n${settings.nAgents}-${settings.strategy}.gif`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  } finally {
    renderer.setPixelRatio(savedRatio);
    resize();
    time = savedTime;
    button.disabled = false;
    button.textContent = "Download GIF (1280×720)";
    progress.hidden = true;
    progress.value = 0;
  }
}

// ---------- wiring ----------

function showValues() {
  $("eps-out").textContent = Number($("eps").value).toFixed(2);
  $("ratio-out").textContent = Number($("ratio").value) === 1 ? "same as right" : `${Number($("ratio").value).toFixed(2)} × ε`;
  $("n-out").textContent = $("n").value;
}

function markPreset() {
  const { eps, ratio } = readSettings();

  for (const button of document.querySelectorAll("[data-preset]")) {
    const preset = PRESETS[button.dataset.preset];
    button.setAttribute("aria-pressed", String(preset.eps === eps && preset.ratio === ratio));
  }
}

for (const id of ["eps", "ratio", "n"]) {
  $(id).addEventListener("input", showValues);
  $(id).addEventListener("change", () => {
    markPreset();
    restart();
  });
}

for (const input of document.querySelectorAll('input[name="profile"], input[name="strategy"]')) {
  input.addEventListener("change", restart);
}


for (const button of document.querySelectorAll("[data-preset]")) {
  button.addEventListener("click", () => {
    const preset = PRESETS[button.dataset.preset];
    $("eps").value = String(preset.eps);
    $("ratio").value = String(preset.ratio);
    showValues();
    markPreset();
    restart();
  });
}

$("play").addEventListener("click", () => {
  if (time >= run.totalS) time = 0;
  setPlaying(!isPlaying);
});
$("restart").addEventListener("click", () => {
  time = 0;
  setPlaying(true);
});
$("scrub").addEventListener("input", () => {
  setPlaying(false);
  time = (Number($("scrub").value) / 1000) * run.totalS;
});
$("gif").addEventListener("click", exportGif);

// Click a person to follow them; a drag that rotates the camera is not a click
const raycaster = new THREE.Raycaster();
let pointerDown = null;
canvas.addEventListener("pointerdown", (event) => (pointerDown = [event.clientX, event.clientY]));
canvas.addEventListener("pointerup", (event) => {
  if (!pointerDown || Math.hypot(event.clientX - pointerDown[0], event.clientY - pointerDown[1]) > 5) return;

  const box = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const [hit] = raycaster.intersectObjects([bodies, heads]);

  if (hit) focus = hit.instanceId;
});

new ResizeObserver(resize).observe(stageBox);
showValues();
markPreset();
resize();
restart();
focus = Math.floor(run.settings.nAgents * 0.35);
const startAt = Number(new URLSearchParams(location.search).get("t"));

if (startAt > 0) {
  time = Math.min(run.totalS, startAt);
  setPlaying(false);
}

requestAnimationFrame(loop);
