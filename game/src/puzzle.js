// The puzzle itself: one ring, eight star motes, each with a home slot.
// Turning the ring carries the motes with it; a mote comes home when the ring
// is turned so the mote rests on its slot while the ring is moving slowly, and
// then it locks there with a soft chime. Nothing is timed, nothing is scored,
// nothing can fail: the only thing that changes is how dim and quiet it gets.

import { BREATH, DIM, RING, SCATTER, SLOTS, TURN } from './config.js';
import { angleDistance, clamp, lerp, mulberry32, range, wrapDeg } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_DONE = 'done';

export class Puzzle {
  constructor(seed) {
    this.seed = seed;
    this.rand = mulberry32(seed);
    this.angle = 0; // the ring's rotation, degrees
    this.velocity = 0; // degrees per second, damped every step
    this.phase = PHASE_TITLE;
    this.breathTime = 0; // seconds into the breathing cue
    this.settled = 0;
    this.elapsed = 0;
    this.motes = [];
    for (let i = 0; i < SLOTS; i += 1) {
      const home = (i * 360) / SLOTS;
      let offset = range(this.rand, -SCATTER.max, SCATTER.max);
      if (Math.abs(offset) < SCATTER.min) offset = offset < 0 ? -SCATTER.min : SCATTER.min;
      this.motes.push({ home, offset, settled: false, settleTime: 0 });
    }
    // The sky: ninety stars, placed once, twinkling on their own slow clocks.
    this.stars = [];
    for (let i = 0; i < 90; i += 1) {
      this.stars.push({
        x: this.rand() * 1280,
        y: this.rand() * 700,
        r: range(this.rand, 0.6, 2.0),
        twinkle: range(this.rand, 0.1, 0.5),
        phase: range(this.rand, 0, Math.PI * 2),
      });
    }
  }

  /** A mote's angle on the screen: its offset carried by the ring, or its home once settled. */
  moteAngle(mote) {
    return mote.settled ? mote.home : wrapDeg(this.angle + mote.offset);
  }

  get progress() {
    return this.settled / SLOTS;
  }

  /** How bright the scene is right now: 1 at the start, dimming as stars come home. */
  get brightness() {
    if (this.phase === PHASE_BREATHE || this.phase === PHASE_DONE) return DIM.breathingEnd;
    return lerp(DIM.brightnessStart, DIM.brightnessEnd, this.progress);
  }

  /** How loud the night is: the same slow fall as the light. */
  get volume() {
    return lerp(DIM.volumeStart, DIM.volumeEnd, this.progress);
  }

  /** The breath the cue is on (0-based) and where inside it, in seconds. */
  get breath() {
    const cycle = BREATH.inhale + BREATH.hold + BREATH.exhale;
    const index = Math.floor(this.breathTime / cycle);
    const within = this.breathTime - index * cycle;
    let stage = 'in';
    let stageT = within;
    if (within >= BREATH.inhale + BREATH.hold) {
      stage = 'out';
      stageT = within - BREATH.inhale - BREATH.hold;
    } else if (within >= BREATH.inhale) {
      stage = 'hold';
      stageT = within - BREATH.inhale;
    }
    return { index, stage, stageT, cycle };
  }

  get breathDone() {
    return this.breathTime >= BREATH.breaths * (BREATH.inhale + BREATH.hold + BREATH.exhale);
  }

  begin() {
    if (this.phase === PHASE_TITLE) this.phase = PHASE_PLAY;
  }

  restart() {
    const fresh = new Puzzle(this.seed + 1);
    this.angle = fresh.angle;
    this.velocity = fresh.velocity;
    this.phase = PHASE_PLAY;
    this.breathTime = 0;
    this.settled = 0;
    this.elapsed = 0;
    this.motes = fresh.motes;
    this.stars = fresh.stars;
    this.seed = fresh.seed;
  }

  /**
   * Step the puzzle by `dt` seconds. `turn` is the player's turning command in
   * degrees per second (from a drag or the arrow keys); `onSettle` is called
   * once per mote that comes home. The ring also drifts on its own, slowly.
   */
  update(dt, turn, onSettle) {
    this.elapsed += dt;
    if (this.phase === PHASE_BREATHE) {
      this.breathTime += dt;
      if (this.breathDone) this.phase = PHASE_DONE;
      return;
    }
    if (this.phase !== PHASE_PLAY) return;
    const target = clamp(turn + TURN.drift, -TURN.maxDragSpeed, TURN.maxDragSpeed);
    this.velocity += (target - this.velocity) * Math.min(1, TURN.damping * dt);
    this.angle = wrapDeg(this.angle + this.velocity * dt);
    for (const mote of this.motes) {
      if (mote.settled) continue;
      const gap = angleDistance(this.moteAngle(mote), mote.home);
      if (gap <= TURN.settleWindowDeg && Math.abs(this.velocity) <= TURN.settleSpeed) {
        mote.settled = true;
        mote.settleTime = this.elapsed;
        this.settled += 1;
        if (onSettle) onSettle(mote);
        if (this.settled === SLOTS) {
          this.phase = PHASE_BREATHE;
          this.breathTime = 0;
        }
      }
    }
  }

  /** The unsettled mote nearest its home, for a faint guiding glow. */
  nearestMote() {
    let best = null;
    let bestGap = Infinity;
    for (const mote of this.motes) {
      if (mote.settled) continue;
      const gap = angleDistance(this.moteAngle(mote), mote.home);
      if (gap < bestGap) {
        bestGap = gap;
        best = mote;
      }
    }
    return best;
  }

  /** Words for how many stars are home, spoken softly, never as a score. */
  progressWords() {
    const names = ['no stars', 'one star', 'two stars', 'three stars', 'four stars', 'five stars', 'six stars', 'seven stars', 'all eight stars'];
    return `${names[this.settled]} home`;
  }
}
