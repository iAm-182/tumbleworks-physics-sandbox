// TUMBLEWORKS — goals, scoring and challenge state.
// One clear job: know what "winning" means in each mode, watch the world for
// it, and keep the score the HUD shows.
import { buildTower, buildCart, buildBuggy } from './parts.js';
import { WORLD } from './config.js';

export class ChallengeManager {
  constructor(game) {
    this.game = game;
    this.id = 'tower';
    this.stars = [];            // {x, y, taken} — tower-mode targets
    this.cart = null;
    this.cartGoalX = 0;
    this.score = 0;
    this.message = '';
    this.messageUntil = 0;
    this.won = false;
    this.brokenCount = 0;
    this.highestTower = 0;
  }

  setChallenge(id) {
    this.id = id;
    this.stars = [];
    this.cart = null;
    this.won = false;
    this.brokenCount = 0;
    document.querySelectorAll('.tab-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.challenge === id));
    this.game.clearWorld();
    const g = this.game;
    if (id === 'tower') {
      this.stars = buildTower(g.world, g.parts, 640, WORLD.height - 60);
      this.say('Topple the tower — knock all 3 stars down!');
    } else if (id === 'bridge') {
      // A gap in the ground: the right-hand slab is the goal.
      this.cart = buildCart(g.world, g.parts, 300, WORLD.height - 60);
      this.cartGoalX = 1080;
      this.say('Build a bridge over the gap, then press SEND CART');
    } else {
      buildBuggy(g.world, g.parts, 420, WORLD.height - 60);
      this.say('Free build — grab parts, stack them, smash them!');
    }
  }

  say(text, ms = 3600) {
    this.message = text;
    this.messageUntil = performance.now() + ms;
  }

  onBreak() {
    this.brokenCount++;
    this.score += 5;
  }

  // Called every frame: stars falling, cart arriving, tower height.
  update() {
    const g = this.game;
    if (this.id === 'tower' && !this.won) {
      // A star is knocked down when the particle it rides drops near the ground.
      for (const s of this.stars) {
        if (!s.taken && s.particle && s.particle.y > WORLD.height - 170) {
          s.taken = true;
          this.score += 50;
          g.sounds.chime();
          this.say(`Star down! ${this.stars.filter((x) => x.taken).length} / ${this.stars.length}`);
        }
      }
      if (this.stars.length > 0 && this.stars.every((s) => s.taken)) {
        this.won = true;
        this.score += 200;
        g.sounds.win();
        this.say('TOWER DOWN! +200 — rebuild it taller and do it again!');
      }
    }
    if (this.id === 'bridge' && this.cart && !this.won && this.game.cartSent) {
      const cx = this.cart.particles[0].x;
      if (cx > this.cartGoalX) {
        this.won = true;
        this.score += 300;
        g.sounds.win();
        this.say('CART ACROSS! +300 — that bridge held!');
      } else if (this.cart.particles[0].y > WORLD.height - 30) {
        this.game.cartSent = false;
        this.say('The cart fell in the gap — reinforce the bridge!');
      }
    }
    if (this.id === 'free') {
      const topY = g.towerTopY();
      const h = Math.max(0, WORLD.height - 60 - topY);
      if (h > this.highestTower) {
        this.score += Math.round((h - this.highestTower) / 10);
        this.highestTower = h;
      }
    }
  }

  get statusLine() {
    if (this.id === 'tower') {
      const taken = this.stars.filter((s) => s.taken).length;
      return `Stars: ${taken} / ${this.stars.length}`;
    }
    if (this.id === 'bridge') {
      return this.won ? 'Bridge crossed!' : (this.game.cartSent ? 'Cart rolling…' : 'Build, then SEND CART');
    }
    return `Parts broken: ${this.brokenCount} · Tallest build: ${Math.round(this.highestTower)}px`;
  }
}
