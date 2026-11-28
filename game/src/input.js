// Pointer and keyboard input, kept deliberately slow: a drag turns the ring
// one-to-one but the puzzle caps how fast it may spin, and the arrow keys turn
// it at a gentle fixed pace. There is no fast input in this game.

import { RING, TURN } from './config.js';
import { clamp, wrapDeg } from './random.js';

export class Input {
  constructor(canvas, onBegin) {
    this.canvas = canvas;
    this.onBegin = onBegin;
    this.dragging = false;
    this.lastAngle = 0;
    this.turn = 0; // degrees per second the player is asking for, this frame
    this.left = false;
    this.right = false;
    this._bind();
  }

  _pointerAngle(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    const lx = (x - ox) / scale;
    const ly = (y - oy) / scale;
    return (Math.atan2(ly - RING.cy, lx - RING.cx) * 180) / Math.PI + 90;
  }

  _bind() {
    this.canvas.addEventListener('pointerdown', (event) => {
      this.onBegin();
      this.dragging = true;
      this.lastAngle = this._pointerAngle(event);
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      const angle = this._pointerAngle(event);
      const delta = wrapDeg(angle - this.lastAngle);
      this.lastAngle = angle;
      // A drag's turn is its angle change per frame, capped so a flick can
      // never spin the ring fast.
      this.turn = clamp(delta * 60, -TURN.maxDragSpeed, TURN.maxDragSpeed);
    });
    const endDrag = () => {
      this.dragging = false;
      this.turn = 0;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        this.left = true;
        this.onBegin();
        event.preventDefault();
      } else if (event.key === 'ArrowRight') {
        this.right = true;
        this.onBegin();
        event.preventDefault();
      } else if (event.key === 'Enter' || event.key === ' ') {
        this.onBegin();
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      if (event.key === 'ArrowLeft') this.left = false;
      if (event.key === 'ArrowRight') this.right = false;
    });
  }

  /** The turn to feed the puzzle this frame, in degrees per second. */
  readTurn() {
    if (this.dragging) return this.turn;
    if (this.left && !this.right) return -TURN.keySpeed;
    if (this.right && !this.left) return TURN.keySpeed;
    return 0;
  }

  /** A drag's turn decays the moment the pointer stops moving. */
  endFrame() {
    if (!this.dragging) this.turn = 0;
  }
}
