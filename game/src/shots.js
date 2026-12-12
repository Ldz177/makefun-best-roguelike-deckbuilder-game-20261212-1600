// shots.js — deterministic staged states for the entry screenshots.
// Each recipe is applied through the game's real code paths (newRun,
// startCombat, openReward…) with fixed seeds, so every pixel in
// screenshots/ is a genuine render of a reachable game state — a rich
// mid-combat frame for the cover, the branching map, a reward choice,
// and the final boss in Phase II.

export const SHOTS = {
  battle: {
    seed: 'lumenfall-cover',
    run: {
      act: 2, floor: 9, hp: 54, maxHp: 87, gold: 214,
      relics: ['brassWick', 'emberLocket', 'tidePearl', 'ironBarnacle', 'coralCrown'],
      extraDeck: ['pyre', 'glare', 'bulwark', 'riptide', 'emberHeart', 'backdraft', 'pinpoint', 'emberfall', 'kindle', 'prismFlare', 'sluice', 'thornShell'],
    },
    combat: {
      enemies: [
        { id: 'wraith', hpFrac: 0.72, moveIdx: 2, statuses: { scorch: 5, exposed: 2 } },
        { id: 'eel', hpFrac: 0.55, moveIdx: 2, statuses: { venom: 4, scorch: 3 }, block: 6 },
        { id: 'choir', hpFrac: 0.9, moveIdx: 3, statuses: { exposed: 1 } },
      ],
      hand: ['backdraft', 'pinpoint', 'emberfall', 'bulwark', 'kindle', 'prismFlare'],
      energy: 3, block: 14, turn: 3,
      playerStatuses: { radiance: 2 },
      discardCount: 7,
      damageNumber: { enemy: 1, text: '-12', color: '#ffd98a', size: 44 },
      hint: 'Backdraft would deal 10 — the Eel is Scorched. Click a card, then a target.',
    },
  },
  map: {
    seed: 'lumenfall-map',
    run: {
      act: 2, floor: 7, hp: 63, maxHp: 87, gold: 176,
      relics: ['brassWick', 'emberLocket', 'saltCharm', 'gildedHook', 'ironBarnacle'],
      extraDeck: ['pyre', 'glare', 'riptide', 'emberHeart', 'pinpoint', 'sluice', 'bulwark', 'kindle'],
    },
    mapPath: 6, // walk 6 rows up a real route, then show the choice ahead
  },
  reward: {
    seed: 'lumenfall-reward',
    run: {
      act: 2, floor: 11, hp: 47, maxHp: 87, gold: 132,
      relics: ['brassWick', 'emberLocket', 'tidePearl', 'gullFeather'],
      extraDeck: ['pyre', 'glare', 'riptide', 'backdraft', 'pinpoint', 'emberfall', 'kindle', 'sluice'],
    },
    combat: {
      enemies: [{ id: 'mothmother', hpFrac: 0.04, moveIdx: 2, statuses: { scorch: 7, exposed: 2 } }],
      hand: ['jab', 'guard', 'flick', 'deepBreath', 'brace'],
      energy: 2, block: 9, turn: 6,
      playerStatuses: { radiance: 1 },
      discardCount: 9,
    },
    reward: { kind: 'elite', gold: 86, cards: ['supernova', 'tideEngine', 'glassHarpoon'], relics: ['mirrorShard', 'pocketTide'] },
  },
  boss: {
    seed: 'lumenfall-boss',
    run: {
      act: 3, floor: 15, hp: 41, maxHp: 99, gold: 287,
      relics: ['brassWick', 'emberLocket', 'tidePearl', 'ironBarnacle', 'coralCrown', 'mirrorShard', 'saltCharm', 'deepLantern'],
      extraDeck: ['pyre', 'glare', 'backdraft', 'pinpoint', 'emberfall', 'supernova', 'crownOfTides', 'prismFlare', 'sluice', 'bulwark', 'kindle', 'leviathanCall'],
    },
    combat: {
      enemies: [
        { id: 'drownedcrown', hpFrac: 0.58, moveIdx: 5, statuses: { scorch: 6, exposed: 2, venom: 3 }, block: 18 },
        { id: 'revenant', hpFrac: 0.64, moveIdx: 1, statuses: { scorch: 4 } },
      ],
      hand: ['supernova', 'backdraft', 'bulwark', 'stoke', 'leviathanCall'],
      energy: 4, block: 11, turn: 5,
      playerStatuses: { radiance: 3 },
      discardCount: 12,
      hint: 'Phase II — LUMENFALL is coming. Shell up, or end it now.',
    },
  },
};
