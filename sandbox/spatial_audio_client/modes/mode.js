// Which way ry grows when the person turns right: -1 if turning left raises ry (y up, right-handed), 1 if not.
// Check once with a real tracker: turn right, and the "Turned" number on screen should go up.
const RY_SIGN = -1;

// What every mode does. A mode listens from one tracker, the one chosen on this phone:
// its position is where the listener stands, and its rotation is how far the person has turned.
//
// The sketch calls:
//   setListener(id, scene)  when a tracker is chosen; also sets forward
//   setForward()            when the person taps, facing the front of the room
//   receiveScene(scene)     for every scene from the controller
//   update()                every frame
// Modes override preload, setup, onScene, update and status, and read this.scene, this.listener and this.turnDegrees().
export class Mode {
  constructor() {
    this.scene = null;       // the latest scene from the controller
    this.listenerId = null;  // the chosen tracker's id
    this.listener = null;    // that tracker from the latest scene: { id, x, y, z, rx, ry, rz }, floor metres; null if it is not in the scene
    this.forwardRy = null;   // the listener's ry when forward was last set
  }

  preload() {}
  setup() {}
  onScene(scene) {}  // a new scene has arrived; this.scene and this.listener are already updated
  update() {}        // every frame
  status() { return ''; }

  setListener(id, scene) {
    this.listenerId = id;
    this.scene = scene;
    this.findListener();
    this.setForward();
  }

  receiveScene(scene) {
    this.scene = scene;
    this.findListener();
    this.onScene(scene);
  }

  // The listener's rotation in degrees, or null when its tracker sends none
  get ry() {
    return this.listener && this.listener.ry !== null && this.listener.ry !== undefined ? this.listener.ry : null;
  }

  // Facing the front of the room: from now on, turns are measured from this rotation
  setForward() {
    if (this.ry !== null) this.forwardRy = this.ry;
  }

  // How far the listener is turned from forward, -180 to 180 degrees, right is positive.
  // The raw difference can be anything (350 and -350 both mean turned 10 degrees), so it is folded into -180 to 180:
  //   % 360   within one turn, but JavaScript keeps the sign, so -359 to 359
  //   + 540   that is + 360 to make it positive, and + 180 to cancel the - 180 at the end
  //   % 360   0 to 359
  //   - 180   -180 to 179
  // e.g. 350 -> 350 -> 890 -> 170 -> -10 (turned left 10)
  turnDegrees() {
    if (this.ry === null || this.forwardRy === null) return 0;  // no rotation yet: assume facing forward
    return ((RY_SIGN * (this.ry - this.forwardRy)) % 360 + 540) % 360 - 180;
  }

  // Where a position on the floor ({ x, z } in metres) is from where the listener faces, in degrees:
  // right positive, left negative, ahead 0, behind 180 or -180. null without a listener or a position.
  // Both directions are measured from the front of the room, so forward must be set facing the front.
  angleTo(position) {
    if (!this.listener || !position) return null;

    const towards = Math.atan2(position.x - this.listener.x, -(position.z - this.listener.z)) * 180 / Math.PI;
    return ((towards - this.turnDegrees()) % 360 + 540) % 360 - 180;
  }

  distanceTo(position) {
    if (!this.listener || !position) return null;
    return Math.hypot(position.x - this.listener.x, position.z - this.listener.z);
  }

  // A sound source in the latest scene by its id, e.g. 'target', or null
  findSource(id) {
    return (this.scene && this.scene.sources.find((src) => src.id === id)) || null;
  }

  closestTracker() {
    if (!this.listener || !this.scene || !this.scene.trackers) return null;

    let closest = null;
    let closestDistance = Infinity;
    for (const t of this.scene.trackers) {
      if (t.id === this.listenerId) continue;
      const distance = this.distanceTo(t);
      if (distance < closestDistance) {
        closest = t;
        closestDistance = distance;
      }
    }
    return closest;
  }

  findListener() {
    const trackers = (this.scene && this.scene.trackers) || [];
    this.listener = (this.listenerId && trackers.find((t) => t.id === this.listenerId)) || null;

    // If the tracker had no rotation yet when it was chosen, its first rotation is forward
    if (this.forwardRy === null) this.setForward();
  }
}
