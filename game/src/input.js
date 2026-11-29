// Mouse and keyboard: aim the crane, swing the ball, place charges,
// grab a beam and pull. Every tool spends budget, so every click is a
// decision the HUD prices for you.
export function makeInput(canvas, game) {
  const state = {
    mouseX: 0, mouseY: 0, down: false,
    grabbed: null, // particle held by the grab tool
    aiming: false,
    craneX: 640,
  };
  const rect = () => canvas.getBoundingClientRect();
  function toGame(e) {
    const r = rect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }
  function nearestParticle(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const p of game.world.particles) {
      if (p.pinned || p.dead) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }
  canvas.addEventListener('pointerdown', (e) => {
    game.audio.unlock();
    const { x, y } = toGame(e);
    state.mouseX = x;
    state.mouseY = y;
    state.down = true;
    if (game.over) return;
    // clicks on the HUD toolbar switch tools before touching the world
    const tool = game.hudHit(x, y);
    if (tool) { game.selectTool(tool); return; }
    if (game.mode === 'sandbox' && game.sandboxHit(x, y)) return;
    if (game.tool === 'grab') {
      state.grabbed = nearestParticle(x, y, 42);
    } else if (game.tool === 'charge') {
      game.placeCharge(x, y);
    } else if (game.tool === 'dozer') {
      game.doze(x, y);
    } else if (game.tool === 'ball') {
      state.aiming = true;
      state.craneX = x;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = toGame(e);
    state.mouseX = x;
    state.mouseY = y;
    if (state.aiming) state.craneX = x;
  });
  window.addEventListener('pointerup', () => {
    if (state.aiming) game.releaseBall();
    state.aiming = false;
    state.down = false;
    state.grabbed = null;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === '1') game.selectTool('ball');
    if (e.key === '2') game.selectTool('charge');
    if (e.key === '3') game.selectTool('grab');
    if (e.key === '4') game.selectTool('dozer');
    if (e.key === ' ') { e.preventDefault(); game.detonatePlaced(); }
    if (e.key === 'r' || e.key === 'R') game.restart();
    if (e.key === 'p' || e.key === 'P') game.togglePause();
    if (e.key === 'm' || e.key === 'M') game.toggleMute();
    if (e.key === 'n' || e.key === 'N') game.nextContract();
    if (e.key === 's' || e.key === 'S') game.toggleSandbox();
    if (e.key === 'Escape') game.backToMenu();
  });
  // Each frame the grab tool drags its particle toward the pointer.
  state.applyGrab = () => {
    const g = state.grabbed;
    if (!g || g.dead) return;
    const k = 0.35;
    g.px += (state.mouseX - g.x) * k * 0.16;
    g.py += (state.mouseY - g.y) * k * 0.16;
    g.x += (state.mouseX - g.x) * k;
    g.y += (state.mouseY - g.y) * k;
  };
  return state;
}
