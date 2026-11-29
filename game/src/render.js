// Drawing the yard: a dusk sky, the skyline, the ground, the drop zone,
// and every beam coloured by the stress it carries. A beam about to
// break is impossible to miss — that is the whole game.
import { MATERIALS, stressColor } from './materials.js';
import { beamStressRatio } from './physics.js';

export function drawWorld(ctx, game) {
  const W = game.width;
  const H = game.height;
  const world = game.world;
  drawSky(ctx, W, H, game);
  drawSkyline(ctx, W, H, game);
  drawGround(ctx, W, H, world);
  drawZone(ctx, game);
  drawBeams(ctx, world, game);
  drawShards(ctx, world);
  drawDust(ctx, world);
  drawCrane(ctx, game);
  drawCharges(ctx, game);
  drawEvents(ctx, world);
}

function drawSky(ctx, W, H, game) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2b3a5e');
  sky.addColorStop(0.55, '#7a6a72');
  sky.addColorStop(0.8, '#d98a4e');
  sky.addColorStop(1, '#3a2f33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // low sun
  ctx.fillStyle = 'rgba(255, 196, 110, 0.9)';
  ctx.beginPath();
  ctx.arc(W - 180, 150, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 196, 110, 0.25)';
  ctx.beginPath();
  ctx.arc(W - 180, 150, 70, 0, Math.PI * 2);
  ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(235, 225, 215, 0.16)';
  for (const c of game.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 90, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 60, c.y + 8, 60, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSkyline(ctx, W, H, game) {
  const g = game.world.groundY;
  ctx.fillStyle = '#241f2e';
  for (const b of game.skyline) {
    ctx.fillRect(b.x, g - b.h, b.w, b.h);
    ctx.fillStyle = 'rgba(255, 200, 120, 0.5)';
    for (let wy = g - b.h + 14; wy < g - 12; wy += 26) {
      for (let wx = b.x + 10; wx < b.x + b.w - 10; wx += 24) {
        if ((wx * 7 + wy * 13) % 5 === 0) ctx.fillRect(wx, wy, 8, 10);
      }
    }
    ctx.fillStyle = '#241f2e';
  }
  // the harbour crane silhouette on the far left
  ctx.strokeStyle = '#1b1626';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(60, g);
  ctx.lineTo(60, g - 210);
  ctx.lineTo(210, g - 210);
  ctx.moveTo(60, g - 210);
  ctx.lineTo(150, g - 120);
  ctx.stroke();
}

function drawGround(ctx, W, H, world) {
  const g = world.groundY;
  ctx.fillStyle = '#4a4238';
  ctx.fillRect(0, g, W, H - g);
  ctx.fillStyle = '#5d5346';
  ctx.fillRect(0, g, W, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < W; x += 46) {
    ctx.fillRect(x + ((x * 31) % 23), g + 14 + ((x * 17) % 30), 14, 4);
  }
}

function drawZone(ctx, game) {
  const zone = game.zone;
  if (!zone) return;
  const g = game.world.groundY;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 214, 64, 0.16)';
  ctx.fillRect(zone.x, g - 150, zone.w, 150);
  ctx.strokeStyle = '#ffd640';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(zone.x, g - 150, zone.w, 150);
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd640';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▼ DROP ZONE ▼', zone.x + zone.w / 2, g - 158);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(255,214,64,0.85)';
  ctx.fillText('rubble in the pit counts', zone.x + zone.w / 2, g - 140);
  ctx.restore();
}

