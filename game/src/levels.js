// The contracts: three demolition jobs and one free yard.
// Each contract names its site, its tower, its drop zone, its budget and
// the crew chatter that plays while the player works.
//
// Structures sit 4 px above the ground line: a particle resting on the
// ground is pushed up by its own radius, so a tower built flush to the
// ground would spend its life compressed and shatter its own base.
// Pieces stacked on other pieces are welded to them with short beams,
// never left to balance on a point.
import { makeRng } from './rng.js';
import { addPanel, addTower, addParticle, addBeam } from './physics.js';

export const SITES = {
  yard: 'HARBOR YARD 7',
  mill: 'OLD MILL ROW',
  glasshouse: 'GLASSHOUSE ANNEX',
};

export const CONTRACTS = [
  {
    id: 'c1',
    no: 1,
    name: 'RUSTWATER WATER TOWER',
    site: SITES.yard,
    brief: 'Drop the old timber tower into the marked pit. Keep the red-brick storehouse standing.',
    foreman: 'ROSA',
    radio: [
      'Rosa: Timber first — it splinters, it does not bend.',
      'Rosa: Watch the red beams. Red means it is about to go.',
      'Rosa: Pit is marked yellow. Everything in the pit counts.',
    ],
    budget: 900,
    timeLimit: 180,
    targetMass: 16,
    ballCost: 40,
    chargeCost: 120,
    charges: 3,
    seed: 101,
    build(world) {
      const g = world.groundY - 4;
      const tower = addTower(world, 430, g, 5, 150, 62, 'wood', { braced: true });
      // a glass lookout cabin on steel brackets on the crown
      const cabin = addPanel(world, 430, g - 5 * 62 - 28, 96, 56, 'glass', { thickness: 6 });
      addBeam(world, cabin.bl, tower[4].tl, 'steel', { thickness: 4 });
      addBeam(world, cabin.br, tower[4].tr, 'steel', { thickness: 4 });
      // the protected storehouse: knock it and the client fines you
      addTower(world, 880, g, 2, 170, 80, 'concrete', { braced: true, thickness: 9 });
      return { towerX: 430, zone: { x: 520, w: 300 } };
    },
  },
  {
    id: 'c2',
    no: 2,
    name: 'GLASSHOUSE ANNEX',
    site: SITES.glasshouse,
    brief: 'Glass shatters, steel bends. Bring the annex down left, into the pit — not onto the crane rail.',
    foreman: 'ROSA',
    radio: [
      'Rosa: Glass goes at the first hard look. Do not tap it twice.',
      'Rosa: Steel will bend before it breaks. Use that.',
      'Rosa: Left pit, people. The rail stays clear.',
    ],
    budget: 1200,
    timeLimit: 210,
    targetMass: 24,
    ballCost: 40,
    chargeCost: 150,
    charges: 4,
    seed: 202,
    build(world) {
      const g = world.groundY - 4;
      // steel frame with glass infill — the pretty one
      const frame = addTower(world, 620, g, 4, 170, 66, 'steel', { braced: true });
      for (const panel of frame) {
        addBeam(world, panel.tl, panel.br, 'glass', { thickness: 5, group: panel.group });
        addBeam(world, panel.tr, panel.bl, 'glass', { thickness: 5, group: panel.group });
      }
      // glass crown on steel brackets on the top floor
      const crown = addPanel(world, 620, g - 4 * 66 - 26, 120, 52, 'glass', { thickness: 5 });
      addBeam(world, crown.bl, frame[3].tl, 'steel', { thickness: 4 });
      addBeam(world, crown.br, frame[3].tr, 'steel', { thickness: 4 });
      // concrete base plinth that must be cracked open
      addPanel(world, 620, g - 22, 200, 44, 'concrete', { thickness: 9 });
      // protected crane rail shed on the right
      addPanel(world, 980, g - 36, 150, 72, 'wood', { thickness: 8 });
      return { towerX: 620, zone: { x: 280, w: 300 } };
    },
  },
  {
    id: 'c3',
    no: 3,
    name: 'OLD MILL CLOCK TOWER',
    site: SITES.mill,
    brief: 'The big one: concrete core, timber crown. Tight budget, tighter pit. No excuses.',
    foreman: 'MARCO',
    radio: [
      'Marco: Concrete crumbles, it never bounces. Plan the fall.',
      'Marco: Two charges left after this one. Make them count.',
      'Marco: The clock face is glass. It will rain. Mind your head.',
    ],
    budget: 1000,
    timeLimit: 240,
    targetMass: 26,
    ballCost: 50,
    chargeCost: 180,
    charges: 3,
    seed: 303,
    build(world) {
      const g = world.groundY - 4;
      const core = addTower(world, 480, g, 3, 190, 70, 'concrete', { braced: true });
      const crown = addTower(world, 480, g - 3 * 70, 3, 150, 60, 'wood', { braced: true });
      // steel tie-rods pinning the timber crown to the concrete core
      addBeam(world, crown[0].bl, core[2].tl, 'steel', { thickness: 5 });
      addBeam(world, crown[0].br, core[2].tr, 'steel', { thickness: 5 });
      // glass clock face on steel brackets on the crown
      const face = addPanel(world, 480, g - 3 * 70 - 3 * 60 - 30, 110, 60, 'glass', { thickness: 5 });
      addBeam(world, face.bl, crown[2].tl, 'steel', { thickness: 4 });
      addBeam(world, face.br, crown[2].tr, 'steel', { thickness: 4 });
      // protected mill house on the right
      addTower(world, 940, g, 2, 180, 84, 'concrete', { braced: true, thickness: 9 });
      return { towerX: 480, zone: { x: 600, w: 320 } };
    },
  },
];

export function buildContract(world, contract) {
  const rng = makeRng(contract.seed);
  const info = contract.build(world);
  return { rng, ...info };
}

// Free yard: an empty lot, a spawn toolbar, and gravity to play with.
export function buildSandbox(world, rng) {
  const g = world.groundY - 4;
  addTower(world, 330, g, 2, 150, 80, 'wood', { braced: true, thickness: 8 });
  addTower(world, 700, g, 3, 130, 58, 'concrete', { braced: true });
  addPanel(world, 1000, g - 30, 120, 60, 'glass', { thickness: 6 });
  return { towerX: 700, zone: { x: 520, w: 300 } };
}
