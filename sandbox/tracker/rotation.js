// Turning, from a tracker's ry. Shared by the controller (spatial_audio_experiment) and the phones (spatial_audio_client),
// so both draw and hear the same turn.

// Which way ry grows when the person turns right: -1 if turning left raises ry (y up, right-handed), 1 if not.
// Check once with a real tracker: face the front, set forward, turn right, and the turn should go up.
export const RY_SIGN = -1;

// How far a tracker is turned from forward, -180 to 180 degrees, right is positive.
// ry, forwardRy: the tracker's ry now, and when forward was set, in degrees.
// The raw difference can be anything (350 and -350 both mean turned 10 degrees), so it is folded into -180 to 180:
//   % 360   within one turn, but JavaScript keeps the sign, so -359 to 359
//   + 540   that is + 360 to make it positive, and + 180 to cancel the - 180 at the end
//   % 360   0 to 359
//   - 180   -180 to 179
// e.g. 350 -> 350 -> 890 -> 170 -> -10 (turned left 10)
export function turnFrom(ry, forwardRy) {
  return ((RY_SIGN * (ry - forwardRy)) % 360 + 540) % 360 - 180;
}
