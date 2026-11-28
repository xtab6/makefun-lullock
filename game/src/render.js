// Everything the player sees, drawn on one canvas. The palette stays soft and
// low-contrast on purpose: nothing flashes, nothing startles. As stars come
// home the renderer lays a night veil over the scene, so the dimming is one
// smooth fall from the bright opening to the dark breathing cue.

import { BREATH, FIELD, FONT, PALETTE, RING, UI_FONT } from './config.js';
import { PHASE_BREATHE, PHASE_DONE, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';
import { lerp } from './random.js';

function rad(deg) {
  return ((deg - 90) * Math.PI) / 180;
}

function pointOnRing(angleDeg, radius) {
  return {
    x: RING.cx + radius * Math.cos(rad(angleDeg)),
    y: RING.cy + radius * Math.sin(rad(angleDeg)),
  };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    this.ox = (this.canvas.width - FIELD.width * this.scale) / 2;
    this.oy = (this.canvas.height - FIELD.height * this.scale) / 2;
  }

  draw(puzzle, now) {
    const ctx = this.ctx;
    const b = puzzle.brightness;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    this._sky(ctx, puzzle, now, b);
    this._moon(ctx, b);
    this._ring(ctx, puzzle, b);
    this._motes(ctx, puzzle, now, b);
    if (puzzle.phase === PHASE_TITLE || puzzle.phase === PHASE_PLAY) this._centre(ctx, puzzle, b);
    this._veil(ctx, b);
    if (puzzle.phase === PHASE_TITLE) this._title(ctx, puzzle, b);
    else if (puzzle.phase === PHASE_BREATHE) this._breathe(ctx, puzzle, b);
    else if (puzzle.phase === PHASE_DONE) this._done(ctx, puzzle, b);
    else if (puzzle.phase === PHASE_PLAY) this._hint(ctx, puzzle, b);
  }

  _sky(ctx, puzzle, now, b) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of puzzle.stars) {
      const tw = 0.55 + 0.45 * Math.sin(now * star.twinkle + star.phase);
      ctx.globalAlpha = 0.75 * tw * b;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _moon(ctx, b) {
    const x = 1120;
    const y = 92;
    const glow = ctx.createRadialGradient(x, y, 8, x, y, 90);
    glow.addColorStop(0, `rgba(244, 234, 210, ${0.5 * b})`);
    glow.addColorStop(1, 'rgba(244, 234, 210, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.95 * b;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.skyTop;
    ctx.beginPath();
    ctx.arc(x + 15, y - 8, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  _ring(ctx, puzzle, b) {
    ctx.save();
    ctx.globalAlpha = 0.9 * b + 0.1;
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(RING.cx, RING.cy, RING.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.ringDim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(RING.cx, RING.cy, RING.radius - 26, 0, Math.PI * 2);
    ctx.stroke();
    // The eight home slots: faint crescent notches on the ring.
    for (let i = 0; i < 8; i += 1) {
      const home = (i * 360) / 8;
      const p = pointOnRing(home, RING.radius);
      ctx.strokeStyle = PALETTE.slot;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Tick marks, one per ten degrees, so the turning is visible.
    for (let deg = 0; deg < 360; deg += 10) {
      const a = rad(deg);
      const r1 = RING.radius + 10;
      const r2 = RING.radius + (deg % 90 === 0 ? 24 : 16);
      ctx.strokeStyle = PALETTE.ringDim;
      ctx.lineWidth = deg % 90 === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(RING.cx + r1 * Math.cos(a), RING.cy + r1 * Math.sin(a));
      ctx.lineTo(RING.cx + r2 * Math.cos(a), RING.cy + r2 * Math.sin(a));
      ctx.stroke();
    }
    // A small pointer at the top, so the player can see the ring turn.
    const top = pointOnRing(0, RING.radius + 34);
    ctx.fillStyle = PALETTE.mote;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - 10);
    ctx.lineTo(top.x - 7, top.y + 6);
    ctx.lineTo(top.x + 7, top.y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _motes(ctx, puzzle, now, b) {
    const nearest = puzzle.nearestMote();
    for (const mote of puzzle.motes) {
      const angle = puzzle.moteAngle(mote);
      const p = pointOnRing(angle, RING.radius);
      const isNear = mote === nearest && !mote.settled;
      const pulse = 0.85 + 0.15 * Math.sin(now * 0.8 + mote.home);
      const glowR = mote.settled ? 34 : isNear ? 30 * pulse : 24 * pulse;
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, glowR);
      glow.addColorStop(0, `rgba(255, 223, 158, ${mote.settled ? 0.85 : 0.55})`);
      glow.addColorStop(1, 'rgba(255, 223, 158, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();
      if (mote.settled) {
        // A settled star rests as a small crescent moon.
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = PALETTE.moteSettled;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.skyBottom;
        ctx.beginPath();
        ctx.arc(p.x + 5, p.y - 3, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = 0.95 * b + 0.05;
        ctx.fillStyle = PALETTE.mote;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isNear ? 11 : 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(p.x - 3, p.y - 3, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  _centre(ctx, puzzle, b) {
    ctx.save();
    ctx.globalAlpha = 0.85 * b + 0.15;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(RING.cx, RING.cy - 18, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.skyBottom;
    ctx.beginPath();
    ctx.arc(RING.cx + 13, RING.cy - 26, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(puzzle.progressWords(), RING.cx, RING.cy + 58);
    ctx.restore();
  }

  _veil(ctx, b) {
    // The night itself, deepening: one veil, its depth the only thing that moves.
    ctx.fillStyle = PALETTE.veil;
    ctx.globalAlpha = (1 - b) * 0.82;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.globalAlpha = 1;
  }

  _title(ctx, puzzle, b) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.globalAlpha = 0.96;
    ctx.font = `64px ${FONT}`;
    ctx.fillText('Lullock', FIELD.width / 2, 106);
    ctx.font = `italic 22px ${FONT}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 138);
    ctx.font = `17px ${UI_FONT}`;
    ctx.globalAlpha = 0.75;
    ctx.fillText('Drag the ring to turn it, or use the arrow keys. Turn each star onto its slot,', FIELD.width / 2, 648);
    ctx.fillText('and the night grows dimmer and quieter until it is time to breathe.', FIELD.width / 2, 672);
    ctx.font = `20px ${UI_FONT}`;
    ctx.globalAlpha = 0.95;
    ctx.fillText('Click anywhere, or press Enter, to begin', FIELD.width / 2, 706 - 6);
    ctx.restore();
  }

  _hint(ctx, puzzle, b) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.globalAlpha = 0.7;
    ctx.font = `15px ${UI_FONT}`;
    ctx.fillText('drag the ring · ← → turn it · no hurry', FIELD.width / 2, 700);
    ctx.restore();
  }

  _breathe(ctx, puzzle, b) {
    const breath = puzzle.breath;
    let radius = 90;
    let word = 'breathe in…';
    if (breath.stage === 'in') {
      radius = lerp(90, 150, breath.stageT / BREATH.inhale);
      word = 'breathe in…';
    } else if (breath.stage === 'hold') {
      radius = 150;
      word = 'hold…';
    } else {
      radius = lerp(150, 90, breath.stageT / BREATH.exhale);
      word = 'breathe out…';
    }
    ctx.save();
    ctx.textAlign = 'center';
    const glow = ctx.createRadialGradient(RING.cx, RING.cy, 10, RING.cx, RING.cy, radius + 40);
    glow.addColorStop(0, 'rgba(255, 223, 158, 0.28)');
    glow.addColorStop(1, 'rgba(255, 223, 158, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(RING.cx, RING.cy, radius + 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.halo;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(RING.cx, RING.cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 34px ${FONT}`;
    ctx.fillText(word, RING.cx, RING.cy + 12);
    ctx.font = `16px ${UI_FONT}`;
    ctx.globalAlpha = 0.7;
    ctx.fillText(`breath ${breath.index + 1} of ${BREATH.breaths}`, RING.cx, RING.cy + 196);
    ctx.restore();
  }

  _done(ctx, puzzle, b) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.globalAlpha = 0.95;
    ctx.font = `italic 44px ${FONT}`;
    ctx.fillText('Sleep well.', FIELD.width / 2, RING.cy - 8);
    ctx.font = `18px ${UI_FONT}`;
    ctx.globalAlpha = 0.75;
    ctx.fillText('The stars are home and the night is quiet.', FIELD.width / 2, RING.cy + 32);
    ctx.fillText('Click, or press Enter, to begin again.', FIELD.width / 2, RING.cy + 62);
    ctx.restore();
  }
}
