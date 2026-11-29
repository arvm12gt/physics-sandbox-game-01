// Verlet physics for the demolition yard: particles, beams that carry
// stress, panels built from beams, and the rubble they become.
// A beam's strain is its story: stretch it past its material's limit and
// it fractures; steel yields and bends before it snaps.
import { MATERIALS } from './materials.js';

export const GRAVITY = 1400; // px / s^2, tuned so a tower falls with weight

export function makeWorld(width, height, groundY) {
  return {
    width,
    height,
    groundY,
    particles: [],
    beams: [],
    shards: [],
    dust: [],
    time: 0,
    wind: 0,
    events: [], // {kind, x, y, text, t} — breaks, detonations, zone landings
    stats: { breaks: 0, detonations: 0, zoneMass: 0, collateralMass: 0 },
  };
}

export function addParticle(world, x, y, opts = {}) {
  const p = {
    x, y, px: x, py: y,
    r: opts.r ?? 4,
    mass: opts.mass ?? 1,
    pinned: !!opts.pinned,
    material: opts.material ?? 'wood',
    dead: false,
    // debris bookkeeping: has this piece been counted in a zone yet?
    counted: null,
    ox: x, oy: y, // where it was built: only rubble that moved counts
    rest: 0, // resting y for sleep checks, unused by the solver
  };
  world.particles.push(p);
  return p;
}

export function addBeam(world, a, b, material, opts = {}) {
  const rest = Math.hypot(b.x - a.x, b.y - a.y);
  const beam = {
    a, b, material,
    rest,
    broken: false,
    // steel remembers how far it has yielded; bent steel is longer
    yield: 0,
    thickness: opts.thickness ?? 7,
    group: opts.group ?? 0, // beams of one panel share a group id
    label: opts.label ?? '',
  };
  world.beams.push(beam);
  return beam;
}

// A rigid-ish panel: four corners, edge beams and both diagonals.
export function addPanel(world, cx, cy, w, h, material, opts = {}) {
  const hw = w / 2;
  const hh = h / 2;
  const group = world.beams.length + 1 + Math.floor(Math.random() * 100000);
  const tl = addParticle(world, cx - hw, cy - hh, { material, mass: MATERIALS[material].density });
  const tr = addParticle(world, cx + hw, cy - hh, { material, mass: MATERIALS[material].density });
  const br = addParticle(world, cx + hw, cy + hh, { material, mass: MATERIALS[material].density });
  const bl = addParticle(world, cx - hw, cy + hh, { material, mass: MATERIALS[material].density });
  const t = opts.thickness ?? 8;
  addBeam(world, tl, tr, material, { thickness: t, group });
  addBeam(world, tr, br, material, { thickness: t, group });
  addBeam(world, br, bl, material, { thickness: t, group });
  addBeam(world, bl, tl, material, { thickness: t, group });
  addBeam(world, tl, br, material, { thickness: t * 0.7, group });
  addBeam(world, tr, bl, material, { thickness: t * 0.7, group });
  return { tl, tr, br, bl, group };
}

// A tower of stacked panels with cross-bracing, the classic demolition job.
// Floors share their corner particles with the floor below: one honest
// stack, no zero-length stitch beams, nothing coincident to fight over.
export function addTower(world, baseX, baseY, floors, panelW, panelH, material, opts = {}) {
  const hw = panelW / 2;
  const t = opts.thickness ?? 8;
  const group = world.beams.length + 1 + Math.floor(Math.random() * 100000);
  let prevTop = null;
  const panels = [];
  for (let f = 0; f < floors; f++) {
    const topY = baseY - (f + 1) * panelH;
    const botY = baseY - f * panelH;
    const bl = prevTop ? prevTop.tl : addParticle(world, baseX - hw, botY, { material, mass: MATERIALS[material].density });
    const br = prevTop ? prevTop.tr : addParticle(world, baseX + hw, botY, { material, mass: MATERIALS[material].density });
    const tl = addParticle(world, baseX - hw, topY, { material, mass: MATERIALS[material].density });
    const tr = addParticle(world, baseX + hw, topY, { material, mass: MATERIALS[material].density });
    if (!prevTop) addBeam(world, bl, br, material, { thickness: t, group });
    addBeam(world, tl, tr, material, { thickness: t, group });
    addBeam(world, tl, bl, material, { thickness: t, group });
    addBeam(world, tr, br, material, { thickness: t, group });
    addBeam(world, tl, br, material, { thickness: t * 0.7, group });
    addBeam(world, tr, bl, material, { thickness: t * 0.7, group });
    panels.push({ tl, tr, br, bl, group });
    prevTop = { tl, tr };
  }
  return panels;
}

export function beamLength(beam) {
  return Math.hypot(beam.b.x - beam.a.x, beam.b.y - beam.a.y);
}

