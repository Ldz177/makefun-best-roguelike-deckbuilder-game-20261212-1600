// events.js — 8 choice-driven encounters found on ? nodes of the map.
// Each choice resolves through an `api` of run mutations supplied by main.js
// (gold/heal/hurt/relic/card/upgrade/remove/maxHp) and returns the outcome
// text the player reads. Risks are real: some choices can wound or curse.

const EV = (id, title, icon, hue, text, choices) => ({ id, title, icon, hue, text, choices });

export const EVENTS = [
  EV('chapel', 'The Sunken Chapel', 'gate', 210,
    'Pews drift in green water. On the altar, a candle still burns — impossibly, defiantly — beneath the flood. Its light feels like a held breath.',
    [
      { label: 'Pray by the candle', hint: 'Heal 25% of Max HP',
        resolve: (run, rng, api) => api.heal(Math.ceil(run.maxHp * 0.25), 'Warmth spreads through your chest. The candle bows, and goes out.') },
      { label: 'Take the candle', hint: 'Gain a relic, lose 6 HP',
        resolve: (run, rng, api) => { api.hurt(6); return api.relic('The flame bites your fingers — then settles, content, into your lantern.'); } },
      { label: 'Leave it burning', hint: 'Nothing happens',
        resolve: () => 'Some lights are not yours to carry. You swim on.' },
    ]),
  EV('bottle', 'Message in a Bottle', 'drop', 195,
    'A bottle bobs against the ceiling of a drowned stairwell. Inside: a chart of currents, and a note in a keeper\u2019s hand — "the gold is real. so is the teeth."',
    [
      { label: 'Follow the chart', hint: 'Gain 70–120 gold, maybe lose 8 HP',
        resolve: (run, rng, api) => {
          const gold = rng.int(70, 120);
          if (rng.chance(0.45)) { api.hurt(8); return api.gold(gold, `Teeth. Definitely teeth. But the strongbox was real too: +${gold} gold.`); }
          return api.gold(gold, `A strongbox wedged in the reef, exactly where the chart promised: +${gold} gold.`);
        } },
      { label: 'Study the handwriting', hint: 'Upgrade a random card',
        resolve: (run, rng, api) => api.upgradeRandom('The old keeper\u2019s marginalia teaches you a trick you will not forget.') },
      { label: 'Let it drift', hint: 'Nothing happens',
        resolve: () => 'The bottle turns slowly, patient as the tide.' },
    ]),
  EV('market', 'The Drowned Market', 'hook', 45,
    'Stalls of coral and rusted tin. A figure in a diving suit three sizes too large gestures at its wares with enormous, gentle hands. No prices are written anywhere.',
    [
      { label: 'Trade 50 gold', hint: 'Gain a relic',
        resolve: (run, rng, api) => run.gold >= 50
          ? (api.gold(-50), api.relic('The figure bows until its helmet nearly touches the floor. A fair trade.'))
          : 'You pat your pockets. The figure pats its own, sympathetically. Neither of you has 50 gold.' },
      { label: 'Trade a memory', hint: 'Remove a card from your deck',
        resolve: (run, rng, api) => api.removeRandom('You feel lighter. You cannot recall why. The figure hums, satisfied.') },
      { label: 'Bow and leave', hint: 'Nothing happens',
        resolve: () => 'It waves with both enormous hands until you are out of sight.' },
    ]),
  EV('vent', 'The Whispering Vent', 'spiral', 265,
    'Warm water sighs up from a crack in the trench floor, carrying voices — every keeper who ever descended, all talking at once, none of them afraid.',
    [
      { label: 'Listen closely', hint: 'Gain a random card',
        resolve: (run, rng, api) => api.card('One voice rises above the rest and teaches you something new.') },
      { label: 'Breathe it in', hint: '+6 Max HP, lose 10 HP',
        resolve: (run, rng, api) => { api.maxHp(6); api.hurt(10); return 'Your lungs burn, then expand. The deep makes room for you.'; } },
      { label: 'Cover your ears', hint: 'Nothing happens',
        resolve: () => 'The voices fade behind you, still unafraid.' },
    ]),
  EV('corpse', "A Keeper's Rest", 'moon', 230,
    'A keeper sits against the wall, lantern dark, hands folded with terrible neatness. Their pack is still buckled. Their logbook\u2019s last line: "closer than I thought."',
    [
      { label: 'Take their supplies', hint: 'Gain 40 gold and heal 10 HP',
        resolve: (run, rng, api) => { api.heal(10); return api.gold(40, 'Dried fish, lamp oil, and coins for a toll they never paid. You thank them aloud.'); } },
      { label: 'Read the logbook', hint: 'Upgrade a random card',
        resolve: (run, rng, api) => api.upgradeRandom('Their mistakes are annotated in red. You will not repeat them.') },
      { label: 'Relight their lantern', hint: 'Lose 15 gold, +8 Max HP',
        resolve: (run, rng, api) => run.gold >= 15
          ? (api.gold(-15), api.maxHp(8), 'Two lights burn in the dark for a while. Yours feels steadier for it.')
          : 'You have no oil to spare. You sit with them a moment instead.' },
    ]),
  EV('oyster', 'The Pearl Oyster', 'shell', 320,
    'An oyster the size of a rowboat, shell ajar, something inside catching your lantern-light and throwing it back in rainbows.',
    [
      { label: 'Reach inside', hint: '50%: gain 130 gold · 50%: lose 12 HP',
        resolve: (run, rng, api) => rng.chance(0.5)
          ? api.gold(130, 'A pearl like a small moon. The oyster sighs and lets you go.')
          : (api.hurt(12), 'The shell snaps shut like a bear trap. No pearl. Just bruises and regret.') },
      { label: 'Pry it with your gaff', hint: 'Gain 60 gold',
        resolve: (run, rng, api) => api.gold(60, 'Slow, safe, unglamorous. The pearl is smaller. So is the risk.') },
      { label: 'Leave it dreaming', hint: 'Nothing happens',
        resolve: () => 'Rainbows ripple across the trench wall as you pass.' },
    ]),
  EV('bell', 'The Ninth Bell', 'gate', 52,
    'Eight bells hang in the flooded belfry, green with age. The ninth is bright, new, and swinging — slowly — in water that is perfectly still.',
    [
      { label: 'Ring it', hint: 'Gain a relic, lose 8 HP — the deep will notice you',
        resolve: (run, rng, api) => { api.hurt(8); return api.relic('The note rolls through the trench like a slow wave. Something answers. Something always answers.'); } },
      { label: 'Muffle it with cloth', hint: 'Heal 15 HP',
        resolve: (run, rng, api) => api.heal(15, 'Silence, thick and kind. You rest in it.') },
      { label: 'Swim past, quickly', hint: 'Nothing happens',
        resolve: () => 'Behind you, the swinging slows. Stops. Waits.' },
    ]),
  EV('library', 'The Flooded Library', 'star', 200,
    'Shelves to the ceiling, books swollen shut — except one, open on a lectern, pages turning themselves in a current only it can feel.',
    [
      { label: 'Read the open page', hint: 'Gain a random rare card',
        resolve: (run, rng, api) => api.card('The page describes a technique no living keeper knows. Now one does.', 'rare') },
      { label: 'Tear out pages for kindling', hint: 'Upgrade 2 random cards',
        resolve: (run, rng, api) => { api.upgradeRandom(); return api.upgradeRandom('The fire is brief and blue and teaches your hands new habits.'); } },
      { label: 'Close the book', hint: 'Heal 8 HP',
        resolve: (run, rng, api) => api.heal(8, 'The current stills. Somewhere, a librarian approves.') },
    ]),
];
