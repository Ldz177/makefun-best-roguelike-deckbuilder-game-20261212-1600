// cards.js — the full LUMENFALL card library: 48 original cards.
// fx is a small effect vocabulary the combat resolver interprets:
//   dmg/hits/block/draw/glow/heal/selfDmg/gold — plain numbers
//   scorch/exposed/venom/dimmed — statuses applied to the target(s)
//   radiance — status applied to the keeper; cleanse/stripBlock — flags
//   power/powerAmt — persistent effects; special — named resolver hooks
//   exhaust/retain/fading — keywords (Fading = vanishes if unplayed)
// textUp/fxUp describe the upgraded (+) version bought at rest sites.

const C = (id, name, cost, type, rarity, target, icon, hue, text, fx, textUp, fxUp) =>
  ({ id, name, cost, type, rarity, target, icon, hue, text, fx, textUp, fxUp });

export const CARDS = [
  // ---- starter deck ----
  C('jab', 'Lantern Jab', 1, 'attack', 'starter', 'enemy', 'blade', 42,
    'Deal 6 damage.', { dmg: 6 },
    'Deal 9 damage.', { dmg: 9 }),
  C('guard', 'Shell Guard', 1, 'skill', 'starter', 'self', 'shield', 190,
    'Gain 5 Shell.', { block: 5 },
    'Gain 8 Shell.', { block: 8 }),
  C('flick', 'Ember Flick', 0, 'attack', 'starter', 'enemy', 'flame', 24,
    'Deal 3 damage. Apply 2 Scorch.', { dmg: 3, scorch: 2 },
    'Deal 4 damage. Apply 3 Scorch.', { dmg: 4, scorch: 3 }),

  // ---- common ----
  C('hookline', 'Hookline', 1, 'attack', 'common', 'enemy', 'hook', 200,
    'Deal 8 damage. If this kills, draw 1 card.', { dmg: 8, special: 'drawOnKill' },
    'Deal 11 damage. If this kills, draw 1 card.', { dmg: 11, special: 'drawOnKill' }),
  C('tidecutter', 'Tidecutter', 1, 'attack', 'common', 'enemy', 'wave', 196,
    'Deal 4 damage twice.', { dmg: 4, hits: 2 },
    'Deal 5 damage twice.', { dmg: 5, hits: 2 }),
  C('barnacleBash', 'Barnacle Bash', 1, 'attack', 'common', 'enemy', 'shell', 160,
    'Deal 7 damage. Gain 4 Shell.', { dmg: 7, block: 4 },
    'Deal 9 damage. Gain 6 Shell.', { dmg: 9, block: 6 }),
  C('gaffHook', 'Gaff Hook', 1, 'attack', 'common', 'enemy', 'hook', 12,
    'Deal 6 damage. Apply 2 Exposed.', { dmg: 6, exposed: 2 },
    'Deal 8 damage. Apply 3 Exposed.', { dmg: 8, exposed: 3 }),
  C('netcast', 'Netcast', 1, 'skill', 'common', 'enemy', 'net', 150,
    'Apply 2 Dimmed and 1 Exposed.', { dimmed: 2, exposed: 1 },
    'Apply 3 Dimmed and 2 Exposed.', { dimmed: 3, exposed: 2 }),
  C('flareBurst', 'Flare Burst', 2, 'attack', 'common', 'enemy', 'sun', 36,
    'Deal 13 damage.', { dmg: 13 },
    'Deal 17 damage.', { dmg: 17 }),
  C('siphon', 'Siphon Wick', 1, 'attack', 'common', 'enemy', 'drop', 280,
    'Deal 5 damage. Heal 2 HP.', { dmg: 5, heal: 2 },
    'Deal 7 damage. Heal 3 HP.', { dmg: 7, heal: 3 }),
  C('anchorDrop', 'Anchor Drop', 2, 'attack', 'common', 'enemy', 'anchor', 215,
    'Deal 15 damage. Apply 1 Dimmed.', { dmg: 15, dimmed: 1 },
    'Deal 19 damage. Apply 2 Dimmed.', { dmg: 19, dimmed: 2 }),
  C('sparkSpray', 'Spark Spray', 1, 'attack', 'common', 'all', 'spark', 30,
    'Deal 3 damage to ALL enemies. Apply 1 Scorch to ALL.', { dmg: 3, scorch: 1 },
    'Deal 4 damage to ALL enemies. Apply 2 Scorch to ALL.', { dmg: 4, scorch: 2 }),
  C('kelpLash', 'Kelp Lash', 1, 'attack', 'common', 'enemy', 'leaf', 130,
    'Deal 6 damage. +5 if the target is Scorched.', { dmg: 6, special: 'kelpBonus', bonus: 5 },
    'Deal 8 damage. +7 if the target is Scorched.', { dmg: 8, special: 'kelpBonus', bonus: 7 }),
  C('undertow', 'Undertow', 1, 'attack', 'common', 'enemy', 'spiral', 205,
    'Remove all enemy Shell. Deal 5 damage.', { dmg: 5, stripBlock: true },
    'Remove all enemy Shell. Deal 8 damage.', { dmg: 8, stripBlock: true }),
  C('brace', 'Brace the Hull', 1, 'skill', 'common', 'self', 'wall', 185,
    'Gain 8 Shell.', { block: 8 },
    'Gain 11 Shell.', { block: 11 }),
  C('oilskin', 'Oilskin Coat', 1, 'skill', 'common', 'self', 'shield', 95,
    'Gain 6 Shell. Draw 1 card.', { block: 6, draw: 1 },
    'Gain 9 Shell. Draw 1 card.', { block: 9, draw: 1 }),
  C('kindle', 'Kindle', 0, 'skill', 'common', 'self', 'flame', 45,
    'Gain 1 Glow. Exhaust.', { glow: 1, exhaust: true },
    'Gain 1 Glow. Draw 1 card. Exhaust.', { glow: 1, draw: 1, exhaust: true }),
  C('deepBreath', 'Deep Breath', 1, 'skill', 'common', 'self', 'wave', 175,
    'Draw 2 cards.', { draw: 2 },
    'Draw 3 cards.', { draw: 3 }),
  C('saltWard', 'Salt Ward', 1, 'skill', 'common', 'self', 'star', 210,
    'Gain 5 Shell. Cleanse your debuffs.', { block: 5, cleanse: true },
    'Gain 8 Shell. Cleanse your debuffs. Draw 1.', { block: 8, cleanse: true, draw: 1 }),

  // ---- uncommon ----
  C('riptide', 'Riptide', 2, 'attack', 'uncommon', 'enemy', 'spiral', 200,
    'Deal 4 damage 3 times.', { dmg: 4, hits: 3 },
    'Deal 5 damage 3 times.', { dmg: 5, hits: 3 }),
  C('pyre', 'Pyre Offering', 1, 'skill', 'uncommon', 'enemy', 'flame', 16,
    'Apply 6 Scorch.', { scorch: 6 },
    'Apply 9 Scorch.', { scorch: 9 }),
  C('emberfall', 'Emberfall', 2, 'skill', 'uncommon', 'all', 'spark', 22,
    'Apply 4 Scorch to ALL enemies.', { scorch: 4 },
    'Apply 6 Scorch to ALL enemies.', { scorch: 6 }),
  C('glare', 'Blinding Glare', 1, 'skill', 'uncommon', 'all', 'eye', 52,
    'Apply 2 Exposed to ALL enemies.', { exposed: 2 },
    'Apply 3 Exposed to ALL enemies.', { exposed: 3 }),
  C('pinpoint', 'Pinpoint', 1, 'attack', 'uncommon', 'enemy', 'target', 350,
    'Deal 9 damage. Double against Exposed enemies.', { dmg: 9, special: 'pinpoint' },
    'Deal 12 damage. Double against Exposed enemies.', { dmg: 12, special: 'pinpoint' }),
  C('brineNeedle', 'Brine Needle', 1, 'attack', 'uncommon', 'enemy', 'needle', 140,
    'Deal 4 damage. Apply 3 Venom.', { dmg: 4, venom: 3 },
    'Deal 6 damage. Apply 4 Venom.', { dmg: 6, venom: 4 }),
  C('toxinBloom', 'Toxin Bloom', 2, 'skill', 'uncommon', 'all', 'leaf', 110,
    'Apply 5 Venom to ALL enemies.', { venom: 5 },
    'Apply 7 Venom to ALL enemies.', { venom: 7 }),
  C('bulwark', 'Bulwark', 2, 'skill', 'uncommon', 'self', 'wall', 220,
    'Gain 15 Shell. Retain.', { block: 15, retain: true },
    'Gain 20 Shell. Retain.', { block: 20, retain: true }),
  C('shellSlam', 'Shell Slam', 1, 'attack', 'uncommon', 'enemy', 'shell', 170,
    'Deal damage equal to your Shell.', { special: 'shellSlam' },
    'Deal damage equal to your Shell. Gain 4 Shell.', { special: 'shellSlam', block: 4 }),
  C('sluice', 'Sluice Gate', 1, 'skill', 'uncommon', 'self', 'gate', 195,
    'Discard your hand. Draw that many +1.', { special: 'sluice' },
    'Discard your hand. Draw that many +2.', { special: 'sluice', bonus: 1 }),
  C('stoke', 'Stoke the Lamp', 0, 'skill', 'uncommon', 'self', 'sun', 40,
    'Gain 2 Glow. Exhaust.', { glow: 2, exhaust: true },
    'Gain 2 Glow. Draw 1 card. Exhaust.', { glow: 2, draw: 1, exhaust: true }),
  C('mendLight', 'Mend by Lamplight', 1, 'skill', 'uncommon', 'self', 'heart', 330,
    'Heal 6 HP. Exhaust.', { heal: 6, exhaust: true },
    'Heal 9 HP. Exhaust.', { heal: 9, exhaust: true }),
  C('glassHarpoon', 'Glass Harpoon', 2, 'attack', 'uncommon', 'enemy', 'needle', 185,
    'Deal 12 damage. Apply 3 Venom and 2 Exposed.', { dmg: 12, venom: 3, exposed: 2 },
    'Deal 15 damage. Apply 4 Venom and 3 Exposed.', { dmg: 15, venom: 4, exposed: 3 }),
  C('emberHeart', 'Ember Heart', 1, 'power', 'uncommon', 'self', 'heart', 20,
    'Scorch you apply is +1. Scorch burns 1 harder.', { power: 'emberHeart', powerAmt: 1 },
    'Scorch you apply is +2. Scorch burns 1 harder.', { power: 'emberHeart', powerAmt: 2 }),
  C('thornShell', 'Thorn Shell', 1, 'power', 'uncommon', 'self', 'thorn', 125,
    'When hit, deal 3 damage back.', { power: 'thornShell', powerAmt: 3 },
    'When hit, deal 5 damage back.', { power: 'thornShell', powerAmt: 5 }),
  C('radiantAura', 'Radiant Aura', 1, 'power', 'uncommon', 'self', 'sun', 48,
    'Gain 2 Radiance.', { radiance: 2 },
    'Gain 3 Radiance.', { radiance: 3 }),
  C('secondWind', 'Second Wind', 1, 'skill', 'uncommon', 'self', 'wave', 165,
    'Gain 4 Shell for each card in your discard pile (max 16).', { special: 'secondWind' },
    'Gain 5 Shell for each card in your discard pile (max 20).', { special: 'secondWind', bonus: 1 }),

  // ---- rare ----
  C('backdraft', 'Backdraft', 1, 'attack', 'rare', 'enemy', 'flame', 8,
    'Deal damage equal to twice the target\u2019s Scorch.', { special: 'scorchBurst', mult: 2 },
    'Deal damage equal to 3× the target\u2019s Scorch.', { special: 'scorchBurst', mult: 3 }),
  C('supernova', 'Supernova', 3, 'attack', 'rare', 'all', 'star', 38,
    'Deal 22 damage to ALL enemies. Exhaust.', { dmg: 22, exhaust: true },
    'Deal 28 damage to ALL enemies. Exhaust.', { dmg: 28, exhaust: true }),
  C('leviathanCall', 'Leviathan Call', 2, 'attack', 'rare', 'enemy', 'wave', 230,
    'Deal 16 damage. Apply 8 Scorch.', { dmg: 16, scorch: 8 },
    'Deal 20 damage. Apply 11 Scorch.', { dmg: 20, scorch: 11 }),
  C('secondDawn', 'Second Dawn', 2, 'skill', 'rare', 'self', 'sun', 55,
    'Heal 12 HP. Draw 3 cards. Exhaust.', { heal: 12, draw: 3, exhaust: true },
    'Heal 16 HP. Draw 3 cards. Exhaust.', { heal: 16, draw: 3, exhaust: true }),
  C('prismFlare', 'Prism Flare', 2, 'attack', 'rare', 'enemy', 'prism', 300,
    'Deal 5 damage 3 times. Apply 2 Exposed.', { dmg: 5, hits: 3, exposed: 2 },
    'Deal 6 damage 3 times. Apply 3 Exposed.', { dmg: 6, hits: 3, exposed: 3 }),
  C('abyssalPact', 'Abyssal Pact', 0, 'skill', 'rare', 'self', 'moon', 265,
    'Lose 3 HP. Gain 3 Glow. Draw 2 cards.', { selfDmg: 3, glow: 3, draw: 2 },
    'Lose 3 HP. Gain 3 Glow. Draw 3 cards.', { selfDmg: 3, glow: 3, draw: 3 }),
  C('floodgate', 'Open the Floodgate', 2, 'attack', 'rare', 'all', 'gate', 205,
    'Deal 10 damage to ALL. Apply 2 Dimmed to ALL.', { dmg: 10, dimmed: 2 },
    'Deal 13 damage to ALL. Apply 3 Dimmed to ALL.', { dmg: 13, dimmed: 3 }),
  C('lastLight', 'The Last Light', 2, 'attack', 'rare', 'enemy', 'star', 45,
    'Deal 10 damage. +2 for each relic you own.', { dmg: 10, special: 'relicBonus' },
    'Deal 12 damage. +3 for each relic you own.', { dmg: 12, special: 'relicBonus', bonus: 1 }),
  C('crownOfTides', 'Crown of Tides', 2, 'power', 'rare', 'self', 'crown', 190,
    'At the start of your turn, gain 6 Shell.', { power: 'crownOfTides', powerAmt: 6 },
    'At the start of your turn, gain 9 Shell.', { power: 'crownOfTides', powerAmt: 9 }),
  C('tideEngine', 'Tide Engine', 2, 'power', 'rare', 'self', 'gear', 175,
    'Draw 1 extra card each turn.', { power: 'tideEngine', powerAmt: 1 },
    'Draw 1 extra card each turn. Gain 1 Radiance.', { power: 'tideEngine', powerAmt: 1, radiance: 1 }),
  C('lanternOil', 'Bottomless Oil', 2, 'power', 'rare', 'self', 'drop', 42,
    'Gain 1 extra Glow each turn.', { power: 'lanternOil', powerAmt: 1 },
    'Gain 1 extra Glow each turn. Draw 1 card.', { power: 'lanternOil', powerAmt: 1, draw: 1 }),
  C('phoenixWick', 'Phoenix Wick', 1, 'power', 'rare', 'self', 'flame', 28,
    'The first time you would die, heal to 15 HP instead.', { power: 'phoenixWick', powerAmt: 15 },
    'The first time you would die, heal to 25 HP instead.', { power: 'phoenixWick', powerAmt: 25 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const DRAFT_POOL = CARDS.filter((c) => c.rarity !== 'starter');

// A deck entry is { id, up } so upgrades travel with the card.
export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push({ id: 'jab', up: false });
  for (let i = 0; i < 4; i++) deck.push({ id: 'guard', up: false });
  deck.push({ id: 'flick', up: false });
  return deck;
}

export function cardView(entry) {
  const def = CARD_BY_ID[entry.id];
  return {
    ...def,
    up: entry.up,
    name: entry.up ? `${def.name}+` : def.name,
    text: entry.up ? def.textUp : def.text,
    fx: entry.up ? def.fxUp : def.fx,
  };
}

// Reward rarity odds shift slightly with act and elite/boss kills.
export function rollRewardCards(rng, act, kind) {
  const rareChance = kind === 'boss' ? 0.45 : kind === 'elite' ? 0.22 : 0.07 + act * 0.02;
  const uncommonChance = kind === 'normal' ? 0.32 : 0.45;
  const byRarity = (r) => DRAFT_POOL.filter((c) => c.rarity === r);
  const chosen = [];
  let guard = 0;
  while (chosen.length < 3 && guard++ < 60) {
    const roll = rng.next();
    const rarity = roll < rareChance ? 'rare' : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
    const card = rng.pick(byRarity(rarity));
    if (!chosen.some((c) => c.id === card.id)) chosen.push(card);
  }
  return chosen;
}

export const KEYWORD_INFO = {
  Scorch: 'At the start of its turn, burns for this much, then Scorch drops by 1.',
  Exposed: 'Takes 50% more damage from attacks.',
  Dimmed: 'Deals 25% less attack damage.',
  Venom: 'Loses this much HP at the start of its turn, ignoring Shell, then drops by 1.',
  Radiance: 'Attacks deal +1 damage per Radiance.',
  Brittle: 'Gains 25% less Shell.',
  Shell: 'Blocks attack damage. Lost at the start of your turn.',
  Glow: 'Your energy. Refills each turn; unspent Glow is lost.',
  Exhaust: 'Removed for the rest of this combat.',
  Retain: 'Stays in your hand at end of turn.',
  Fading: 'Exhausts if still in hand at end of turn.',
};