function drawBeams(ctx, world, game) {
  for (const beam of world.beams) {
    if (beam.rope) continue; // the crane draws its own rope
    const mat = MATERIALS[beam.material];
    const ratio = beamStressRatio(beam);
    const hot = ratio > 0.62;
    ctx.strokeStyle = stressColor(beam.material, ratio);
    ctx.lineWidth = beam.thickness;
    ctx.lineCap = 'round';
    if (hot) {
      ctx.shadowColor = 'rgba(255,60,30,0.9)';
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.moveTo(beam.a.x, beam.a.y);
    ctx.lineTo(beam.b.x, beam.b.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // grain line down the middle of timber and concrete
    if (beam.material === 'wood' || beam.material === 'concrete') {
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(beam.a.x, beam.a.y);
      ctx.lineTo(beam.b.x, beam.b.y);
      ctx.stroke();
    }
    // glass reads as a bright pane with a shine
    if (beam.material === 'glass') {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(beam.a.x, beam.a.y);
      ctx.lineTo(beam.b.x, beam.b.y);
      ctx.stroke();
    }
    // a beam past its yield is visibly bent: draw the kink
    if (beam.yield > 0.5) {
      const mx = (beam.a.x + beam.b.x) / 2;
      const my = (beam.a.y + beam.b.y) / 2;
      ctx.fillStyle = '#ff5a2a';
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // joints
    for (const p of [beam.a, beam.b]) {
      ctx.fillStyle = mat.dark;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // free particles: the ball, the charge anchors, loose rubble
  for (const p of world.particles) {
    if (p.dead) continue;
    let attached = false;
    for (const b of world.beams) {
      if (b.a === p || b.b === p) { attached = true; break; }
    }
    if (attached) continue;
    ctx.fillStyle = MATERIALS[p.material].base;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShards(ctx, world) {
  for (const sh of world.shards) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.rot);
    ctx.globalAlpha = Math.max(0, 1 - sh.age / sh.life);
    if (sh.spark) {
      ctx.fillStyle = '#ffb347';
    } else if (sh.material === 'glass') {
      ctx.fillStyle = 'rgba(190, 235, 245, 0.95)';
    } else {
      ctx.fillStyle = MATERIALS[sh.material].light;
    }
    ctx.fillRect(-sh.size / 2, -sh.size / 4, sh.size, sh.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawDust(ctx, world) {
  for (const d of world.dust) {
    ctx.fillStyle = `rgba(200, 185, 165, ${0.22 * (1 - d.age / d.life)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrane(ctx, game) {
  if (game.tool !== 'ball' && !game.ball) return;
  const ball = game.ball;
  if (!ball) return;
  const cx = game.input.craneX;
  const topY = 46;
  ctx.strokeStyle = '#2c2c34';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx, 78);
  ctx.stroke();
  // jib
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - 70, topY);
  ctx.lineTo(cx + 70, topY);
  ctx.stroke();
  // rope
  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, 78);
  ctx.lineTo(ball.p.x, ball.p.y);
  ctx.stroke();
  // the ball itself
  ctx.fillStyle = '#1f1f26';
  ctx.beginPath();
  ctx.arc(ball.p.x, ball.p.y, ball.p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd640';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WRECKING BALL', ball.p.x, ball.p.y - ball.p.r - 8);
  if (game.input.aiming) {
    ctx.strokeStyle = 'rgba(255,214,64,0.8)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ball.p.x, ball.p.y);
    ctx.lineTo(ball.p.x + 90, ball.p.y + 60);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawCharges(ctx, game) {
  for (const c of game.charges) {
    const pulse = 1 + Math.sin(game.world.time * 6) * 0.15;
    ctx.fillStyle = '#e33';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 9 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✹', c.x, c.y + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '11px sans-serif';
    ctx.fillText('CHARGE — SPACE to blow', c.x, c.y - 16);
  }
}

function drawEvents(ctx, world) {
  ctx.textAlign = 'center';
  // only the freshest few callouts, staggered so a big collapse stays readable
  const recent = world.events.slice(-3);
  recent.forEach((e, i) => {
    const age = world.time - e.t;
    const a = Math.max(0, 1 - age / e.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = e.kind === 'blast' ? '#ffb347' : '#ffe9a8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(e.text, e.x, e.y - 14 - age * 24 - i * 18);
    ctx.globalAlpha = 1;
  });
}
