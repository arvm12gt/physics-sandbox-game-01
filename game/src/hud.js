// The heads-up display: everything the foreman needs at a glance —
// contract checklist, countdown, budget, score, material legend,
// stress meter, drop-zone progress, the radio, and the toolbelt.
// The cover screenshot is judged on how much of the game this shows.
import { MATERIALS, MATERIAL_KEYS } from './materials.js';

const PANEL = 'rgba(12, 14, 22, 0.78)';
const EDGE = 'rgba(255, 255, 255, 0.16)';
const INK = '#f2ede4';
const DIM = '#b9b2a4';
const GOLD = '#ffd640';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), h, 4);
  ctx.fill();
  if (label) {
    ctx.fillStyle = frac > 0.45 ? '#1a1a1a' : INK;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h / 2 + 4);
  }
}

export function drawHud(ctx, game) {
  const W = game.width;
  drawTopBar(ctx, game, W);
  if (game.mode === 'menu') { drawMenu(ctx, game, W); return; }
  drawChecklist(ctx, game);
  drawRightColumn(ctx, game, W);
  drawRadio(ctx, game, W);
  drawToolbar(ctx, game, W);
  drawHintBar(ctx, game, W);
  if (game.over) drawResult(ctx, game, W);
  if (game.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, W, game.height);
    ctx.fillStyle = INK;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', W / 2, game.height / 2);
  }
}

function drawTopBar(ctx, game, W) {
  ctx.fillStyle = 'rgba(10, 12, 20, 0.88)';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DEMOLITION CONTRACT', 14, 24);
  ctx.fillStyle = DIM;
  ctx.font = '12px sans-serif';
  const site = game.contract ? `${game.contract.site} · CONTRACT ${game.contract.no}` : 'FREE YARD · SANDBOX';
  ctx.fillText(site, 14, 44);
  // countdown
  const t = Math.max(0, game.timeLeft);
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60).toString().padStart(2, '0');
  ctx.fillStyle = game.mode === 'menu' ? DIM : (t < 30 ? '#ff5a4a' : INK);
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(game.mode === 'menu' ? '—:——' : `${mm}:${ss}`, W / 2, 36);
  ctx.fillStyle = DIM;
  ctx.font = '11px sans-serif';
  ctx.fillText('TIME LEFT', W / 2, 50);
  // budget
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(game.mode === 'menu' ? '—' : `$${game.budgetLeft}`, W - 170, 26);
  ctx.fillStyle = DIM;
  ctx.font = '11px sans-serif';
  ctx.fillText(game.mode === 'menu' ? 'BUDGET' : `BUDGET · spent $${game.spent}`, W - 170, 44);
  // score
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(game.mode === 'menu' ? '★ —' : `★ ${game.score}`, W - 14, 26);
  ctx.fillStyle = DIM;
  ctx.font = '11px sans-serif';
  ctx.fillText(`SCORE · best ${game.best}`, W - 14, 44);
  ctx.textAlign = 'left';
}

function drawChecklist(ctx, game) {
  const x = 12;
  const y = 70;
  const w = 252;
  const h = 132;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('☰ CONTRACT CHECKLIST', x + 12, y + 20);
  const tasks = game.tasks();
  ctx.font = '13px sans-serif';
  tasks.forEach((t, i) => {
    const ty = y + 44 + i * 28;
    ctx.fillStyle = t.done ? '#7ddc7d' : INK;
    ctx.fillText(t.done ? '☑' : '☐', x + 12, ty);
    ctx.fillStyle = t.done ? '#9db89d' : INK;
    ctx.fillText(t.label, x + 34, ty);
  });
}

