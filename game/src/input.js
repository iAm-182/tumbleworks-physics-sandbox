// TUMBLEWORKS — mouse and keyboard input.
// One clear job: turn pointer drags into tool actions (place, grab, erase)
// and keys into tool switches, while the game owns what those actions do.
import { TOOLS } from './config.js';

export class InputHandler {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.tool = 'grab';
    this.dragging = false;
    this.dragStart = null;
    this.grabbed = null;          // particle currently held by the mouse
    this.grabOffset = { x: 0, y: 0 };
    this.mouse = { x: 0, y: 0, down: false };

    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointerleave', () => { this.mouse.down = false; });
    window.addEventListener('keydown', (e) => this.onKey(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  toWorld(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (1280 / rect.width),
      y: (e.clientY - rect.top) * (800 / rect.height),
    };
  }

  setTool(id) {
    this.tool = id;
    this.game.preview = null;
    document.querySelectorAll('.tool-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.tool === id));
    const tool = TOOLS.find((t) => t.id === id);
    if (tool) this.game.challenge.say(`${tool.label} — ${tool.hint}`, 2200);
  }

  onDown(e) {
    const p = this.toWorld(e);
    this.mouse = { x: p.x, y: p.y, down: true };
    this.game.sounds.ensure();
    if (this.tool === 'grab') {
      const part = this.game.partAt(p.x, p.y);
      if (part) {
        // Grab the nearest particle of the part and drag the whole part by it.
        let best = null, bestD = 1e9;
        for (const pt of part.particles) {
          const d = Math.hypot(pt.x - p.x, pt.y - p.y);
          if (d < bestD) { bestD = d; best = pt; }
        }
        if (best) {
          this.grabbed = best;
          best.grabbed = true;
          this.grabOffset = { x: best.x - p.x, y: best.y - p.y };
          this.game.sounds.pop();
        }
      }
      return;
    }
    if (this.tool === 'erase') {
      const part = this.game.partAt(p.x, p.y);
      if (part && !part.protected) {
        this.game.removePart(part);
        this.game.sounds.pop();
      }
      return;
    }
    this.dragging = true;
    this.dragStart = p;
    if (this.tool === 'ball' || this.tool === 'crate' || this.tool === 'wheel' || this.tool === 'wreck') {
      this.game.preview = { kind: this.tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    }
  }

  onMove(e) {
    const p = this.toWorld(e);
    this.mouse = { x: p.x, y: p.y, down: this.mouse.down };
    if (this.grabbed) {
      this.grabbed.x = p.x + this.grabOffset.x;
      this.grabbed.y = p.y + this.grabOffset.y;
      this.grabbed.px = this.grabbed.x;
      this.grabbed.py = this.grabbed.y;
      return;
    }
    if (this.dragging && this.dragStart) {
      this.game.preview = {
        kind: this.tool,
        x1: this.dragStart.x, y1: this.dragStart.y,
        x2: p.x, y2: p.y,
      };
    }
  }

  onUp(e) {
    const p = this.toWorld(e);
    this.mouse.down = false;
    if (this.grabbed) {
      this.grabbed.grabbed = false;
      this.grabbed = null;
      return;
    }
    if (!this.dragging || !this.dragStart) return;
    this.dragging = false;
    const s = this.dragStart;
    this.game.preview = null;
    this.game.placeTool(this.tool, s.x, s.y, p.x, p.y);
    this.dragStart = null;
  }

  onKey(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) { this.setTool(tool.id); return; }
    switch (e.key) {
      case ' ': e.preventDefault(); this.game.togglePause(); break;
      case 'c': case 'C': this.game.clearPlayerParts(); break;
      case 'r': case 'R': this.game.challenge.setChallenge(this.game.challenge.id); break;
      case 'm': case 'M': this.game.toggleSound(); break;
    }
  }
}
