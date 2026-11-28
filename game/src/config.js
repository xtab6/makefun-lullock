// Lullock tuning: every number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ring's eight slots, one per star mote. */
export const SLOTS = 8;
export const RING = { cx: 640, cy: 375, radius: 225, slotArc: 0.16 };

/** How the ring turns: drag is 1:1 but damped, keys turn gently, and the ring
 *  drifts on its own at a pace a tired hand can follow. Degrees per second. */
export const TURN = {
  drift: 2.0,
  keySpeed: 26,
  maxDragSpeed: 90,
  damping: 6.0,
  settleSpeed: 20,
  settleWindowDeg: 5,
};

/** A mote's scatter at the start of a session: how far, in degrees, it may sit
 *  from its home slot. Never inside the settle window, so nothing starts settled. */
export const SCATTER = { min: 12, max: 38 };

/** Dimming and quieting as the stars come home: brightness and master volume
 *  fall smoothly with progress, never in a jump. */
export const DIM = {
  brightnessStart: 1.0,
  brightnessEnd: 0.38,
  breathingEnd: 0.3,
  volumeStart: 0.5,
  volumeEnd: 0.06,
};

/** The closing breathing cue: inhale, hold, exhale, in seconds; three slow breaths. */
export const BREATH = { inhale: 4, hold: 2, exhale: 6, breaths: 3 };

export const PALETTE = {
  skyTop: '#232c52',
  skyBottom: '#0a0e20',
  star: '#dfe6ff',
  moon: '#f4ead2',
  ring: '#8b93b8',
  ringDim: '#565e80',
  slot: '#3d4568',
  mote: '#ffd98a',
  moteSettled: '#ffe9b8',
  halo: '#ffdf9e',
  text: '#e8ecf7',
  muted: '#9aa3c2',
  veil: '#05070f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