export function beamStrain(beam) {
  const rest = beam.rest + beam.yield;
  return (beamLength(beam) - rest) / rest;
}

// How close this beam is to breaking, 0 at rest, 1 at its limit.
// Tension counts at face value; compression is three times as forgiving.
export function beamStressRatio(beam) {
  const mat = MATERIALS[beam.material];
  const s = beamStrain(beam);
  return s > 0 ? s / mat.breakStrain : -s / (mat.breakStrain * 3);
}

function spawnShards(world, beam, rng) {
  const mat = MATERIALS[beam.material];
  const mx = (beam.a.x + beam.b.x) / 2;
  const my = (beam.a.y + beam.b.y) / 2;
  for (let i = 0; i < mat.shardCount; i++) {
    const ang = rng() * Math.PI * 2;
    const sp = 40 + rng() * 160;
    world.shards.push({
      x: mx, y: my,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 60,
      size: mat.shardSize[0] + rng() * (mat.shardSize[1] - mat.shardSize[0]),
      rot: rng() * Math.PI,
      vr: (rng() - 0.5) * 12,
      material: beam.material,
      life: 1.6 + rng() * 1.2,
      age: 0,
    });
  }
  for (let i = 0; i < 6; i++) {
    world.dust.push({
      x: mx + (rng() - 0.5) * 30,
      y: my + (rng() - 0.5) * 30,
      vx: (rng() - 0.5) * 40,
      vy: -20 - rng() * 30,
      size: 8 + rng() * 18,
      life: 1.2 + rng(),
      age: 0,
    });
  }
}

export function breakBeam(world, beam, rng, cause) {
  if (beam.broken) return;
  beam.broken = true;
  world.stats.breaks++;
  spawnShards(world, beam, rng);
  world.events.push({
    kind: 'break', x: (beam.a.x + beam.b.x) / 2, y: (beam.a.y + beam.b.y) / 2,
    text: `${MATERIALS[beam.material].label} ${cause || 'SNAPPED'}`,
    t: world.time, life: 1.4,
  });
}

// A charge going off: a radial shove plus a hard strain on nearby beams.
export function detonate(world, x, y, radius, power, rng) {
  world.stats.detonations++;
  world.events.push({ kind: 'blast', x, y, text: 'DETONATION', t: world.time, life: 1.2 });
  for (let i = 0; i < 26; i++) {
    const ang = rng() * Math.PI * 2;
    const sp = 120 + rng() * 420;
    world.shards.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 80,
      size: 3 + rng() * 6, rot: rng() * Math.PI, vr: (rng() - 0.5) * 16,
      material: 'concrete', life: 1.2 + rng(), age: 0, spark: true,
    });
  }
  for (const p of world.particles) {
    if (p.pinned || p.dead) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < radius) {
      const fall = 1 - d / radius;
      const imp = (power * fall) / p.mass;
      p.px -= (dx / d) * imp * 0.016;
      p.py -= (dy / d) * imp * 0.016;
    }
  }
  for (const beam of world.beams) {
    if (beam.broken) continue;
    const mx = (beam.a.x + beam.b.x) / 2;
    const my = (beam.a.y + beam.b.y) / 2;
    const d = Math.hypot(mx - x, my - y);
    if (d < radius * 0.8) breakBeam(world, beam, rng, 'BLASTED');
  }
}

function solveBeam(beam, rng, world) {
  if (beam.broken) return;
  const mat = MATERIALS[beam.material];
  const dx = beam.b.x - beam.a.x;
  const dy = beam.b.y - beam.a.y;
  const len = Math.hypot(dx, dy) || 0.0001;
  const rest = beam.rest + beam.yield;
  const strain = (len - rest) / rest;
  // Crane ropes never snap and never yield: they only hold.
  if (beam.rope) {
    applyConstraint(beam, len, rest);
    return;
  }
  // Steel yields before it breaks: the beam stays bent, longer than new.
  if (beam.material === 'steel' && strain > mat.yieldStrain) {
    beam.yield += (strain - mat.yieldStrain) * rest * 0.12;
    if (beam.yield > rest * 0.09) beam.yield = rest * 0.09;
  }
  // Beams snap in tension. In compression they crush only under a much
  // harder load, so a tower settling onto the ground never shatters
  // its own base — it has to be pulled apart, or smashed, to break.
  const limit = strain > 0 ? mat.breakStrain : mat.breakStrain * 3;
  if ((strain > 0 && strain > limit) || (strain < 0 && strain < -limit)) {
    breakBeam(world, beam, rng, 'SNAPPED');
    return;
  }
  applyConstraint(beam, len, rest);
}