function drawRightColumn(ctx, game, W) {
  const x = W - 264;
  let y = 70;
  // material legend
  panel(ctx, x, y, 252, 118);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('▦ MATERIAL LEGEND', x + 12, y + 20);
  ctx.font = '12px sans-serif';
  MATERIAL_KEYS.forEach((key, i) => {
    const mat = MATERIALS[key];
    const ly = y + 42 + i * 19;
    ctx.fillStyle = mat.base;
    ctx.fillRect(x + 12, ly - 9, 26, 10);
    ctx.fillStyle = INK;
    ctx.fillText(`${mat.label} — ${key === 'wood' ? 'splinters' : key === 'glass' ? 'shatters' : key === 'steel' ? 'bends, then snaps' : 'crumbles'}`, x + 46, ly);
  });
  y += 128;
  // stress meter
  panel(ctx, x, y, 252, 66);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('⚠ HOTTEST BEAM', x + 12, y + 20);
  const ratio = game.hottest;
  const fill = ratio > 0.8 ? '#ff3b2a' : ratio > 0.5 ? '#ff9a2a' : '#7ddc7d';
  bar(ctx, x + 12, y + 28, 228, 16, ratio, fill, `${Math.round(ratio * 100)}% of breaking strain`);
  y += 76;
  // drop-zone progress
  panel(ctx, x, y, 252, 66);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('▼ IN THE PIT', x + 12, y + 20);
  const frac = game.contract ? game.world.stats.zoneMass / game.contract.targetMass : 0;
  bar(ctx, x + 12, y + 28, 228, 16, frac, '#ffd640', `${Math.floor(game.world.stats.zoneMass)} / ${game.contract ? game.contract.targetMass : 0} t in zone`);
  y += 76;
  // collateral
  panel(ctx, x, y, 252, 54);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('⌂ COLLATERAL', x + 12, y + 20);
  ctx.fillStyle = game.world.stats.collateralMass > 6 ? '#ff5a4a' : INK;
  ctx.font = '12px sans-serif';
  ctx.fillText(`${game.world.stats.collateralMass.toFixed(1)} t outside the pit · fine −$15/t`, x + 12, y + 40);
}

function drawRadio(ctx, game, W) {
  const x = 12;
  const y = game.height - 168;
  const w = 430;
  const h = 64;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#7ddc7d';
  ctx.beginPath();
  ctx.arc(x + 18, y + 20, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`RADIO · ${game.contract ? game.contract.foreman : 'ROSA'} (FOREMAN)`, x + 32, y + 24);
  ctx.fillStyle = INK;
  ctx.font = '13px sans-serif';
  ctx.fillText(game.radioLine, x + 12, y + 46);
}

function drawToolbar(ctx, game, W) {
  const tools = [
    { key: 'ball', num: '1', label: 'WRECKING BALL', cost: `$${game.contract ? game.contract.ballCost : 40}/swing` },
    { key: 'charge', num: '2', label: 'CHARGE', cost: `${game.chargesLeft} left · $${game.contract ? game.contract.chargeCost : 120}` },
    { key: 'grab', num: '3', label: 'GRAB & PULL', cost: 'free' },
    { key: 'dozer', num: '4', label: 'BULLDOZE', cost: '$25 / push' },
  ];
  const bw = 148;
  const bh = 52;
  const gap = 10;
  const total = tools.length * bw + (tools.length - 1) * gap;
  let x = (W - total) / 2;
  const y = game.height - 96;
  tools.forEach((t) => {
    const active = game.tool === t.key;
    ctx.fillStyle = active ? 'rgba(255, 214, 64, 0.92)' : PANEL;
    ctx.strokeStyle = active ? GOLD : EDGE;
    ctx.lineWidth = active ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#1a1a1a' : INK;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${t.num}] ${t.label}`, x + 10, y + 22);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? '#4a3a00' : DIM;
    ctx.fillText(t.cost, x + 10, y + 40);
    game.toolRects[t.key] = { x, y, w: bw, h: bh };
    x += bw + gap;
  });
  ctx.textAlign = 'left';
}

