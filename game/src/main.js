// Lullock's entry point: one slow rotating puzzle that dims and quiets as its
// stars come home, then ends on a short breathing cue. Played live in the
// browser, or rendered as one deterministic frame per ?shot= for screenshots.

import { NightAudio } from './audio.js';
import { STEP } from './config.js';
import { Input } from './input.js';
import { PHASE_DONE, PHASE_TITLE, Puzzle } from './puzzle.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') ?? 1);
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = new Renderer(canvas);
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

if (shot) {
  // A screenshot scene: one frame, no loop, no sound, the same every time.
  const puzzle = stageShot(shot, seed);
  renderer.draw(puzzle, 10);
  document.title = `Lullock — ${shot}`;
  if (status) status.textContent = `Lullock screenshot scene: ${shot}.`;
} else {
  const audio = new NightAudio();
  const puzzle = new Puzzle((Date.now() % 2147483646) + 1);
  let announced = '';
  const announce = (text) => {
    if (text !== announced && status) {
      announced = text;
      status.textContent = text;
    }
  };
  const input = new Input(canvas, () => {
    if (puzzle.phase === PHASE_TITLE) {
      puzzle.begin();
      audio.begin();
      announce('Lullock: the puzzle has begun. Turn the ring slowly.');
    } else if (puzzle.phase === PHASE_DONE) {
      puzzle.restart();
      announce('Lullock: a new night begins. Turn the ring slowly.');
    } else {
      audio.begin();
    }
  });
  let last = performance.now();
  let acc = 0;
  let now = 0;
  let lastVolume = puzzle.volume;
  renderer.draw(puzzle, 0);
  announce('Lullock: one slow puzzle to dim you to sleep. Click or press Enter to begin.');
  const frame = (t) => {
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    acc += dt;
    while (acc >= STEP) {
      puzzle.update(STEP, input.readTurn(), () => audio.chime());
      input.endFrame();
      if (puzzle.volume !== lastVolume) {
        lastVolume = puzzle.volume;
        audio.setLevel(puzzle.volume);
      }
      if (puzzle.phase === 'breathe') announce('Lullock: all eight stars are home. Breathe in, hold, breathe out.');
      else if (puzzle.phase === 'done') announce('Lullock: sleep well.');
      acc -= STEP;
      now += STEP;
    }
    renderer.draw(puzzle, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