// Pull the two ends of a beam back toward its rest length, weighted by mass.
function applyConstraint(beam, len, rest) {
  const dx = beam.b.x - beam.a.x;
  const dy = beam.b.y - beam.a.y;
  const diff = (len - rest) / len;
  const wa = beam.a.pinned ? 0 : 1 / beam.a.mass;
  const wb = beam.b.pinned ? 0 : 1 / beam.b.mass;
  const sum = wa + wb;
  if (sum === 0) return;
  const ox = dx * diff;
  const oy = dy * diff;
  beam.a.x += ox * (wa / sum);
  beam.a.y += oy * (wa / sum);
  beam.b.x -= ox * (wb / sum);
  beam.b.y -= oy * (wb / sum);
}

export function stepWorld(world, dt, rng) {
  world.time += dt;
  const sub = 2;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const p of world.particles) {
      if (p.pinned || p.dead) continue;
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + world.wind * h * h * 0.4;
      p.y += vy + GRAVITY * h * h;
    }
    // three relaxation passes keep tall stacks honest
    for (let i = 0; i < 3; i++) {
      for (const beam of world.beams) solveBeam(beam, rng, world);
    }
    collideParticles(world);
    groundCollide(world);
  }
  // shards and dust fall and fade on their own clock
  for (const sh of world.shards) {
    sh.age += dt;
    sh.vy += GRAVITY * 0.55 * dt;
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    sh.rot += sh.vr * dt;
    if (sh.y > world.groundY - sh.size / 2) {
      sh.y = world.groundY - sh.size / 2;
      sh.vy *= -0.25;
      sh.vx *= 0.7;
    }
  }
  world.shards = world.shards.filter((sh) => sh.age < sh.life);
  for (const d of world.dust) {
    d.age += dt;
    d.x += (d.vx + world.wind * 0.3) * dt;
    d.y += d.vy * dt;
    d.vy -= 12 * dt;
  }
  world.dust = world.dust.filter((d) => d.age < d.life);
  world.events = world.events.filter((e) => world.time - e.t < e.life);
  world.beams = world.beams.filter((b) => !b.broken);
  // drop particles that belong to nothing any more and have settled
  world.particles = world.particles.filter((p) => !p.dead);
}

function collideParticles(world) {
  const ps = world.particles;
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i];
    if (a.dead) continue;
    for (let j = i + 1; j < ps.length; j++) {
      const b = ps[j];
      if (b.dead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r + 2;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / d * 0.5;
      const wa = a.pinned ? 0 : 1;
      const wb = b.pinned ? 0 : 1;
      const sum = wa + wb;
      if (sum === 0) continue;
      a.x -= dx * push * (wa / sum) * 2;
      a.y -= dy * push * (wa / sum) * 2;
      b.x += dx * push * (wb / sum) * 2;
      b.y += dy * push * (wb / sum) * 2;
    }
  }
}

function groundCollide(world) {
  for (const p of world.particles) {
    if (p.dead || p.pinned) continue;
    if (p.y > world.groundY - p.r) {
      p.y = world.groundY - p.r;
      // friction on landing: kill most of the sideways slide
      const vx = (p.x - p.px) * 0.6;
      p.px = p.x - vx * 0.4;
    }
    if (p.x < p.r) { p.x = p.r; p.px = p.x; }
    if (p.x > world.width - p.r) { p.x = world.width - p.r; p.px = p.x; }
  }
}

// Count settled rubble inside a ground zone. Returns fresh mass this call.
// Only pieces that moved from where they were built count: a protected
// building standing where it started is never collateral.
export function zoneSweep(world, zone) {
  let fresh = 0;
  for (const p of world.particles) {
    if (p.dead || p.pinned) continue;
    const moved = Math.hypot(p.x - p.ox, p.y - p.oy) > 60;
    if (!moved) continue;
    const speed = Math.hypot(p.x - p.px, p.y - p.py);
    const settled = p.y > world.groundY - 160 && speed < 1.2;
    const inside = p.x > zone.x && p.x < zone.x + zone.w;
    if (settled && inside && p.counted !== 'zone') {
      p.counted = 'zone';
      fresh += MATERIALS[p.material].debrisMass;
    } else if (settled && !inside && p.counted !== 'collateral' && p.counted !== 'zone') {
      p.counted = 'collateral';
      world.stats.collateralMass += MATERIALS[p.material].debrisMass;
    }
  }
  world.stats.zoneMass += fresh;
  return fresh;
}

export function hottestBeam(world) {
  let best = null;
  let bestRatio = 0;
  for (const beam of world.beams) {
    const r = beamStressRatio(beam);
    if (r > bestRatio) { bestRatio = r; best = beam; }
  }
  return { beam: best, ratio: bestRatio };
}

export function standingHeight(world, baseX) {
  let top = world.groundY;
  for (const p of world.particles) {
    if (p.pinned || p.dead) continue;
    if (Math.abs(p.x - baseX) < 120 && p.y < top) top = p.y;
  }
  return world.groundY - top;
}
