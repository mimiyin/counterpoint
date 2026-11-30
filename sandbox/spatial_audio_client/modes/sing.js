import { Mode } from './mode.js';

// Sing mode, from ping's sing(): every other tracker sings a note picked by where it is around the listener.
// Going clockwise from straight ahead, the circle is cut into one slice per note: ahead to 45° right is do,
// then re, mi, ... up to the top do just left of ahead. Several trackers sing together as a chord.
// Not spatial: the note is the direction.

const BASE = 220;  // Hz, the first note
const RATIOS = [1, 1.125, 1.25, 1.34, 1.5, 1.67, 1.875, 2];  // major scale and the octave, as in ping
const NOTE_NAMES = ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti', 'do\''];
const TOTAL_VOLUME = 0.5;  // shared between the voices, so a chord is no louder than one note
const NOTE_GLIDE_MS = 20;
const FADE_MS = 100;

export class SingMode extends Mode {
  constructor() {
    super();
    this.voices = {};  // tracker id -> { osc, note }
  }

  update() {
    const others = this.otherTrackers();
    const volume = others.length > 0 ? TOTAL_VOLUME / others.length : 0;

    for (const t of others) {
      const voice = this.voices[t.id] || this.startVoice(t.id);
      voice.note = noteFor(this.angleTo(t));
      voice.osc.freq(BASE * RATIOS[voice.note], NOTE_GLIDE_MS / 1000);
      voice.osc.amp(volume, FADE_MS / 1000);
    }

    const ids = new Set(others.map((t) => t.id));
    for (const id of Object.keys(this.voices)) {
      if (!ids.has(id)) this.stopVoice(id);
    }
  }

  status() {
    const ids = Object.keys(this.voices);
    if (ids.length === 0) return 'Waiting for others';
    return ids.map((id) => id + ': ' + NOTE_NAMES[this.voices[id].note]).join('\n');
  }

  otherTrackers() {
    if (!this.listener || !this.scene || !this.scene.trackers) return [];
    return this.scene.trackers.filter((t) => t.id !== this.listenerId);
  }

  startVoice(id) {
    const osc = new p5.Oscillator('sine');
    osc.amp(0);
    osc.start();
    this.voices[id] = { osc: osc, note: 0 };
    return this.voices[id];
  }

  stopVoice(id) {
    const osc = this.voices[id].osc;
    osc.amp(0, FADE_MS / 1000);
    osc.stop(FADE_MS / 1000);
    delete this.voices[id];
  }
}

// Which note a direction sings: angle is -180 to 180, right positive (from angleTo).
// Turned into 0 to 360 clockwise from ahead, then cut into one slice per note.
function noteFor(angle) {
  const clockwise = (angle + 360) % 360;
  return Math.min(RATIOS.length - 1, Math.floor(clockwise / (360 / RATIOS.length)));
}