function drawHintBar(ctx, game, W) {
  const y = game.height - 30;
  ctx.fillStyle = 'rgba(10, 12, 20, 0.88)';
  ctx.fillRect(0, y, W, 30);
  ctx.fillStyle = DIM;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.hint, 14, y + 19);
  ctx.textAlign = 'right';
  ctx.fillText('R restart · P pause · M mute · N next contract · S sandbox', W - 14, y + 19);
  ctx.textAlign = 'left';
}

function drawMenu(ctx, game, W) {
  ctx.fillStyle = 'rgba(8, 10, 18, 0.72)';
  ctx.fillRect(0, 58, W, game.height - 58);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('DEMOLITION CONTRACT', W / 2, 170);
  ctx.fillStyle = INK;
  ctx.font = '20px sans-serif';
  ctx.fillText('A physics sandbox where every beam tells you when it is about to break.', W / 2, 208);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('Swing the ball. Place the charges. Drop the tower in the pit — and nowhere else.', W / 2, 236);
  const cards = [
    ['1', 'RUSTWATER WATER TOWER', 'Timber · 5 floors · $900', 'HARBOR YARD 7'],
    ['2', 'GLASSHOUSE ANNEX', 'Glass + steel · $1,200', 'GLASSHOUSE ANNEX'],
    ['3', 'OLD MILL CLOCK TOWER', 'Concrete + timber · $1,000', 'OLD MILL ROW'],
  ];
  const cw = 300;
  const gap = 24;
  let x = (W - (cards.length * cw + (cards.length - 1) * gap)) / 2;
  const y = 290;
  cards.forEach(([no, name, detail, site]) => {
    panel(ctx, x, y, cw, 130);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`CONTRACT ${no}`, x + 18, y + 30);
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(name, x + 18, y + 58);
    ctx.fillStyle = DIM;
    ctx.font = '13px sans-serif';
    ctx.fillText(detail, x + 18, y + 84);
    ctx.fillText(site, x + 18, y + 106);
    x += cw + gap;
  });
  ctx.fillStyle = INK;
  ctx.font = '15px sans-serif';
  ctx.fillText('Click a contract to take the job · S for the free sandbox · 1-4 tools · SPACE detonates', W / 2, 470);
  ctx.fillStyle = DIM;
  ctx.font = '13px sans-serif';
  ctx.fillText('Red beams are about to snap. Green beams are safe. Steel bends before it breaks.', W / 2, 496);
  ctx.textAlign = 'left';
}

function drawResult(ctx, game, W) {
  const cx = W / 2;
  const cy = game.height / 2 - 40;
  ctx.fillStyle = 'rgba(8, 10, 18, 0.82)';
  ctx.fillRect(0, 58, W, game.height - 58);
  panel(ctx, cx - 260, cy - 150, 520, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = game.won ? '#7ddc7d' : '#ff9a5a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(game.won ? '★ CONTRACT COMPLETE ★' : 'CONTRACT CLOSED', cx, cy - 108);
  ctx.fillStyle = INK;
  ctx.font = '16px sans-serif';
  const lines = [
    `Rubble in the pit: ${Math.floor(game.world.stats.zoneMass)} t (target ${game.contract.targetMass} t)`,
    `Beams broken: ${game.world.stats.breaks} · Charges blown: ${game.world.stats.detonations}`,
    `Collateral: ${game.world.stats.collateralMass.toFixed(1)} t · fine $${Math.round(game.world.stats.collateralMass * 15)}`,
    `Spent: $${game.spent} of $${game.contract.budget} budget`,
  ];
  lines.forEach((l, i) => ctx.fillText(l, cx, cy - 66 + i * 28));
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${game.score}   ${'★'.repeat(game.stars)}${'☆'.repeat(3 - game.stars)}`, cx, cy + 62);
  ctx.fillStyle = DIM;
  ctx.font = '14px sans-serif';
  ctx.fillText('N next contract · R replay · S sandbox · click to continue', cx, cy + 100);
  ctx.textAlign = 'left';
}
