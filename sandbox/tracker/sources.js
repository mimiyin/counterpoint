// socket.io is loaded here, not at the top of the file, so importing this module works without the socket server
export async function connectSocket(store, port = 8001) {
  const { io } = await import('/socket.io/socket.io.esm.min.js');
  const socket = io(location.protocol + '//' + location.hostname + ':' + port);
  
  socket.on('connect', () => {
    console.log("Tracker connected: ", socket.id);
  });

  socket.on('disconnect', () => {
    console.log("Tracker disconnected: ", socket.id);
  });

  socket.on('trackers', (message) => store.update(message));
  return socket;
}

export function connectFake(store, getTrackers, rate = 60) {
  const timer = setInterval(() => {
    store.update({ ts: Date.now() / 1000, trackers: getTrackers() });
  }, 1000 / rate);

  return () => clearInterval(timer);
}

export function fakeRoomTracker(getCanvasPos, id = 'fake1') {
  const metresPerPixel = 0.002;
  const jitter = () => (Math.random() * 2 - 1) * 0.0003;

  return function () {
    const pos = getCanvasPos();

    return [{
      id: id,
      x: pos.x * metresPerPixel + jitter(),
      y: 0.03 + jitter(),
      z: pos.y * metresPerPixel + jitter(),
    }];
  };
}

// Key sets for keyboardRoomTracker. Values are event.code, the physical key, so they work with caps lock,
// shift and other keyboard layouts.
export const WASD_KEYS = { left: 'KeyA', right: 'KeyD', forward: 'KeyW', back: 'KeyS', turnLeft: 'KeyQ', turnRight: 'KeyE' };
export const IJKL_KEYS = { left: 'KeyJ', right: 'KeyL', forward: 'KeyI', back: 'KeyK', turnLeft: 'KeyU', turnRight: 'KeyO' };

// A fake tracker moved and turned with the keyboard, in tracker units.
// Hold a key to move it: left and right change x, forward and back change z. Turn left and turn right change ry.
// speed: tracker units per second
// options.keys: which keys do what (WASD_KEYS: W A S D to move, Q E to turn)
// options.start: where it starts on the floor, { x, z } in tracker units
// options.turnSpeed: degrees per second
// With identityTransformer, tracker units are canvas pixels: x across, z down, speed in pixels per second.
export function keyboardRoomTracker(speed = 0.5, id = 'fake1', { keys = WASD_KEYS, start = { x: 0, z: 0 }, turnSpeed = 90 } = {}) {
  const pos = { x: start.x, z: start.z, ry: 0 };
  const moves = {
    [keys.left]: [-1, 0, 0],
    [keys.right]: [1, 0, 0],
    [keys.forward]: [0, -1, 0],
    [keys.back]: [0, 1, 0],
    [keys.turnLeft]: [0, 0, 1],    // turning left raises ry (y up, right-handed); check against a real tracker
    [keys.turnRight]: [0, 0, -1],
  };
  const held = new Set();

  window.addEventListener('keydown', (event) => {
    if (event.code in moves) held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear()); // a key released in another window is never seen

  let last = performance.now();

  return function () {
    const now = performance.now();
    const seconds = (now - last) / 1000;
    last = now;

    for (const key of held) {
      pos.x += moves[key][0] * speed * seconds;
      pos.z += moves[key][1] * speed * seconds;
      pos.ry += moves[key][2] * turnSpeed * seconds;
    }
    pos.ry = ((pos.ry + 180) % 360 + 360) % 360 - 180;  // keep it in -180 to 180 like a real tracker

    // rx and rz are sent too: Tracker only averages rotation when all three are present
    return [{ id: id, x: pos.x, y: 0, z: pos.z, rx: 0, ry: pos.ry, rz: 0 }];
  };
}
