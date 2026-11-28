// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh puzzle for a fixed script of gentle turns, so the
// frame is what a short session really looks like and the same seed always
// gives the same frame. No wall clock, no randomness beyond the seed.

import { STEP } from './config.js';
import { PHASE_BREATHE, PHASE_PLAY, PHASE_TITLE, Puzzle } from './puzzle.js';
import { clamp, wrapDeg } from './random.js';

/** Steer the ring toward the nearest unsettled mote's home, slowly, the way a
 *  calm player would: ease off as it nears, so the mote can settle. */
function steer(puzzle) {
  const mote = puzzle.nearestMote();
  if (!mote) return 0;
  const target = wrapDeg(mote.home - mote.offset);
  const gap = wrapDeg(target - puzzle.angle);
  return clamp(gap * 1.4, -24, 24);
}

/**
 * Set `puzzle` to the named scene (start, play or end; any other name is start)
 * and return the phase to draw. The puzzle is stepped with the fixed step, so
 * the scene is identical on every machine.
 */
export function stageShot(name, seed) {
  const puzzle = new Puzzle(seed);
  if (name !== 'play' && name !== 'end') {
    puzzle.phase = PHASE_TITLE;
    return puzzle;
  }
  puzzle.phase = PHASE_PLAY;
  const want = name === 'end' ? 8 : 4;
  const maxSteps = 60 * 600; // ten unhurried minutes of simulated play, at most
  for (let step = 0; step < maxSteps && puzzle.settled < want; step += 1) {
    puzzle.update(STEP, steer(puzzle), null);
    if (puzzle.phase === PHASE_BREATHE) break;
  }
  if (name === 'end') {
    // Midway through the first slow breath in, the circle half grown.
    puzzle.phase = PHASE_BREATHE;
    puzzle.breathTime = 2;
  } else {
    puzzle.phase = PHASE_PLAY;
  }
  return puzzle;
}
