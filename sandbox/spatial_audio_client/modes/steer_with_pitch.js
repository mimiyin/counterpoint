import { Mode } from './mode.js';

// Steer with pitch mode, from ping's amp(): a tone whose pitch bends towards the target's side,
// lower when it is to the left, higher to the right, loudest when facing it and silent from 90° off.
// Facing the target up close, a high square wave sounds as an alarm, louder the closer.
// Not spatial, the pitch is the direction. The target is the closest other tracker.

const BASE = 220;
const PITCH_LEFT = 0.95;
const PITCH_RIGHT = 1.1;
const TONE_MAX_VOLUME = 1;
const TONE_SILENT_AT_DEG = 90;

const ALARM_RATIO = 3.67;
const ALARM_FACING_DEG = 5.7;
const ALARM_DISTANCE_M = 0.25;

const RAMP_MS = 50;               // pitch and volume changes glide over this long

export class SteerWithPitchMode extends Mode {
  constructor() {
    super();
    this.tone = null;
    this.alarm = null;
    this.targetOffsetDegrees = null;
    this.alarmOn = false;
  }

  setup() {
    this.tone = new p5.Oscillator('sine');
    this.tone.freq(BASE);
    this.tone.amp(0);
    this.tone.start();

    this.alarm = new p5.Oscillator('square');
    this.alarm.freq(BASE * ALARM_RATIO);
    this.alarm.amp(0);
    this.alarm.start();
  }

  update() {
    const target = this.closestTracker();
    this.targetOffsetDegrees = this.angleTo(target);
    const offset = this.targetOffsetDegrees;

    if (offset === null) {
      this.tone.amp(0, RAMP_MS / 1000);
      this.alarm.amp(0, RAMP_MS / 1000);
      this.alarmOn = false;
      return;
    }

    // Pitch bends towards the target's side
    this.tone.freq(map(offset, -90, 90, BASE * PITCH_LEFT, BASE * PITCH_RIGHT), RAMP_MS / 1000);

    // Loudest facing the target
    const toneVolume = map(Math.abs(offset), 0, TONE_SILENT_AT_DEG, TONE_MAX_VOLUME, 0, true);
    this.tone.amp(toneVolume, RAMP_MS / 1000);

    // Alarm: facing the target and close to it
    const facing = Math.abs(offset) < ALARM_FACING_DEG;
    const alarmVolume = facing ? map(this.distanceTo(target), 0, ALARM_DISTANCE_M, 1, 0, true) : 0;
    this.alarm.amp(alarmVolume, RAMP_MS / 1000);
    this.alarmOn = alarmVolume > 0;
  }

  status() {
    const offset = this.targetOffsetDegrees;
    if (offset === null) return 'Waiting for a target';
    if (this.alarmOn) return 'Target right in front';
    if (Math.round(offset) === 0) return 'Target ahead';
    return 'Target ' + Math.abs(Math.round(offset)) + '° to the ' + (offset > 0 ? 'right' : 'left');
  }
}
