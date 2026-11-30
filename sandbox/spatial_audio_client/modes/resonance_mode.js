import { Mode } from './mode.js';
import { startResonance, updateRoom, placeListenerOnFloor, turnListener } from '../resonance.js';

// A mode that plays its sounds through the Resonance Audio room.
// It keeps the room the size of the floor and the listener where this phone's tracker is, facing where it faces.
// Modes that extend it call super.setup(), super.onScene(s) and super.update() before their own work.
export class ResonanceMode extends Mode {
  // Before the mode creates its Resonance sources
  setup() {
    startResonance();
  }

  // Before the mode places its sources, which needs the room size
  onScene(scene) {
    updateRoom(scene.floor);
    if (this.listener) placeListenerOnFloor(this.listener);
  }

  update() {
    turnListener(this.turnDegrees());
  }
}
