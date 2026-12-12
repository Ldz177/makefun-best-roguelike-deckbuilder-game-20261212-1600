// relics.js — 18 keeper's relics. Effects hook into combat/run events by id;
// the resolver in main.js checks `hasRelic(run, 'brassWick')` at each hook
// point (start of combat/turn, on kill, shop pricing, rest, death...).

const R = (id, name, icon, hue, text) => ({ id, name, icon, hue, text });

export const RELICS = [
  R('brassWick', 'Brass Wick', 'flame', 42, 'Gain 1 extra Glow every turn.'),
  R('tidePearl', 'Tide Pearl', 'drop', 195, 'Draw 2 extra cards on the first turn of combat.'),
  R('emberLocket', 'Ember Locket', 'heart', 18, 'Scorch you apply is +1.'),
  R('saltCharm', 'Salt Charm', 'star', 210, 'Heal 6 HP after every combat.'),
  R('gullFeather', 'Gull Feather', 'leaf', 150, 'Shop prices are 20% lower.'),
  R('ironBarnacle', 'Iron Barnacle', 'shell', 170, 'Start each combat with 10 Shell.'),
  R('mothLantern', 'Moth Lantern', 'eye', 48, 'Your first attack each combat deals +8 damage.'),
  R('diversBell', "Diver's Bell", 'gate', 205, 'Resting heals 50% more.'),
  R('gildedHook', 'Gilded Hook', 'hook', 45, 'Gain 25% more gold from battles.'),
  R('venomVial', 'Venom Vial', 'needle', 130, 'At combat start, apply 2 Venom to ALL enemies.'),
  R('mirrorShard', 'Mirror Shard', 'prism', 280, 'Keep half your Shell between turns.'),
  R('lastMatch', 'The Last Match', 'flame', 28, 'Once per run, survive death at 30% HP.'),
  R('coralCrown', 'Coral Crown', 'crown', 330, 'Start each combat with 1 Radiance.'),
  R('abyssalCompass', 'Abyssal Compass', 'target', 190, 'Events grant 40 extra gold when they pay out.'),
  R('pocketTide', 'Pocket Tide', 'spiral', 200, 'Every 3rd card you play each turn, draw 1.'),
  R('stormGlass', 'Storm Glass', 'moon', 230, 'If you end your turn with no Shell, gain 6 Shell.'),
  R('keepersKey', "Keeper's Key", 'gear', 52, 'Card removal at shops is free. Treasure holds +60 gold.'),
  R('deepLantern', 'Deep Lantern', 'sun', 40, '+12 Max HP. Heal 12 HP when taken.'),
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

// n relics the keeper does not own yet, for treasure/elite/shop offers.
export function rollRelics(rng, run, n) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  return rng.sample(pool, Math.min(n, pool.length));
}

// Immediate on-pickup effects; ongoing ones live at their hook points.
export function applyRelicPickup(run, id) {
  if (id === 'deepLantern') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
}
