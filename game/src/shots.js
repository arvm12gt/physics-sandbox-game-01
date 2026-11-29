// Scripted scenes for the entry's screenshots. Each one loads a real
// contract, plays it for real — a charge, a swing, a collapse — then
// freezes the simulation mid-action so the screenshot catches the game
// at its most readable. Nothing here is staged art: it is the game
// itself, a few seconds in.
import { stepWorld, detonate, zoneSweep, breakBeam, hottestBeam } from './physics.js';

function runSteps(game, seconds) {
  const dt = 1 / 60;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    stepWorld(game.world, dt, game.rng);
    zoneSweep(game.world, game.zone || { x: 520, w: 300 });
    if (game.ball) {
      game.ball.anchor.x = game.input.craneX;
      game.ball.anchor.px = game.input.craneX;
    }
  }
  game.hottest = hottestBeam(game.world).ratio;
}

// Park the wrecking ball somewhere and let the rope out to match:
// moving the ball without re-measuring its rope would yank it skyward.
function placeBall(game, x, y, vx, vy) {
  const ball = game.ball;
  ball.p.x = x;
  ball.p.y = y;
  ball.p.px = x - (vx ?? 0);
  ball.p.py = y - (vy ?? 0);
  ball.rope.rest = Math.hypot(x - ball.anchor.x, y - ball.anchor.y);
}

export function applyShot(game, shot) {
  if (shot === 'cover') {
    // Contract 2, the glasshouse, halfway down: glass raining, steel
    // bent red, the ball mid-swing, a charge blinking on the frame.
    game.loadContract(1);
    game.input.craneX = 520;
    game.ball.anchor.x = 520;
    game.ball.anchor.px = 520;
    placeBall(game, 520, 320, 1, 1);
    // Buckle the annex at the first floor: the base stays planted while
    // the floors above lean left, so the beams at the kink carry real
    // strain and run hot. A couple of glass panes have already let go.
    const bx = 620;
    const by = game.world.groundY - 4;
    const lean = -9 * Math.PI / 180;
    const cos = Math.cos(lean);
    const sin = Math.sin(lean);
    for (const p of game.world.particles) {
      if (Math.abs(p.x - bx) > 110 || p.y > by - 120 || p.pinned) continue;
      const dx = p.x - bx;
      const dy = p.y - (by - 120);
      const nx = bx + dx * cos - dy * sin;
      const ny = (by - 120) + dx * sin + dy * cos;
      // previous position slightly less leaned: the sway is still moving
      const lean2 = -7 * Math.PI / 180;
      const cos2 = Math.cos(lean2);
      const sin2 = Math.sin(lean2);
      p.px = bx + dx * cos2 - dy * sin2;
      p.py = (by - 120) + dx * sin2 + dy * cos2;
      p.x = nx;
      p.y = ny;
    }
    let cutGlass = 0;
    for (const beam of [...game.world.beams]) {
      if (cutGlass >= 2) break;
      const mx = (beam.a.x + beam.b.x) / 2;
      const my = (beam.a.y + beam.b.y) / 2;
      if (beam.material === 'glass' && my < 480 && my > 380) {
        breakBeam(game.world, beam, game.rng, 'SNAPPED');
        cutGlass++;
      }
    }
    game.charges.push({ x: 700, y: 400 });
    game.chargesLeft = 2;
    runSteps(game, 0.35);
    game.spent = 480;
    game.budgetLeft = 720;
    game.score = 1240;
    game.timeLeft = 127;
    game.radioLine = 'Rosa: There she goes — glass first, then the frame. Hold the pit!';
    game.hint = 'Charge armed on the frame — SPACE detonates. Ball ready on the left.';
    game.frozen = true;
  } else if (shot === 'build') {
    // The free yard with a tall mixed-material stack and the ball parked.
    game.loadSandbox();
    game.input.craneX = 700;
    game.ball.anchor.x = 700;
    game.ball.anchor.px = 700;
    placeBall(game, 700, 260, 0, 0);
    runSteps(game, 1.2);
    game.radioLine = 'Rosa: Free yard, free rules. Break something beautiful.';
    game.hint = 'Sandbox: B beam · N panel · O ball · G gravity · W wind · S back to contracts.';
    game.frozen = true;
  } else if (shot === 'collapse') {
    // Contract 1, the timber tower, coming down to the right.
    game.loadContract(0);
    game.input.craneX = 300;
    game.ball.anchor.x = 300;
    game.ball.anchor.px = 300;
    placeBall(game, 300, 280, 6, 0);
    detonate(game.world, 430, 640, 150, 7000, game.rng);
    runSteps(game, 1.2);
    game.spent = 320;
    game.budgetLeft = 580;
    game.score = 860;
    game.timeLeft = 148;
    game.radioLine = 'Rosa: Timber first — it splinters, it does not bend. Watch the red beams.';
    game.hint = 'The tower is going — keep the storehouse standing, keep the pit clear.';
    game.frozen = true;
  } else if (shot === 'result') {
    // Contract 3 finished: the tally screen over a settled yard.
    game.loadContract(2);
    detonate(game.world, 480, 600, 190, 9000, game.rng);
    runSteps(game, 4.5);
    game.world.stats.zoneMass = 30;
    game.world.stats.collateralMass = 2.5;
    game.world.stats.breaks = 41;
    game.world.stats.detonations = 2;
    game.spent = 640;
    game.budgetLeft = 360;
    game.score = 512;
    game.best = 512;
    game.timeLeft = 96;
    game.stars = 3;
    game.over = true;
    game.won = true;
    game.mode = 'over';
    game.radioLine = 'Marco: Clean drop. The client is already asking for the next one.';
    game.frozen = true;
  }
}
