// enemies.js — 18 original abyss creatures: 12 regulars, 3 elites, 3 bosses.
// A move is a bundle of fields the combat resolver applies together:
//   dmg/hits — attack on the keeper; block — Shell for itself
//   status/amt — debuff on the keeper; selfStatus/selfAmt — buff on itself
//   summon — id of a creature it calls; heal — HP restored; charge — telegraph
// pattern cycles move indices; null means weighted-random with no repeats
// of the same debuff twice running. Bosses gain phase triggers by HP share.

const E = (id, name, act, tier, hp, art, palette, scale, moves, pattern, extra = {}) =>
  ({ id, name, act, tier, hp, art, palette, scale, moves, pattern, ...extra });

export const ENEMIES = [
  // ---- Act I · The Flooded Stair ----
  E('jelly', 'Gloom Jelly', 1, 'normal', 26, 'jelly', ['#5b4a8a', '#9d8cff', '#cfc4ff'], 1.0, [
    { dmg: 6, label: 'Sting' },
    { status: 'dimmed', amt: 1, label: 'Murky Veil' },
    { dmg: 4, hits: 2, label: 'Twin Lash' },
  ], [0, 1, 2, 0]),
  E('crab', 'Barnacle Crab', 1, 'normal', 34, 'crab', ['#8a4a3a', '#d98a5f', '#ffd9a0'], 1.05, [
    { block: 8, selfStatus: 'radiance', selfAmt: 1, label: 'Harden' },
    { dmg: 9, label: 'Claw Snap' },
    { dmg: 6, block: 5, label: 'Guarded Pinch' },
  ], [0, 1, 2, 1]),
  E('acolyte', 'Drowned Acolyte', 1, 'normal', 30, 'acolyte', ['#2e5a5e', '#57b8a6', '#b8ffe9'], 1.0, [
    { selfStatus: 'radiance', selfAmt: 2, label: 'Dark Liturgy' },
    { dmg: 7, label: 'Censer Swing' },
    { status: 'exposed', amt: 1, dmg: 4, label: 'Mark of Tides' },
  ], [0, 1, 2, 1]),
  E('moth', 'Lantern Moth', 1, 'normal', 24, 'moth', ['#7a5a2e', '#e8b45a', '#ffe9b0'], 0.95, [
    { dmg: 3, hits: 3, label: 'Wing Buffet' },
    { status: 'exposed', amt: 2, label: 'Dust of Hours' },
    { dmg: 8, label: 'Dive at the Light' },
  ], [0, 2, 1, 0]),

  // ---- Act II · The Sunken Gallery ----
  E('eel', 'Brine Eel', 2, 'normal', 42, 'eel', ['#1f6e5a', '#3fd9a4', '#c2ffe2'], 1.05, [
    { dmg: 6, status: 'venom', amt: 2, label: 'Venom Bite' },
    { dmg: 11, label: 'Coil Crush' },
    { block: 9, label: 'Slip Away' },
  ], [0, 1, 0, 2]),
  E('wraith', 'Gallery Wraith', 2, 'normal', 46, 'wraith', ['#3a3f6e', '#7f8cff', '#dfe4ff'], 1.1, [
    { charge: true, label: 'Gathering Cold' },
    { dmg: 18, label: 'Portrait\u2019s Grasp' },
    { status: 'brittle', amt: 2, label: 'Crack the Shell' },
  ], [2, 0, 1, 2]),
  E('golem', 'Coral Golem', 2, 'normal', 58, 'golem', ['#6e4a5e', '#e88ab0', '#ffd3e4'], 1.15, [
    { block: 12, label: 'Reef Wall' },
    { dmg: 13, label: 'Coral Fist' },
    { dmg: 7, block: 7, label: 'Living Breakwater' },
  ], [0, 1, 2, 1]),
  E('choir', 'Choir of Teeth', 2, 'normal', 38, 'choir', ['#5e2e4a', '#c9578a', '#ffc4dc'], 1.05, [
    { dmg: 5, hits: 2, label: 'Harmony of Bites' },
    { summon: 'jelly', label: 'Call the Small Ones' },
    { selfStatus: 'radiance', selfAmt: 2, label: 'Crescendo' },
  ], [0, 2, 0, 1]),

  // ---- Act III · The Drowned Crown ----
  E('revenant', 'Crown Revenant', 3, 'normal', 62, 'revenant', ['#4a3a6e', '#a88aff', '#e6dcff'], 1.1, [
    { status: 'exposed', amt: 2, dmg: 6, label: 'Royal Decree' },
    { dmg: 15, label: 'Sceptre of Rust' },
    { block: 10, selfStatus: 'radiance', selfAmt: 1, label: 'Courtly Guard' },
  ], [0, 1, 2, 1]),
  E('serpent', 'Abyssal Serpent', 3, 'normal', 66, 'serpent', ['#14524a', '#2fd9c4', '#b8fff2'], 1.15, [
    { dmg: 7, status: 'venom', amt: 3, label: 'Fang of the Deep' },
    { dmg: 5, hits: 3, label: 'Triple Strike' },
    { charge: true, label: 'Coiling' },
    { dmg: 20, label: 'Devouring Lunge' },
  ], [0, 1, 2, 3]),
  E('hollow', 'Hollow Keeper', 3, 'normal', 58, 'hollow', ['#2e2a3a', '#8a7fb8', '#ffd98a'], 1.1, [
    { status: 'dimmed', amt: 2, label: 'Snuff the Wick' },
    { dmg: 12, heal: 6, label: 'Steal the Flame' },
    { selfStatus: 'radiance', selfAmt: 3, label: 'Borrowed Light' },
  ], [0, 1, 2, 1]),
  E('leviathan', 'Starless Leviathan', 3, 'normal', 84, 'leviathan', ['#1a2e4a', '#4a7fc9', '#bcd9ff'], 1.3, [
    { dmg: 14, label: 'Tidal Slam' },
    { charge: true, label: 'The Water Recedes' },
    { dmg: 24, label: 'Tsunami Maw' },
    { block: 14, label: 'Armoured Deep' },
  ], [0, 3, 1, 2]),

  // ---- Elites ----
  E('belldiver', 'The Bell Diver', 1, 'elite', 68, 'belldiver', ['#6e5a2e', '#d9a84a', '#ffe9b8'], 1.25, [
    { dmg: 10, label: 'Anchor Chain' },
    { block: 14, selfStatus: 'radiance', selfAmt: 1, label: 'Seal the Helmet' },
    { dmg: 6, hits: 2, status: 'brittle', amt: 1, label: 'Pressure Cracks' },
  ], [0, 1, 2, 0, 2]),
  E('mothmother', 'Mother of Moths', 2, 'elite', 84, 'mothmother', ['#5e3a6e', '#c98aff', '#f0dcff'], 1.3, [
    { summon: 'moth', label: 'Release the Brood' },
    { dmg: 8, hits: 2, label: 'Wingstorm' },
    { status: 'exposed', amt: 2, selfStatus: 'radiance', selfAmt: 2, label: 'Dust and Fury' },
  ], [0, 1, 2, 1]),
  E('warden', 'The Gilded Warden', 3, 'elite', 110, 'warden', ['#6e4a1f', '#e8b45a', '#fff0c4'], 1.35, [
    { dmg: 16, label: 'Judgement' },
    { block: 18, label: 'Golden Aegis' },
    { dmg: 9, hits: 2, status: 'dimmed', amt: 1, label: 'Twin Verdicts' },
  ], [0, 1, 2, 0]),

  // ---- Bosses ----
  E('floodgate', 'Keeper of the Floodgate', 1, 'boss', 95, 'floodgate', ['#1f4a5e', '#3fa8c9', '#c4f0ff'], 1.5, [
    { dmg: 12, label: 'Gate Slam' },
    { summon: 'crab', label: 'Open the Sluice' },
    { block: 16, selfStatus: 'radiance', selfAmt: 2, label: 'Raise the Waters' },
    { dmg: 8, hits: 2, label: 'Twin Currents' },
  ], [0, 2, 3, 1, 0, 3], {
    phases: [
      { at: 0.5, banner: 'The Floodgate groans — the waters rise!', selfStatus: 'radiance', selfAmt: 3, block: 20 },
    ],
  }),
  E('sunkenchoir', 'The Sunken Choir', 2, 'boss', 132, 'sunkenchoir', ['#3a1f5e', '#9d6aff', '#e6d9ff'], 1.55, [
    { dmg: 9, hits: 2, label: 'Dissonance' },
    { summon: 'choir', label: 'Swell the Chorus' },
    { status: 'dimmed', amt: 2, status2: 'exposed', amt2: 1, label: 'Song of Sinking' },
    { charge: true, label: 'The Final Note Builds' },
    { dmg: 26, label: 'Crescendo of the Deep' },
  ], [0, 2, 1, 0, 3, 4], {
    phases: [
      { at: 0.66, banner: 'The Choir finds its harmony!', selfStatus: 'radiance', selfAmt: 2 },
      { at: 0.33, banner: 'A thousand drowned voices scream!', summon: 'jelly', selfStatus: 'radiance', selfAmt: 2 },
    ],
  }),
  E('drownedcrown', 'THE DROWNED CROWN', 3, 'boss', 188, 'crown', ['#2e1f4a', '#b48aff', '#ffe9a8'], 1.7, [
    { dmg: 14, status: 'exposed', amt: 1, label: 'Decree of the Deep' },
    { dmg: 10, hits: 2, label: 'Twin Tides' },
    { block: 22, selfStatus: 'radiance', selfAmt: 2, label: 'Throne of Coral' },
    { charge: true, label: 'The Crown Descends' },
    { dmg: 28, label: 'LUMENFALL' },
  ], [0, 1, 2, 0, 3, 4], {
    phases: [
      { at: 0.66, banner: 'Phase II — the Crown remembers its kingdom!', selfStatus: 'radiance', selfAmt: 3, summon: 'revenant' },
      { at: 0.33, banner: 'Phase III — darkness itself takes the throne!', selfStatus: 'radiance', selfAmt: 3, block: 30 },
    ],
  }),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter tables: which creatures may appear together, by act and node kind.
export function rollEncounter(rng, act, kind, floor) {
  if (kind === 'boss') return [ENEMIES.find((e) => e.tier === 'boss' && e.act === act).id];
  if (kind === 'elite') {
    const elite = ENEMIES.find((e) => e.tier === 'elite' && e.act === act).id;
    return act >= 2 && rng.chance(0.5) ? [elite, rng.pick(normalPool(act))] : [elite];
  }
  const pool = normalPool(act);
  const count = floor <= 1 ? rng.int(1, 2) : [1, 2, 2, 3][rng.int(0, 3)];
  const group = [];
  for (let i = 0; i < count; i++) group.push(rng.pick(pool));
  return group;
}

function normalPool(act) {
  return ENEMIES.filter((e) => e.tier === 'normal' && e.act === act).map((e) => e.id);
}

// HP/damage scaling so later acts and deeper floors stay threatening.
export function scaleFor(act, floor, tier) {
  const hpMult = 1 + (act - 1) * 0.07 + floor * 0.008;
  const dmgBonus = Math.floor((act - 1) + floor / 8) + (tier === 'boss' ? act - 1 : 0);
  return { hpMult, dmgBonus };
}
