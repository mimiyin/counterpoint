// Keeps the screen from dimming or sleeping while a sketch is open.
// Usage: import { keepScreenOn } from '../utils/wake_lock.js';
// Call keepScreenOn() from a tap. It resolves to null when the screen will stay on,
// or to the reason it may still sleep, which a sketch can show on screen.

let wakeLock = null;

export async function keepScreenOn() {
  if (wakeLock) return null;
  if (!('wakeLock' in navigator)) {
    return window.isSecureContext ? 'Screen may sleep: no wake lock in this browser' : 'Screen may sleep: needs HTTPS';
  }

  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
    return null;
  } catch (err) {
    console.warn('Screen wake lock refused:', err.message);
    return 'Screen may sleep: ' + err.message;
  }
}

// The browser releases the wake lock when the page is hidden; take it again when the page comes back
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') keepScreenOn();
});
