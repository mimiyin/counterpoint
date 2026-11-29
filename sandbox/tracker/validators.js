// The agreed format of tracker data: {ts, trackers: [{id, x, y, z, rx?, ry?, rz?, ...}, ...]}
// rx, ry, rz are optional rotations in degrees, in any 360-wide range (e.g. -180 to 180, or TouchDesigner's -270 to 90).
// Tracker compares angles the short way round with a period of 360, so they must be degrees, never radians.

// A message needs a list of tracker entries, and every entry must be valid
export function isValidMessage(message) {
  return message != null
    && Array.isArray(message.trackers)
    && message.trackers.every(isValidTracker);
}

export function isValidTracker(raw) {
  return raw != null
    && typeof raw.id === 'string'
    && Number.isFinite(raw.x) && Number.isFinite(raw.y) && Number.isFinite(raw.z)
    && isValidRotation(raw.rx) && isValidRotation(raw.ry) && isValidRotation(raw.rz);
}

// A rotation may be left out, but when it is sent it must be a finite number
function isValidRotation(angle) {
  return angle === undefined || Number.isFinite(angle);
}

export function isValidPosition(pos) {
  return pos != null
    && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z);
}
