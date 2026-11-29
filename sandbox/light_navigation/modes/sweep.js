import { Mode } from './mode.js';

// Sweep mode: the white screen slides off one side, comes back, then slides off the other side and comes back.

// Seconds to slide off one side and come back. A whole cycle (both sides) takes twice this.
const SWEEP_SECONDS = 8;

export class SweepMode extends Mode {
  constructor(direction) {
    super();
    this.direction = direction;
  }

  draw() {
    background(0);
    let p = 1.15 * sin(TWO_PI * (millis() / 1000) / (2 * SWEEP_SECONDS));
    fill(255);
    if (this.direction === 'horizontal') {
      rect(width / 2 + p * width, height / 2, width, height);
    } else {
      rect(width / 2, height / 2 + p * height, width, height);
    }
  }
}
