// TUMBLEWORKS — all canvas drawing.
// One clear job: turn the world state into a readable, chunky scene — sky,
// ground, materials with texture, stars, debris and screen shake.
import { WORLD, MATERIALS } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shake = 0;
    this.clouds = [
      { x: 120, y: 90, s: 1.0, v: 6 }, { x: 520, y: 60, s: 0.7, v: 9 },
      { x: 900, y: 120, s: 1.2, v: 5 }, { x: 1150, y: 70, s: 0.8, v: 8 },
    ];
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
  }

  draw(game, dt) {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    const sx = W / WORLD.width, sy = H / WORLD.height;
    ctx.save();
    ctx.scale(sx, sy);
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.88;
    }
    this.drawSky(ctx);
    this.drawGround(ctx, game);
    this.drawGoal(ctx, game);
    this.drawParts(ctx, game);
    this.drawStars(ctx, game);
    this.drawDebris(ctx, game);
    this.drawPreview(ctx, game);
    ctx.restore();
    this.drawVignette(ctx, W, H);
  }

  drawSky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    g.addColorStop(0, '#7ec8f7');
    g.addColorStop(0.55, '#bfe6fb');
    g.addColorStop(1, '#ffe9b8');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, WORLD.width + 40, WORLD.height + 40);
    // Sun with a soft halo.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(1080, 110, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(1080, 110, 34, 0, Math.PI * 2); ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const c of this.clouds) {
      c.x += c.v * 0.016;
      if (c.x > WORLD.width + 120) c.x = -120;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 52 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 34 * c.s, c.y + 6, 36 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 36 * c.s, c.y + 8, 30 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = '#8ec98f';
    ctx.beginPath();
    ctx.moveTo(0, WORLD.height - 60);
    ctx.quadraticCurveTo(220, WORLD.height - 190, 480, WORLD.height - 60);
    ctx.quadraticCurveTo(760, WORLD.height - 160, 1020, WORLD.height - 60);
    ctx.quadraticCurveTo(1160, WORLD.height - 120, 1280, WORLD.height - 60);
    ctx.lineTo(1280, WORLD.height);
    ctx.lineTo(0, WORLD.height);
    ctx.fill();
  }

  drawGround(ctx, game) {
    const gy = WORLD.height - 60;
    ctx.fillStyle = '#6b4a2b';
    if (game.challenge.id === 'bridge') {
      // A gap in the middle: two slabs with a pit between them.
      ctx.fillRect(0, gy, 560, 60);
      ctx.fillRect(720, gy, 560, 60);
      ctx.fillStyle = '#3d2b1a';
      ctx.fillRect(560, gy, 160, 60);
      ctx.fillStyle = '#2c1f12';
      ctx.beginPath();
      ctx.moveTo(560, gy); ctx.lineTo(640, WORLD.height); ctx.lineTo(720, gy);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillRect(0, gy, WORLD.width, 60);
    }
    // Grass strip.
    ctx.fillStyle = '#4e9b4e';
    ctx.fillRect(0, gy, WORLD.width, 12);
    ctx.fillStyle = '#67b567';
    for (let x = 8; x < WORLD.width; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, gy + 2); ctx.lineTo(x + 5, gy - 8); ctx.lineTo(x + 10, gy + 2);
      ctx.closePath(); ctx.fill();
    }
  }

  drawGoal(ctx, game) {
    if (game.challenge.id !== 'bridge') return;
    const gy = WORLD.height - 60;
    // Checkered finish flag on the far slab.
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(1090, gy - 90); ctx.lineTo(1090, gy); ctx.stroke();
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#222' : '#fff';
        ctx.fillRect(1090 + c * 12, gy - 90 + r * 12, 12, 12);
      }
    }
    ctx.fillStyle = '#222';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FINISH', 1044, gy - 100);
  }

  drawParts(ctx, game) {
    for (const part of game.parts) {
      if (part.kind === 'plank' || part.kind === 'beam') this.drawBeam(ctx, part);
      else if (part.kind === 'ball') this.drawBall(ctx, part);
      else if (part.kind === 'crate') this.drawCrate(ctx, part);
      else if (part.kind === 'wheel') this.drawWheel(ctx, part);
      else if (part.kind === 'rope') this.drawRope(ctx, part);
      else if (part.kind === 'spring') this.drawSpring(ctx, part);
      else if (part.kind === 'wrecker') this.drawWrecker(ctx, part);
      else if (part.kind === 'truss') this.drawTruss(ctx, part);
      else if (part.kind === 'cart' || part.kind === 'buggy') this.drawVehicleLinks(ctx, part);
    }
  }

  // A truss draws as steel members: one line per constraint.
  drawTruss(ctx, part) {
    ctx.lineCap = 'round';
    for (const c of part.constraints) {
      ctx.strokeStyle = MATERIALS.steel.color;
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(c.a.x, c.a.y); ctx.lineTo(c.b.x, c.b.y); ctx.stroke();
      ctx.strokeStyle = MATERIALS.steel.light;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(c.a.x, c.a.y - 2); ctx.lineTo(c.b.x, c.b.y - 2); ctx.stroke();
    }
    ctx.fillStyle = MATERIALS.steel.dark;
    for (const p of part.particles) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The struts that hold a vehicle's chassis to its wheel hubs: without them
  // the chassis reads as floating above the wheels.
  drawVehicleLinks(ctx, part) {
    ctx.strokeStyle = MATERIALS.steel.dark;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const c of part.constraints) {
      ctx.beginPath();
      ctx.moveTo(c.a.x, c.a.y);
      ctx.lineTo(c.b.x, c.b.y);
      ctx.stroke();
    }
  }

  drawBeam(ctx, part) {
    const pts = part.particles;
    if (pts.length < 2) return;
    const mat = MATERIALS[part.material];
    ctx.lineCap = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const c = part.constraints[i];
      const strain = c ? c.strain : 0;
      ctx.strokeStyle = strain > 0.12 ? '#e0655a' : mat.color;
      ctx.lineWidth = part.material === 'steel' ? 9 : 13;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = mat.light;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 3); ctx.lineTo(b.x, b.y - 3); ctx.stroke();
      // Bolts at the joints.
      ctx.fillStyle = mat.dark;
      ctx.beginPath(); ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    const last = pts[pts.length - 1];
    ctx.fillStyle = mat.dark;
    ctx.beginPath(); ctx.arc(last.x, last.y, 3.5, 0, Math.PI * 2); ctx.fill();
    // Wood grain ticks.
    if (part.material === 'wood') {
      ctx.strokeStyle = 'rgba(90,50,15,0.5)';
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        ctx.beginPath();
        ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 2);
        ctx.lineTo((a.x + b.x) / 2 + (b.x - a.x) * 0.15, (a.y + b.y) / 2 - 2 + (b.y - a.y) * 0.15);
        ctx.stroke();
      }
    }
  }

  drawBall(ctx, part) {
    const p = part.particles[0];
    const r = part.radius;
    const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.2, p.x, p.y, r);
    g.addColorStop(0, '#ffd66e');
    g.addColorStop(1, '#b57f1d');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5f14';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Motion streaks when it is flying fast.
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 7) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.lineTo(p.x - p.vx * 0.6, p.y - p.vy * 0.6);
      ctx.stroke();
    }
  }

  drawCrate(ctx, part) {
    const pts = part.particles;
    if (pts.length < 4) return;
    ctx.fillStyle = MATERIALS.crate.color;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = MATERIALS.crate.dark;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y);
    ctx.moveTo(pts[1].x, pts[1].y); ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
  }

  drawWheel(ctx, part) {
    const c = part.particles[0];
    const r = part.radius;
    ctx.fillStyle = '#2b2f36';
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    for (let i = 1; i < part.particles.length; i++) {
      const p = part.particles[i];
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
  }

  drawRope(ctx, part) {
    ctx.strokeStyle = MATERIALS.rope.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(part.particles[0].x, part.particles[0].y);
    for (let i = 1; i < part.particles.length; i++) ctx.lineTo(part.particles[i].x, part.particles[i].y);
    ctx.stroke();
  }

  drawSpring(ctx, part) {
    const [a, b] = part.particles;
    ctx.strokeStyle = MATERIALS.spring.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const coils = 7;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    ctx.moveTo(a.x, a.y);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const off = (i % 2 === 0 ? 1 : -1) * 9;
      ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
    }
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  drawWrecker(ctx, part) {
    const pts = part.particles;
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    const ball = pts[pts.length - 1];
    const g = ctx.createRadialGradient(ball.x - 10, ball.y - 10, 6, ball.x, ball.y, 34);
    g.addColorStop(0, '#9aa4b5');
    g.addColorStop(1, '#3c4350');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  drawStars(ctx, game) {
    for (const s of game.challenge.stars) {
      if (s.taken || !s.particle) continue;
      const x = s.particle.x + s.dx;
      const y = s.particle.y - 22 + Math.sin(game.world.time * 3 + s.dx) * 3;
      this.drawStar(ctx, x, y, 16, '#ffd94d');
    }
  }

  drawStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#c98f10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  drawDebris(ctx, game) {
    for (const d of game.debris) {
      ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
      ctx.fillStyle = d.color;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawPreview(ctx, game) {
    const pv = game.preview;
    if (!pv) return;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    if (pv.kind === 'ball' || pv.kind === 'wheel' || pv.kind === 'wreck') {
      ctx.beginPath(); ctx.arc(pv.x2, pv.y2, pv.kind === 'wreck' ? 34 : pv.kind === 'wheel' ? 26 : 22, 0, Math.PI * 2); ctx.stroke();
    } else if (pv.kind === 'crate') {
      ctx.strokeRect(pv.x2 - 26, pv.y2 - 26, 52, 52);
    } else {
      ctx.beginPath(); ctx.moveTo(pv.x1, pv.y1); ctx.lineTo(pv.x2, pv.y2); ctx.stroke();
    }
    ctx.restore();
  }

  drawVignette(ctx, W, H) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}
