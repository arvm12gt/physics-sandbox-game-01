// The four demolition materials. Each one breaks differently, and the
// player can read the difference at a glance: colour, break strain,
// what it leaves behind, and how it sounds when it goes.
export const MATERIALS = {
  wood: {
    key: 'wood',
    label: 'TIMBER',
    base: '#b07a3f',
    dark: '#7d5426',
    light: '#d9a35f',
    density: 1.0,
    // Timber splinters: it bends a little, then snaps into long shards.
    breakStrain: 0.055,
    yieldStrain: 0.035,
    shardCount: 5,
    shardSize: [3, 9],
    debrisMass: 2.2,
    thud: 220,
  },
  glass: {
    key: 'glass',
    label: 'GLASS',
    base: '#9fd8e8',
    dark: '#5aa7bd',
    light: '#d6f2fa',
    density: 0.7,
    // Glass barely bends at all: it shatters into many tiny bright shards.
    breakStrain: 0.014,
    yieldStrain: 0.014,
    shardCount: 11,
    shardSize: [2, 5],
    debrisMass: 1.5,
    thud: 980,
  },
  steel: {
    key: 'steel',
    label: 'STEEL',
    base: '#8b98a8',
    dark: '#5b6675',
    light: '#c3cedb',
    density: 2.2,
    // Steel yields first: it stretches and stays bent, and only snaps
    // after a long pull. Bent steel still holds, weakly.
    breakStrain: 0.13,
    yieldStrain: 0.045,
    shardCount: 2,
    shardSize: [3, 6],
    debrisMass: 4.5,
    thud: 130,
  },
  concrete: {
    key: 'concrete',
    label: 'CONCRETE',
    base: '#a9a49b',
    dark: '#7e7a72',
    light: '#cfccc4',
    density: 1.8,
    // Concrete crumbles: it cracks, sheds grey chunks, then gives way.
    breakStrain: 0.028,
    yieldStrain: 0.02,
    shardCount: 7,
    shardSize: [3, 8],
    debrisMass: 4.0,
    thud: 90,
  },
};

export const MATERIAL_KEYS = ['wood', 'glass', 'steel', 'concrete'];

// Stress colour: a beam at rest reads cool green, warms through amber,
// and glows red as it nears its breaking strain.
export function stressColor(material, ratio) {
  const t = Math.max(0, Math.min(1, ratio));
  const base = MATERIALS[material].base;
  const r0 = parseInt(base.slice(1, 3), 16);
  const g0 = parseInt(base.slice(3, 5), 16);
  const b0 = parseInt(base.slice(5, 7), 16);
  let r, g, b;
  if (t < 0.5) {
    const k = t / 0.5;
    r = Math.round(r0 + (250 - r0) * k);
    g = Math.round(g0 + (190 - g0) * k);
    b = Math.round(b0 + (40 - b0) * k);
  } else {
    const k = (t - 0.5) / 0.5;
    r = 250;
    g = Math.round(190 - 150 * k);
    b = Math.round(40 - 25 * k);
  }
  return `rgb(${r},${g},${b})`;
}
