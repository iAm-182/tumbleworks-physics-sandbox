// TUMBLEWORKS — game orchestration.
// One clear job: own the world, the loop, the HUD wiring and the screenshot
// autopilot; every other file does one piece of it.
import { World } from './physics.js';
import { Renderer } from './render.js';
import { InputHandler } from './input.js';
import { SoundBank } from './audio.js';
import { ChallengeManager } from './challenges.js';
import { spawnBeam, spawnBall, spawnCrate, spawnWheel, spawnRope, spawnSpring, spawnWrecker, buildTruss, removePart } from './parts.js';
import { WORLD, TOOLS, CHALLENGES } from './config.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');           // '1'..'4' in screenshot mode, else null

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.world = new World();
    this.parts = [];
    this.renderer = new Renderer(this.canvas);
    this.input = new InputHandler(this, this.canvas);
    this.sounds = new SoundBank();
    this.challenge = new ChallengeManager(this);
    this.debris = [];
    this.preview = null;
    this.paused = false;
    this.cartSent = false;
    this.frame = 0;
    this.lastTime = performance.now();
    this.shotDone = false;

    this.world.onBreak = (c, x, y) => {
      this.sounds.snap();
      this.challenge.onBreak();
      this.spawnDebris(x, y, c.kind === 'steel' ? '#7d8aa0' : '#b5773a');
      this.renderer.shake = Math.min(14, this.renderer.shake + 5);
    };
    this.world.onImpact = (x, y, speed) => {
      this.sounds.thud(speed);
      if (speed > 14) this.renderer.shake = Math.min(10, this.renderer.shake + 2);
    };
    this.buildHud();
    this.fitCanvas();
    window.addEventListener('resize', () => this.fitCanvas());
    this.challenge.setChallenge('tower');
    if (SHOT) this.armShot(SHOT);
    requestAnimationFrame((t) => this.loop(t));
  }

  fitCanvas() {
    const bar = document.getElementById('topbar').offsetHeight + document.getElementById('toolbar').offsetHeight;
    this.renderer.resize(window.innerWidth, window.innerHeight - bar);
  }

  // --- world management ---------------------------------------------------
  clearWorld() {
    this.world = new World();
    this.world.onBreak = this.onBreakHandler();
    this.world.onImpact = this.onImpactHandler();
    this.parts = [];
    this.debris = [];
    this.cartSent = false;
    const gy = WORLD.height - 60;
    if (this.challenge.id === 'bridge') {
      this.world.ground = [
        { x1: 0, y1: gy, x2: 560, y2: gy },
        { x1: 720, y1: gy, x2: 1280, y2: gy },
      ];
    } else {
      this.world.ground = [{ x1: -40, y1: gy, x2: WORLD.width + 40, y2: gy }];
    }
  }

  onBreakHandler() {
    return (c, x, y) => {
      this.sounds.snap();
      this.challenge.onBreak();
      this.spawnDebris(x, y, c.kind === 'steel' ? '#7d8aa0' : '#b5773a');
      this.renderer.shake = Math.min(14, this.renderer.shake + 5);
    };
  }

  onImpactHandler() {
    return (x, y, speed) => {
      this.sounds.thud(speed);
      if (speed > 14) this.renderer.shake = Math.min(10, this.renderer.shake + 2);
    };
  }

  markProtected() { for (const p of this.parts) p.protected = true; }

  clearPlayerParts() {
    for (const part of [...this.parts]) if (!part.protected) this.removePart(part);
    this.challenge.say('Cleared your builds — the challenge stays put.');
  }

  removePart(part) { removePart(this.world, this.parts, part); }

  partAt(x, y) {
    let best = null, bestD = 30;
    for (const part of this.parts) {
      for (const p of part.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = part; }
      }
    }
    return best;
  }

  towerTopY() {
    let top = WORLD.height;
    for (const p of this.world.particles) {
      if (!p.pinned && p.y < top) top = p.y;
    }
    return top;
  }

  spawnDebris(x, y, color) {
    for (let i = 0; i < 7; i++) {
      this.debris.push({
        x, y,
        vx: (Math.random() - 0.5) * 320, vy: -Math.random() * 260 - 40,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 12,
        size: 5 + Math.random() * 9, color,
        life: 1, maxLife: 1,
      });
    }
  }

  // --- tool placement ------------------------------------------------------
  placeTool(tool, x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    let part = null;
    if (tool === 'plank' || tool === 'beam') {
      if (len < 24) part = spawnBeam(this.world, this.parts, x1 - 45, y1, x1 + 45, y1, tool === 'beam' ? 'steel' : 'wood');
      else part = spawnBeam(this.world, this.parts, x1, y1, x2, y2, tool === 'beam' ? 'steel' : 'wood');
    } else if (tool === 'ball') part = spawnBall(this.world, this.parts, x2, y2, 22);
    else if (tool === 'crate') part = spawnCrate(this.world, this.parts, x2, y2, 52);
    else if (tool === 'wheel') part = spawnWheel(this.world, this.parts, x2, y2, 26);
    else if (tool === 'rope') part = spawnRope(this.world, this.parts, x1, y1, x2, y2);
    else if (tool === 'spring') part = spawnSpring(this.world, this.parts, x1, y1, x2, y2);
    else if (tool === 'wreck') part = spawnWrecker(this.world, this.parts, x2, Math.min(y2, 520));
    if (part) {
      this.sounds.pop();
      if (tool === 'wreck') this.swingWrecker(part);
    }
  }

  swingWrecker(part) {
    // Release the ball swinging: give the chain a sideways shove.
    for (const p of part.particles) {
      if (p === part.ball) { p.px = p.x + 14; }
    }
  }

  togglePause() {
    this.paused = !this.paused;
    document.getElementById('pause-btn').textContent = this.paused ? '▶ Resume' : '⏸ Pause';
  }

  toggleSound() {
    this.sounds.enabled = !this.sounds.enabled;
    document.getElementById('sound-btn').textContent = this.sounds.enabled ? '🔊 Sound' : '🔇 Muted';
  }

  sendCart() {
    if (this.challenge.id !== 'bridge' || !this.challenge.cart || this.cartSent) return;
    this.cartSent = true;
    const cart = this.challenge.cart;
    for (const p of cart.particles) { p.px = p.x - 6; }
    this.sounds.pop();
    this.challenge.say('Cart rolling — hold that bridge together!');
  }

  // --- HUD ------------------------------------------------------------------
  buildHud() {
    const bar = document.getElementById('toolbar');
    for (const t of TOOLS) {
      const b = document.createElement('button');
      b.className = 'tool-btn' + (t.id === 'grab' ? ' active' : '');
      b.dataset.tool = t.id;
      b.innerHTML = `<span class="key">${t.key}</span> ${t.label}`;
      b.title = t.hint;
      b.addEventListener('click', () => this.input.setTool(t.id));
      bar.appendChild(b);
    }
    const challenges = document.getElementById('challenge-tabs');
    for (const c of CHALLENGES) {
      const b = document.createElement('button');
      b.className = 'tab-btn' + (c.id === 'tower' ? ' active' : '');
      b.dataset.challenge = c.id;
      b.textContent = c.name;
      b.title = c.desc;
      b.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((x) => x.classList.toggle('active', x === b));
        this.challenge.setChallenge(c.id);
        this.markProtected();
        document.getElementById('send-cart').style.display = c.id === 'bridge' ? '' : 'none';
      });
      challenges.appendChild(b);
    }
    document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
    document.getElementById('sound-btn').addEventListener('click', () => this.toggleSound());
    document.getElementById('clear-btn').addEventListener('click', () => this.clearPlayerParts());
    document.getElementById('reset-btn').addEventListener('click', () => {
      this.challenge.setChallenge(this.challenge.id);
      this.markProtected();
    });
    document.getElementById('send-cart').addEventListener('click', () => this.sendCart());
    document.getElementById('send-cart').style.display = 'none';
    this.markProtected();
  }

  updateHud() {
    document.getElementById('score').textContent = `Score ${this.challenge.score}`;
    document.getElementById('status-line').textContent = this.challenge.statusLine;
    const msg = document.getElementById('toast');
    if (performance.now() < this.challenge.messageUntil) {
      msg.textContent = this.challenge.message;
      msg.style.opacity = '1';
    } else {
      msg.style.opacity = '0';
    }
    document.getElementById('parts-count').textContent =
      `${this.world.particles.length} points · ${this.world.constraints.length} joints`;
  }

  // --- loop -----------------------------------------------------------------
  loop(t) {
    const dt = Math.min(0.033, (t - this.lastTime) / 1000 || 0.016);
    this.lastTime = t;
    // In shot mode the scene freezes once the target frame is reached, so the
    // screenshot is deterministic no matter when the browser captures it.
    if (!this.paused && !(SHOT && this.shotDone)) {
      this.world.step(dt);
      this.challenge.update();
      for (const d of this.debris) {
        d.vy += 1400 * dt;
        d.x += d.vx * dt; d.y += d.vy * dt;
        d.rot += d.vr * dt;
        d.life -= dt * 1.1;
      }
      this.debris = this.debris.filter((d) => d.life > 0);
    }
    this.renderer.draw(this, dt);
    this.updateHud();
    this.frame++;
    if (SHOT && !this.shotDone) this.shotTick();
    requestAnimationFrame((nt) => this.loop(nt));
  }

  // --- screenshot autopilot ---------------------------------------------------
  // Deterministic staged scenes, driven by the live simulation, so each shot
  // is a real render of the game's own code mid-action.
  armShot(n) {
    this.shotFrames = { '1': 265, '2': 90, '3': 120, '4': 165 }[n] ?? 150;
    if (n === '1') {
      // Cover: the tower, and a wrecking ball swinging in to smash its top.
      // Anchor close enough that the chain (560px) can reach the tower top.
      const w = spawnWrecker(this.world, this.parts, 480, 560);
      if (w) {
        for (const p of w.particles) { if (p === w.ball) { p.x = 480; p.px = 480 + 30; } }
      }
      spawnBall(this.world, this.parts, 880, 180, 20);
      spawnBeam(this.world, this.parts, 980, 300, 1120, 360, 'wood');
    } else if (n === '2') {
      this.challenge.setChallenge('bridge');
      this.markProtected();
      // A steel truss bridge already spanning the gap, cart halfway across.
      buildTruss(this.world, this.parts, 540, 740, 734, 660);
      this.sendCart();
      // Start the cart on the deck itself, mid-span, so the shot catches it
      // rolling across the bridge it was built for.
      const cart = this.challenge.cart;
      if (cart) {
        let cx = 0, cy = 0;
        for (const p of cart.particles) { cx += p.x; cy += p.y; }
        cx /= cart.particles.length; cy /= cart.particles.length;
        for (const p of cart.particles) {
          p.x += 640 - cx; p.y += 690 - cy;
          p.px = p.x - 6; p.py = p.y;
        }
      }
    } else if (n === '3') {
      this.challenge.setChallenge('free');
      this.markProtected();
      // The buggy launched off a plank ramp, mid-flight over a ball pit.
      spawnBeam(this.world, this.parts, 180, 740, 480, 560, 'wood');
      const buggy = this.parts.find((p) => p.kind === 'buggy');
      if (buggy) {
        // Lift the whole buggy into the air at the ramp's lip and throw it.
        let cx = 0, cy = 0;
        for (const p of buggy.particles) { cx += p.x; cy += p.y; }
        cx /= buggy.particles.length; cy /= buggy.particles.length;
        for (const p of buggy.particles) {
          p.x += 480 - cx; p.y += 380 - cy;
          p.px = p.x - 5; p.py = p.y + 8;
        }
      }
      for (const [x, y] of [[700, 200], [820, 120], [950, 220], [760, 320]]) spawnBall(this.world, this.parts, x, y, 20);
      spawnCrate(this.world, this.parts, 1060, 700, 52);
      spawnCrate(this.world, this.parts, 1060, 648, 52);
      spawnCrate(this.world, this.parts, 1115, 700, 52);
    } else if (n === '4') {
      // Crate pyramid taking a boulder barrage, tower rubble beside it.
      this.challenge.setChallenge('free');
      this.markProtected();
      for (const [x, y] of [[640, 714], [695, 714], [667, 662], [640, 610], [695, 610], [667, 558]]) {
        spawnCrate(this.world, this.parts, x, y, 52);
      }
      for (const [x, y] of [[600, 150], [700, 80], [800, 170]]) spawnBall(this.world, this.parts, x, y, 22);
      spawnBeam(this.world, this.parts, 950, 700, 1150, 620, 'wood');
      spawnBeam(this.world, this.parts, 950, 620, 1150, 700, 'wood');
      spawnWheel(this.world, this.parts, 300, 700, 26);
      spawnRope(this.world, this.parts, 250, 300, 380, 430);
    }
  }

  shotTick() {
    if (this.frame >= this.shotFrames) {
      this.shotDone = true;
      window.__shotReady = true;
    }
  }
}

new Game();
