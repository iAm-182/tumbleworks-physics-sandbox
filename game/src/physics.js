// TUMBLEWORKS — verlet physics engine.
// One clear job: particles, distance constraints, collisions and breaking.
// No external library: a small point-mass engine tuned for readable, chunky
// structures that bend, sag and snap under stress.
import { WORLD } from './config.js';

export class Particle {
  constructor(x, y, radius = 3, invMass = 1) {
    this.x = x; this.y = y;
    this.px = x; this.py = y;      // previous position (verlet)
    this.radius = radius;
    this.invMass = invMass;
    this.pinned = false;
    this.grabbed = false;
  }
  get vx() { return this.x - this.px; }
  get vy() { return this.y - this.py; }
}

export class Constraint {
  // A stick between two particles. `kind` picks its material behaviour:
  // wood/steel are stiff bars, rope only pulls, spring stretches and rebounds.
  constructor(a, b, kind = 'wood', rest = null) {
    this.a = a; this.b = b; this.kind = kind;
    this.rest = rest ?? Math.hypot(b.x - a.x, b.y - a.y);
    this.broken = false;
    this.strain = 0;               // 0..1 of the way to breaking, for creak + render
  }
}

export class World {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.ground = [];              // static segments {x1,y1,x2,y2}
    this.time = 0;
    this.onBreak = null;          // (constraint, x, y) => void
    this.onImpact = null;         // (x, y, speed) => void
    this.breakStrain = { wood: 0.22, steel: 0.55, rope: 0.45, spring: 0.9, ball: 1, crate: 0.3 };
  }

  addParticle(p) { if (this.particles.length < WORLD.maxParticles) { this.particles.push(p); return p; } return null; }
  addConstraint(c) { if (this.constraints.length < WORLD.maxConstraints) { this.constraints.push(c); return c; } return null; }

  removeParticle(p) {
    const i = this.particles.indexOf(p);
    if (i >= 0) this.particles.splice(i, 1);
    this.constraints = this.constraints.filter((c) => c.a !== p && c.b !== p);
  }
  removeConstraint(c) {
    const i = this.constraints.indexOf(c);
    if (i >= 0) this.constraints.splice(i, 1);
  }

  step(dt) {
    this.time += dt;
    const sub = WORLD.substeps;
    const h = dt / sub;
    for (let s = 0; s < sub; s++) {
      this.integrate(h);
      for (let i = 0; i < WORLD.constraintIterations; i++) this.solveConstraints();
      this.collide();
    }
    this.checkBreaks();
  }

  integrate(h) {
    const g = WORLD.gravity * h * h;
    for (const p of this.particles) {
      if (p.pinned || p.grabbed) { p.px = p.x; p.py = p.y; continue; }
      const nx = p.x + (p.x - p.px) * WORLD.airDrag;
      const ny = p.y + (p.y - p.py) * WORLD.airDrag + g;
      p.px = p.x; p.py = p.y;
      p.x = nx; p.y = ny;
    }
  }

  solveConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const { a, b } = c;
      let dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - c.rest) / dist;
      c.strain = Math.max(c.strain * 0.92, Math.abs(diff));
      // Ropes never push: they only pull when taut.
      if (c.kind === 'rope' && dist < c.rest) continue;
      // Springs are soft: only part of the correction each iteration.
      const k = c.kind === 'spring' ? 0.12 : 1;
      const w = a.invMass + b.invMass;
      if (w === 0) continue;
      const off = (diff * k) / w;
      dx *= off; dy *= off;
      if (!a.pinned && !a.grabbed) { a.x += dx * a.invMass; a.y += dy * a.invMass; }
      if (!b.pinned && !b.grabbed) { b.x -= dx * b.invMass; b.y -= dy * b.invMass; }
    }
  }

  collide() {
    const ps = this.particles;
    // Ground segments (particle vs segment, with a bounce + friction).
    for (const p of ps) {
      for (const s of this.ground) {
        const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
        let ox = p.x - cx, oy = p.y - cy;
        const d = Math.hypot(ox, oy);
        const min = p.radius;
        if (d < min && d > 0.0001) {
          ox /= d; oy /= d;
          p.x = cx + ox * min; p.y = cy + oy * min;
          // Kill the velocity component into the surface, keep the slide.
          const vn = (p.x - p.px) * ox + (p.y - p.py) * oy;
          if (vn < 0) {
            const bounce = -vn * 0.35;
            p.px = p.x - ((p.x - p.px) - ox * (vn - bounce)) * 0.92;
            p.py = p.y - ((p.y - p.py) - oy * (vn - bounce)) * 0.92;
            const speed = Math.abs(vn);
            if (speed > 6 && this.onImpact) this.onImpact(p.x, p.y, speed);
          }
        }
      }
      // World walls.
      if (p.x < p.radius) { p.x = p.radius; }
      if (p.x > WORLD.width - p.radius) { p.x = WORLD.width - p.radius; }
      if (p.y > WORLD.height - p.radius) {
        p.y = WORLD.height - p.radius;
        const vy = p.y - p.py;
        if (vy > 8 && this.onImpact) this.onImpact(p.x, p.y, vy);
        p.py = p.y - vy * -0.3;
      }
    }
    // Particle vs particle (cheap circles, only neighbours matter at this scale).
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        const min = a.radius + b.radius;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d * 0.5;
        const w = a.invMass + b.invMass || 1;
        const ax = dx * push * (a.invMass / w) * 2, ay = dy * push * (a.invMass / w) * 2;
        const bx = dx * push * (b.invMass / w) * 2, by = dy * push * (b.invMass / w) * 2;
        if (!a.pinned && !a.grabbed) { a.x -= ax; a.y -= ay; }
        if (!b.pinned && !b.grabbed) { b.x += bx; b.y += by; }
      }
    }
  }

  checkBreaks() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const limit = this.breakStrain[c.kind] ?? 0.3;
      if (c.strain > limit) {
        c.broken = true;
        if (this.onBreak) this.onBreak(c, (c.a.x + c.b.x) / 2, (c.a.y + c.b.y) / 2);
      }
    }
    if (this.constraints.some((c) => c.broken)) {
      this.constraints = this.constraints.filter((c) => !c.broken);
    }
  }

  // Kinetic energy of everything, for the "chaos meter" and impact sounds.
  energy() {
    let e = 0;
    for (const p of this.particles) e += (p.vx * p.vx + p.vy * p.vy) * (1 / Math.max(p.invMass, 0.01));
    return e;
  }
}
