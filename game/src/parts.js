// TUMBLEWORKS — parts and prefabs.
// One clear job: turn a tool + a mouse drag into particles and constraints,
// and build the ready-made structures each challenge starts with.
// Every part is recorded in `partList` so the renderer, eraser and scorer
// can find it again by id.
import { Particle, Constraint } from './physics.js';
import { MATERIALS } from './config.js';

let nextId = 1;

export function makePartRecord(kind, particles, constraints, extra = {}) {
  return { id: nextId++, kind, particles, constraints, ...extra };
}

// A beam of `segments` sticks between two points. Long beams sag in the middle
// because the middle particle is free — that is the point.
// Beam ends snap to a nearby existing joint, so players can build real
// trusses: shared particles, not sticks leaning on each other.
function snapJoint(world, x, y) {
  for (const p of world.particles) {
    if (Math.hypot(p.x - x, p.y - y) < 16) return p;
  }
  return null;
}

export function spawnBeam(world, partList, x1, y1, x2, y2, material = 'wood') {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 24) return null;
  const segs = len > 170 ? 3 : len > 90 ? 2 : 1;
  const density = MATERIALS[material].density;
  const particles = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t;
    let p = null;
    if (i === 0) p = snapJoint(world, px, py);
    if (i === segs) {
      const snapped = snapJoint(world, px, py);
      if (snapped !== particles[0]) p = snapped;
    }
    if (!p) p = world.addParticle(new Particle(px, py, 5, 1 / density));
    if (!p) return null;
    particles.push(p);
  }
  const constraints = [];
  for (let i = 0; i < segs; i++) {
    const c = world.addConstraint(new Constraint(particles[i], particles[i + 1], material));
    if (c) constraints.push(c);
  }
  const part = makePartRecord(material === 'steel' ? 'beam' : 'plank', particles, constraints, { material });
  partList.push(part);
  return part;
}

export function spawnBall(world, partList, x, y, r = 22) {
  const p = world.addParticle(new Particle(x, y, r, 1 / (MATERIALS.ball.density * (r / 22))));
  if (!p) return null;
  const part = makePartRecord('ball', [p], [], { radius: r });
  partList.push(part);
  return part;
}

export function spawnCrate(world, partList, x, y, size = 52) {
  const h = size / 2, d = MATERIALS.crate.density;
  const pts = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([ox, oy]) =>
    world.addParticle(new Particle(x + ox, y + oy, 5, 1 / d)));
  if (pts.includes(null)) return null;
  const links = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  const constraints = links.map(([i, j]) =>
    world.addConstraint(new Constraint(pts[i], pts[j], 'crate'))).filter(Boolean);
  const part = makePartRecord('crate', pts, constraints, { size });
  partList.push(part);
  return part;
}

export function spawnWheel(world, partList, x, y, r = 26) {
  const c = world.addParticle(new Particle(x, y, r * 0.55, 1 / 1.4));
  const rim = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = world.addParticle(new Particle(x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 1 / 1.4));
    if (p) rim.push(p);
  }
  if (!c || rim.length < 6) return null;
  const constraints = [];
  for (const p of rim) constraints.push(world.addConstraint(new Constraint(c, p, 'steel')));
  for (let i = 0; i < 6; i++) constraints.push(world.addConstraint(new Constraint(rim[i], rim[(i + 1) % 6], 'steel')));
  const part = makePartRecord('wheel', [c, ...rim], constraints.filter(Boolean), { radius: r, spin: 0 });
  partList.push(part);
  return part;
}

export function spawnRope(world, partList, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 30) return null;
  const n = Math.max(2, Math.round(len / 26));
  const particles = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = world.addParticle(new Particle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3, 1 / MATERIALS.rope.density));
    if (!p) return null;
    particles.push(p);
  }
  const constraints = [];
  for (let i = 0; i < n; i++) {
    const c = world.addConstraint(new Constraint(particles[i], particles[i + 1], 'rope'));
    if (c) constraints.push(c);
  }
  const part = makePartRecord('rope', particles, constraints, {});
  partList.push(part);
  return part;
}

export function spawnSpring(world, partList, x1, y1, x2, y2) {
  const a = world.addParticle(new Particle(x1, y1, 4, 1));
  const b = world.addParticle(new Particle(x2, y2, 4, 1));
  if (!a || !b) return null;
  const c = world.addConstraint(new Constraint(a, b, 'spring'));
  const part = makePartRecord('spring', [a, b], c ? [c] : [], {});
  partList.push(part);
  return part;
}

// A wrecking ball: a heavy ball hung from a fixed ceiling anchor by a chain.
export function spawnWrecker(world, partList, x, y) {
  const anchor = world.addParticle(new Particle(x, 0, 3, 0));
  anchor.pinned = true;
  const chain = [anchor];
  const n = 5;
  for (let i = 1; i <= n; i++) {
    const p = world.addParticle(new Particle(x, (y * i) / (n + 1), 4, 1 / 0.8));
    if (!p) return null;
    chain.push(p);
  }
  const ball = spawnBall(world, partList, x, y, 34);
  if (!ball) return null;
  const constraints = [];
  for (let i = 0; i < chain.length - 1; i++) constraints.push(world.addConstraint(new Constraint(chain[i], chain[i + 1], 'steel')));
  constraints.push(world.addConstraint(new Constraint(chain[chain.length - 1], ball.particles[0], 'steel')));
  const part = makePartRecord('wrecker', [...chain, ...ball.particles], constraints.filter(Boolean), { ball: ball.particles[0] });
  partList.push(part);
  return part;
}

