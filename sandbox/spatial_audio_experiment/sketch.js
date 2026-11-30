import { TrackerStore, connectSocket, connectFake, keyboardRoomTracker, WASD_KEYS, IJKL_KEYS, createRoomTransformer, createRoomTransformerFromConfig, metresPerPixelFromConfig, identityTransformer, turnFrom } from '../tracker/index.js';
import { io } from '/socket.io/socket.io.esm.min.js';

const COLS = 7;
const ROWS = 10;
const DIAM = 100;
let w, h; // cell dimensions

const SAMPLE_SIZE = 15;

// true: two keyboard trackers in canvas pixels, no calibration. false: real trackers through the calibration config.
const USE_FAKE_TRACKERS = true;
const FAKE_SPEED = 400; // canvas pixels per second

const VIVE_CONFIG = '../config/grid_vive_calibration_2026-11-06_16-05-09.json';

let config;
let store;

// The controller places the sounds and sends the scene; the participant's phone (spatial_audio_client) plays it.
// Positions are sent in floor metres from the top-left corner of the canvas: x across, z down.
const FLOOR_WIDTH_M = 7; // real width of the projected floor, in metres; only used without a calibration config
let metresPerPixel;

let forwardRyByTrackerId = {};

let targetPos = null; // canvas pixels, where the target was last clicked
let targetPlaying = true;

// The whole spatial audio scene is sent to the server this often, for the participant's phone
const SEND_MS = 1000 / 30;
let socket;

function preload() {
  if (!USE_FAKE_TRACKERS) {
    config = loadJSON(VIVE_CONFIG);
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  w = width / COLS;
  h = height / ROWS;

  if (USE_FAKE_TRACKERS) {
    store = new TrackerStore(identityTransformer);
    const fake1 = keyboardRoomTracker(FAKE_SPEED, 'fake1', { keys: WASD_KEYS, start: { x: width / 2 - 150, z: height / 2 } });
    const fake2 = keyboardRoomTracker(FAKE_SPEED, 'fake2', { keys: IJKL_KEYS, start: { x: width / 2 + 150, z: height / 2 } });
    connectFake(store, () => [...fake1(), ...fake2()]);
  } else {
    store = new TrackerStore(createRoomTransformerFromConfig(config));
    connectSocket(store);
  }

  metresPerPixel = USE_FAKE_TRACKERS ? FLOOR_WIDTH_M / width : metresPerPixelFromConfig(config);

  socket = io();
  socket.on('spatial_audio_forward', (forward) => { forwardRyByTrackerId[forward.id] = forward.forwardRy; });
  setInterval(sendSpatialAudioScene, SEND_MS);
}

// The current state only: where every tracker is, where the sounds are, and which sounds are playing.
// Each phone picks its own tracker from trackers and listens from there.
function sendSpatialAudioScene() {
  socket.emit('spatial_audio_scene', {
    ts: Date.now() / 1000,
    floor: { width: width * metresPerPixel, depth: height * metresPerPixel },
    sources: targetPos ? [{ id: 'target', ...toFloor(targetPos.x, targetPos.y), playing: targetPlaying }] : [],
    trackers: getAllTrackers(),
  });
}

// Every tracker that is still updating, so each client can pick its own by id. Averaged over SAMPLE_SIZE readings.
// x, z: floor metres. y: height in metres above the calibration origin.
// rx, ry, rz: rotation in degrees as the tracker sends it, or null when it sends none.
function getAllTrackers() {
  let trackers = [];
  for (const tracker of store.getLiveTrackers()) {
    const t = tracker.getTransformationByAvg(SAMPLE_SIZE);
    if (!t) continue;
    trackers.push({
      id: tracker.id,
      ...toFloor(t.x, t.z),
      y: t.y * metresPerPixel,
      rx: t.rx ?? null,
      ry: t.ry ?? null,
      rz: t.rz ?? null,
    });
  }
  return trackers;
}

// Canvas pixels to floor metres
function toFloor(x, y) {
  return { x: x * metresPerPixel, z: y * metresPerPixel };
}

function draw() {
  render();
}

function render() {
  background(255);

  display_grid();
  display_trackers();
  display_target();
}

function display_target() {
  if (!targetPos) return;

  push();
  noStroke();
  fill(targetPlaying ? 'orange' : 'gray');
  circle(targetPos.x, targetPos.y, DIAM / 2);
  pop();
}

function display_grid() {
  push();
  noStroke();

  for (let c = 0; c < COLS; c++) {
    let x = c * w;
    for (let r = 0; r < ROWS; r++) {
      let y = r * h;
      fill((c + r) % 2 == 0 ? 255 : 0);
      rect(x, y, w, h);
    }
  }

  pop();
}

// Every tracker that is still updating: its cell in red, a ring where it is, its id,
// and, when it sends rotation, a triangle the way it faces with its raw ry and its turn from forward
function display_trackers() {
  for (const tracker of store.getLiveTrackers()) {
    const t = tracker.getTransformationByAvg(SAMPLE_SIZE);
    if (!t) continue;

    const cell = getCell(t.x, t.z);

    push();
    noStroke();
    fill('red');
    rect(cell.x, cell.y, w, h);
    fill(255);
    ellipse(t.x, t.z, DIAM);

    let label = tracker.id;
    if (t.ry !== undefined) {
      if (!(tracker.id in forwardRyByTrackerId)) forwardRyByTrackerId[tracker.id] = t.ry;
      const turn = turnFrom(t.ry, forwardRyByTrackerId[tracker.id]);

      push();
      translate(t.x, t.z);
      rotate(turn * PI / 180);
      noStroke();
      fill(0, 0, 255);
      triangle(0, -DIAM * 0.85, -DIAM * 0.2, -DIAM * 0.55, DIAM * 0.2, -DIAM * 0.55);
      pop();

      label += '\nry ' + Math.round(t.ry) + '°\nturn ' + Math.round(turn) + '°';
    }

    fill(0);
    textAlign(CENTER, CENTER);
    textSize(16);
    text(label, t.x, t.z);
    pop();
  }
}

function getCell(x, y) {
  let cx = floor(x / w) * w;
  let cy = floor(y / h) * h;
  return { x: cx, y: cy }
}

function mousePressed() {
  targetPos = { x: mouseX, y: mouseY };
  targetPlaying = true;
}

function mouseReleased() {
  targetPlaying = false;
}

// p5 looks for these on window, and a module does not put them there
window.preload = preload;
window.setup = setup;
window.draw = draw;
window.mousePressed = mousePressed;
window.mouseReleased = mouseReleased;
