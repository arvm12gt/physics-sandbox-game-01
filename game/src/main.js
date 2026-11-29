// Demolition Contract: the game itself.
// A contract is a tower, a pit, a budget and a clock. The player spends
// budget on swings and charges, watches beams heat from green to red,
// and is paid for rubble in the pit — fined for rubble anywhere else.
import { makeRng } from './rng.js';
import { MATERIALS } from './materials.js';
import {
  makeWorld, addParticle, addBeam, stepWorld, detonate, breakBeam,
  zoneSweep, hottestBeam, standingHeight,
} from './physics.js';
import { CONTRACTS, buildContract, buildSandbox } from './levels.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { applyShot } from './shots.js';

const W = 1280;
const H = 800;
const GROUND_Y = 668;

export function startGame(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const audio = makeAudio();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot') || '';

  const game = {
    width: W, height: H,
    mode: 'menu', // menu | contract | sandbox | over
    contract: null,
    contractIndex: 0,
    world: makeWorld(W, H, GROUND_Y),
    tool: 'ball',
    toolRects: {},
    charges: [],
    chargesLeft: 0,
    ball: null,
    input: null,
    audio,
    budgetLeft: 0,
    spent: 0,
    score: 0,
    best: 0,
    stars: 0,
    timeLeft: 0,
    hottest: 0,
    radioLine: 'Rosa: Morning, crew. Pick a contract and let us drop something.',
    hint: 'Pick a contract to take the job — or press S for the free sandbox.',
    over: false,
    won: false,
    paused: false,
    frozen: false, // screenshots freeze the sim but keep rendering
    zone: null,
    towerX: 0,
    clouds: [],
    skyline: [],
    sandboxSpawn: 'beam',
    lastBreakCount: 0,
  };
  game.input = makeInput(canvas, game);

  // backdrop dressing, seeded so every run looks the same
  const drng = makeRng(7);
  for (let i = 0; i < 7; i++) {
    game.clouds.push({ x: drng() * W, y: 60 + drng() * 130, v: 4 + drng() * 6 });
  }
  let sx = -20;
  while (sx < W) {
    const bw = 60 + drng() * 110;
    game.skyline.push({ x: sx, w: bw, h: 40 + drng() * 70 });
    sx += bw + 14 + drng() * 40;
  }

  // ---- contracts -------------------------------------------------------
  game.loadContract = (index) => {
    game.contractIndex = index;
    game.contract = CONTRACTS[index];
    game.world = makeWorld(W, H, GROUND_Y);
    const built = buildContract(game.world, game.contract);
    game.zone = built.zone;
    game.towerX = built.towerX;
    game.rng = built.rng;
    game.mode = 'contract';
    game.over = false;
    game.won = false;
    game.budgetLeft = game.contract.budget;
    game.spent = 0;
    game.score = 0;
    game.stars = 0;
    game.timeLeft = game.contract.timeLimit;
    game.chargesLeft = game.contract.charges;
    game.charges = [];
    game.ball = null;
    game.tool = 'ball';
    game.hint = 'Drag from the crane to aim the ball, release to swing. 1-4 switch tools.';
    game.radioLine = game.contract.radio[0];
    game.lastBreakCount = 0;
    game.spawnBall();
    audio.radio();
  };

  game.loadSandbox = () => {
    game.contract = null;
    game.world = makeWorld(W, H, GROUND_Y);
    buildSandbox(game.world, makeRng(99));
    game.zone = { x: 520, w: 300 };
    game.towerX = 700;
    game.rng = makeRng(99);
    game.mode = 'sandbox';
    game.over = false;
    game.budgetLeft = 9999;
    game.spent = 0;
    game.score = 0;
    game.timeLeft = 999;
    game.chargesLeft = 9;
    game.charges = [];
    game.ball = null;
    game.tool = 'ball';
    game.hint = 'Sandbox: build with B / N / O, drag beams with 3, blow things with 2 + SPACE.';
    game.radioLine = 'Rosa: Free yard, free rules. Break something beautiful.';
    game.spawnBall();
  };

  game.backToMenu = () => {
    game.mode = 'menu';
    game.world = makeWorld(W, H, GROUND_Y);
    buildSandbox(game.world, makeRng(99));
    game.zone = null;
    game.over = false;
    game.radioLine = 'Rosa: Morning, crew. Pick a contract and let us drop something.';
  };

  game.restart = () => {
    if (game.mode === 'sandbox') game.loadSandbox();
    else if (game.contract) game.loadContract(game.contractIndex);
  };

  game.nextContract = () => {
    if (game.mode === 'sandbox') return;
    game.loadContract((game.contractIndex + 1) % CONTRACTS.length);
  };

  game.toggleSandbox = () => {
    if (game.mode === 'sandbox') game.backToMenu();
    else game.loadSandbox();
  };

  game.togglePause = () => { game.paused = !game.paused; };
  game.toggleMute = () => { const on = audio.toggle(); game.hint = on ? 'Sound on.' : 'Sound off (M to re-enable).'; };

  // ---- tools ------------------------------------------------------------
  game.spawnBall = () => {
    const craneX = game.towerX || 640;
    const p = addParticle(game.world, craneX, 150, { r: 22, mass: 14, material: 'steel' });
    const anchor = addParticle(game.world, craneX, 78, { r: 2, mass: 1, pinned: true, material: 'steel' });
    const rope = addBeam(game.world, anchor, p, 'steel', { thickness: 2 });
    rope.rope = true; // ropes never snap, never score stress
    game.ball = { p, anchor, rope, craneX };
    game.input.craneX = craneX;
  };

  game.selectTool = (tool) => {
    game.tool = tool;
    audio.clink();
    const hints = {
      ball: 'Drag from the crane to aim the ball, release to swing. Each swing $' + (game.contract ? game.contract.ballCost : 40) + '.',
      charge: 'Click a beam to plant a charge, SPACE to detonate. Charges are precious.',
      grab: 'Drag any beam and pull it. Free — but slow.',
      dozer: 'Click a structure to shove it with the dozer. $25 a push.',
    };
    game.hint = hints[tool] || '';
  };

  game.chargeAt = (x, y) => x > 0 && x < W && y > 40 && y < GROUND_Y - 10;

  game.placeCharge = (x, y) => {
    if (game.chargesLeft <= 0) { game.hint = 'No charges left. The ball still works.'; return; }
    if (!game.chargeAt(x, y)) return;
    const cost = game.contract ? game.contract.chargeCost : 120;
    if (game.budgetLeft < cost) { game.hint = 'Not enough budget for a charge.'; return; }
    game.budgetLeft -= cost;
    game.spent += cost;
    game.chargesLeft--;
    game.charges.push({ x, y });
    audio.place();
    game.hint = `Charge planted ($${cost}). SPACE detonates — ${game.chargesLeft} left.`;
  };

  game.doze = (x, y) => {
    const cost = 25;
    if (game.budgetLeft < cost) { game.hint = 'Not enough budget for the dozer.'; return; }
    game.budgetLeft -= cost;
    game.spent += cost;
    // a shove: everything loose near the click gets pushed away from it
    for (const p of game.world.particles) {
      if (p.pinned || p.dead) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d < 130 && d > 1) {
        p.px -= (dx / d) * 4;
        p.py -= 1.5;
      }
    }
    game.world.dust.push({ x, y: game.world.groundY - 10, vx: 20, vy: -30, size: 26, life: 0.9, age: 0 });
    audio.thud(0.5);
    game.hint = `Dozer push ($${cost}). Shove rubble toward the pit.`;
  };

  game.detonatePlaced = () => {
    if (game.charges.length === 0) return;
    for (const c of game.charges) {
      detonate(game.world, c.x, c.y, 190, 9000, game.rng);
    }
    game.charges = [];
    audio.blast();
    game.radioLine = game.contract ? game.contract.radio[1] : 'Rosa: That one felt expensive. It was worth it.';
  };

  game.releaseBall = () => {
    if (!game.ball || game.mode === 'menu') return;
    const cost = game.contract ? game.contract.ballCost : 40;
    if (game.budgetLeft < cost) { game.hint = 'Not enough budget for another swing.'; return; }
    game.budgetLeft -= cost;
    game.spent += cost;
    const ball = game.ball.p;
    const dx = game.input.craneX - ball.x;
    // fling the ball toward the crane side: the harder the drag, the harder the hit
    ball.px -= Math.max(-260, Math.min(260, dx * 0.9)) * 0.016;
    ball.py -= 60 * 0.016;
    audio.thud(0.6);
    game.hint = `Ball away ($${cost}). Watch the red beams.`;
  };

  // ---- HUD helpers ------------------------------------------------------
  game.tasks = () => {
    if (game.mode === 'sandbox') {
      return [
        { label: 'Build something tall', done: standingHeight(game.world, 700) > 180 },
        { label: 'Break 10 beams', done: game.world.stats.breaks >= 10 },
        { label: 'Land rubble in the pit', done: game.world.stats.zoneMass >= 8 },
      ];
    }
    if (!game.contract) return [];
    const c = game.contract;
    return [
      { label: `Drop ${c.targetMass} t into the pit`, done: game.world.stats.zoneMass >= c.targetMass },
      { label: 'Bring the tower down', done: standingHeight(game.world, game.towerX) < 90 },
      { label: `Stay inside $${c.budget} budget`, done: game.spent <= c.budget && game.budgetLeft >= 0 },
    ];
  };

  game.hudHit = (x, y) => {
    for (const key of Object.keys(game.toolRects)) {
      const r = game.toolRects[key];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return key;
    }
    return null;
  };

  game.sandboxHit = (x, y) => {
    if (game.mode !== 'sandbox') return false;
    if (y < 58 || y > GROUND_Y) return false;
    // sandbox clicks spawn parts instead of swinging the ball
    if (game.tool === 'ball') return false;
    return false;
  };

  // menu clicks: pick a contract card
  canvas.addEventListener('pointerdown', (e) => {
    if (game.mode !== 'menu') return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width);
    const y = (e.clientY - r.top) * (H / r.height);
    const cards = 3;
    const cw = 300;
    const gap = 24;
    const x0 = (W - (cards * cw + (cards - 1) * gap)) / 2;
    if (y >= 290 && y <= 420) {
      for (let i = 0; i < cards; i++) {
        if (x >= x0 + i * (cw + gap) && x <= x0 + i * (cw + gap) + cw) {
          game.loadContract(i);
          return;
        }
      }
    }
  });

  // ---- scoring -----------------------------------------------------------
  function tallyScore() {
    const zone = game.world.stats.zoneMass;
    const collateral = game.world.stats.collateralMass;
    const raw = Math.round(zone * 10 - collateral * 15 - game.spent * 0.2 + game.world.stats.breaks * 2);
    return Math.max(0, raw);
  }

  function finishContract(won) {
    game.over = true;
    game.won = won;
    game.mode = 'over';
    game.score = tallyScore();
    game.stars = won ? (game.spent <= game.contract.budget * 0.6 && game.world.stats.collateralMass < 3 ? 3 : game.world.stats.collateralMass < 8 ? 2 : 1) : 0;
    if (game.score > game.best) game.best = game.score;
    if (won) audio.win();
  }

  // ---- main loop ---------------------------------------------------------
  let last = performance.now();
  let radioTimer = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.paused && !game.frozen && game.mode !== 'menu') {
      stepWorld(game.world, dt, game.rng);
      game.input.applyGrab();
      // the crane follows the pointer while aiming
      if (game.ball) {
        game.ball.anchor.x = game.input.craneX;
        game.ball.anchor.px = game.input.craneX;
      }
      // score the pit as rubble settles
      zoneSweep(game.world, game.zone || { x: 520, w: 300 });
      game.hottest = hottestBeam(game.world).ratio;
      // crack sounds on fresh breaks
      if (game.world.stats.breaks > game.lastBreakCount) {
        audio.crack(700);
        game.lastBreakCount = game.world.stats.breaks;
      }
      // radio chatter rotates while the job runs
      radioTimer += dt;
      if (game.contract && radioTimer > 14) {
        radioTimer = 0;
        const lines = game.contract.radio;
        game.radioLine = lines[Math.floor(Math.random() * lines.length)];
        audio.radio();
      }
      // contract clock and end conditions
      if (game.mode === 'contract') {
        game.timeLeft -= dt;
        const done = game.tasks().every((t) => t.done);
        if (done) finishContract(true);
        else if (game.timeLeft <= 0) finishContract(game.world.stats.zoneMass >= game.contract.targetMass * 0.6);
      }
    }
    // clouds drift even on the menu
    for (const c of game.clouds) {
      c.x += c.v * dt;
      if (c.x > W + 120) c.x = -120;
    }
    drawWorld(ctx, game);
    drawHud(ctx, game);
    requestAnimationFrame(frame);
  }

  // menu backdrop: a quiet yard behind the title
  game.backToMenu();
  // a scripted scene for screenshots, or a straight start for players
  if (shot) {
    applyShot(game, shot);
  }
  requestAnimationFrame(frame);
  return game;
}