// --- Prefabs ---------------------------------------------------------------

// A proper truss bridge: joints are shared particles, so the chords,
// verticals and diagonals are one rigid frame instead of loose sticks
// leaning on each other. A player builds the same thing by snapping beam
// ends to existing joints (see spawnBeam).
export function buildTruss(world, partList, x1, x2, yBottom, yTop) {
  const xs = [x1, x1 + (x2 - x1) * 0.25, (x1 + x2) / 2, x1 + (x2 - x1) * 0.75, x2];
  const bottom = xs.map((x) => world.addParticle(new Particle(x, yBottom, 5, 1 / 1.6)));
  const top = xs.map((x) => world.addParticle(new Particle(x, yTop, 5, 1 / 1.6)));
  if (bottom.includes(null) || top.includes(null)) return null;
  const constraints = [];
  const link = (a, b) => {
    const c = world.addConstraint(new Constraint(a, b, 'steel'));
    if (c) constraints.push(c);
  };
  for (let i = 0; i < 4; i++) { link(bottom[i], bottom[i + 1]); link(top[i], top[i + 1]); }
  for (let i = 0; i < 5; i++) link(bottom[i], top[i]);
  link(bottom[0], top[1]); link(bottom[1], top[2]);
  link(bottom[2], top[3]); link(bottom[3], top[4]);
  const part = makePartRecord('truss', [...bottom, ...top], constraints, {});
  partList.push(part);
  return part;
}

// A wobbly tower of crates and planks with stars perched on top.
export function buildTower(world, partList, cx, groundY) {
  const stars = [];
  let y = groundY;
  for (let level = 0; level < 4; level++) {
    const w = 200 - level * 28;
    spawnCrate(world, partList, cx - w / 2 + 26, y - 26, 52);
    spawnCrate(world, partList, cx + w / 2 - 26, y - 26, 52);
    const plank = spawnBeam(world, partList, cx - w / 2 - 10, y - 56, cx + w / 2 + 10, y - 56, 'wood');
    if (plank) plank.isFloor = true;
    y -= 56;
  }
  const top = spawnBeam(world, partList, cx - 90, y - 6, cx + 90, y - 6, 'wood');
  if (top) top.isFloor = true;
  // Stars ride the top beam's particles: they fall when the tower falls.
  const starParticles = top ? top.particles : [];
  for (let i = 0; i < 3; i++) {
    const p = starParticles[Math.min(i, starParticles.length - 1)];
    stars.push({ particle: p, dx: [-52, 0, 52][i], taken: false });
  }
  return stars;
}

// A little cart: chassis plank + two wheels, rolls when pushed.
export function buildCart(world, partList, x, groundY) {
  const chassis = spawnBeam(world, partList, x - 46, groundY - 58, x + 46, groundY - 58, 'steel');
  const w1 = spawnWheel(world, partList, x - 30, groundY - 26, 24);
  const w2 = spawnWheel(world, partList, x + 30, groundY - 26, 24);
  if (!chassis || !w1 || !w2) return null;
  const c = [];
  // Triangulate: each wheel hub connects to both chassis ends, so the cart
  // stays in one piece when it lands hard.
  c.push(world.addConstraint(new Constraint(chassis.particles[0], w1.particles[0], 'steel')));
  c.push(world.addConstraint(new Constraint(chassis.particles[1], w1.particles[0], 'steel')));
  c.push(world.addConstraint(new Constraint(chassis.particles[0], w2.particles[0], 'steel')));
  c.push(world.addConstraint(new Constraint(chassis.particles[1], w2.particles[0], 'steel')));
  const cart = makePartRecord('cart', [...chassis.particles, ...w1.particles, ...w2.particles], c.filter(Boolean), {});
  partList.push(cart);
  return cart;
}

// A goofy pre-built vehicle: chassis, wheels and a springy antenna.
export function buildBuggy(world, partList, x, groundY) {
  const body = spawnBeam(world, partList, x - 70, groundY - 90, x + 70, groundY - 90, 'steel');
  const w1 = spawnWheel(world, partList, x - 44, groundY - 28, 26);
  const w2 = spawnWheel(world, partList, x + 44, groundY - 28, 26);
  if (!body || !w1 || !w2) return null;
  const struts = [];
  struts.push(world.addConstraint(new Constraint(body.particles[0], w1.particles[0], 'steel')));
  struts.push(world.addConstraint(new Constraint(body.particles[1], w1.particles[0], 'steel')));
  struts.push(world.addConstraint(new Constraint(body.particles[0], w2.particles[0], 'steel')));
  struts.push(world.addConstraint(new Constraint(body.particles[1], w2.particles[0], 'steel')));
  spawnSpring(world, partList, x + 60, groundY - 92, x + 78, groundY - 150);
  const buggy = makePartRecord('buggy', [...body.particles, ...w1.particles, ...w2.particles], struts.filter(Boolean), {});
  partList.push(buggy);
  return buggy;
}

export function removePart(world, partList, part) {
  for (const p of part.particles) world.removeParticle(p);
  const i = partList.indexOf(part);
  if (i >= 0) partList.splice(i, 1);
}
