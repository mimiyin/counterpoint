import { io } from '/socket.io/socket.io.esm.min.js';
import { BellMode } from './modes/bell.js';
import { BoundaryMode } from './modes/boundary.js';
import { CueMode } from './modes/cue.js';
import { SteerWithVolumeMode } from './modes/steer_with_volume.js';
import { SteerWithRhythmMode } from './modes/steer_with_rhythm.js';
import { SteerWithPanMode } from './modes/steer_with_pan.js';
import { SteerWithPitchMode } from './modes/steer_with_pitch.js';
import { SingMode } from './modes/sing.js';
import { keepScreenOn } from '../utils/wake_lock.js';

// What the phone plays: uncomment one
// const MODE = 'bell';
// const MODE = 'boundary';
// const MODE = 'cue';
// const MODE = 'steer_with_volume';
// const MODE = 'steer_with_rhythm';
// const MODE = 'steer_with_pan';
const MODE = 'steer_with_pitch';
// const MODE = 'sing';
const MODES = { bell: BellMode, boundary: BoundaryMode, cue: CueMode, steer_with_volume: SteerWithVolumeMode, steer_with_rhythm: SteerWithRhythmMode, steer_with_pan: SteerWithPanMode, steer_with_pitch: SteerWithPitchMode, sing: SingMode };
const mode = new MODES[MODE]();

let started = false;
let warnings = [];
let latestScene = null;
let socket;
let sentForwardRy = null;  // the forward last sent to the controller, so it is only sent again when it changes

// html elements
let chooser;
let chooserTitle;
let shownIds = null;

function preload() {
  mode.preload();
}

function setup() {
  createCanvas(windowWidth, windowHeight);

  mode.setup();

  chooser = createDiv().id('chooser');
  chooserTitle = createElement('h1').parent(chooser);

  socket = io();
  socket.on('spatial_audio_scene', applyScene);
}

function draw() {
  if (started) mode.update();
  render();
}

// After the start screen, a tap anywhere sets forward
function mouseClicked() {
  if (!started) return;
  mode.setForward();
  sendForward(true);  // send even if unchanged: a reloaded controller page has forgotten it
}

// Tell the controller this phone's forward, so it draws the tracker facing the same way the phone hears it
function sendForward(always = false) {
  if (mode.forwardRy === null) return;
  if (!always && mode.forwardRy === sentForwardRy) return;
  socket.emit('spatial_audio_forward', { id: mode.listenerId, forwardRy: mode.forwardRy });
  sentForwardRy = mode.forwardRy;
}

// The tap that chooses a tracker hands it to the mode, which follows it from then on
function chooseTracker(id) {
  mode.setListener(id, latestScene);
  sendForward(true);

  // Treat the page as media playback, so the iPhone's silent switch does not mute it
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  getAudioContext().resume();
  keepScreenOn().then((problem) => { if (problem) warnings.push(problem); });
  started = true;
  chooser.remove();
}

function updateChooser(ids) {
  const key = ids.join(',');
  if (key === shownIds) return;
  shownIds = key;

  chooser.elt.querySelectorAll('button').forEach((b) => b.remove());
  chooserTitle.html(ids.length === 0 ? '' : 'Face the front of the room,<br>then tap your tracker');  // nothing until there are trackers

  for (const id of ids) {
    createButton(id).parent(chooser).mouseClicked((event) => {
      event.stopPropagation();
      chooseTracker(id);
    });
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function applyScene(s) {
  latestScene = s;
  if (!started) updateChooser((s.trackers || []).map((t) => t.id));
  mode.receiveScene(s);
  if (started) sendForward();  // the mode sets forward itself when the tracker's first rotation arrives
}

function render() {
  if (!started) {
    background(0);
    return;
  }

  background(255);
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(width / 15);

  text(mode.listener ? mode.status() : 'Waiting for ' + mode.listenerId, width / 2, height / 2);

  textSize(width / 25);
  if (mode.listener) {
    const turnText = mode.ry === null ? mode.listenerId + ' sends no rotation' : 'Turned ' + Math.round(mode.turnDegrees()) + '°';
    text(turnText + '\nFace the front and tap to set forward', width / 2, height / 2 + width / 6);
  }
  text(warnings.join('\n'), width / 2, height * 0.8);
}

// p5 looks for these on window, and a module does not put them there
window.preload = preload;
window.setup = setup;
window.draw = draw;
window.mouseClicked = mouseClicked;
window.windowResized = windowResized;
