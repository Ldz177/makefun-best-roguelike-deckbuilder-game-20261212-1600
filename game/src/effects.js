// effects.js — pure combat mathematics: damage pipeline, Shell absorption,
// status bookkeeping and intent description. No DOM in here, so the same
// functions the game runs can be unit-tested headlessly in Node.

export const STATUS_INFO = {
  scorch: { icon: 'flame', label: 'Scorch', color: '#ff9d4a', tip: 'Burns at the start of its turn, then drops by 1.' },
  venom: { icon: 'drop', label: 'Venom', color: '#8ae86a', tip: 'Loses HP at the start of its turn, ignoring Shell, then drops by 1.' },
  exposed: { icon: 'eye', label: 'Exposed', color: '#ffd94a', tip: 'Takes 50% more attack damage.' },
  dimmed: { icon: 'moon', label: 'Dimmed', color: '#9db8e8', tip: 'Deals 25% less attack damage.' },
  radiance: { icon: 'sun', label: 'Radiance', color: '#ffe9a8', tip: 'Attacks deal +1 damage per stack.' },
  brittle: { icon: 'shell', label: 'Brittle', color: '#e8a8c8', tip: 'Gains 25% less Shell.' },
};

export function emptyStatuses() {
  return { scorch: 0, venom: 0, exposed: 0, dimmed: 0, radiance: 0, brittle: 0 };
}

export function addStatus(target, status, amount) {
  if (!amount) return;
  target.statuses[status] = Math.max(0, (target.statuses[status] || 0) + amount);
}

// Attack damage after Radiance, Dimmed (attacker) and Exposed (defender).
export function attackDamage(base, attacker, defender) {
  let dmg = base + (attacker.statuses.radiance || 0);
  if (attacker.statuses.dimmed > 0) dmg = Math.floor(dmg * 0.75);
  if (defender.statuses.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// Apply damage through Shell. Returns { dealt, blocked, killed }.
export function dealDamage(target, amount, { ignoreBlock = false } = {}) {
  let remaining = amount;
  let blocked = 0;
  if (!ignoreBlock && target.block > 0) {
    blocked = Math.min(target.block, remaining);
    target.block -= blocked;
    remaining -= blocked;
  }
  target.hp = Math.max(0, target.hp - remaining);
  return { dealt: remaining, blocked, killed: target.hp <= 0 };
}

export function gainBlock(target, amount) {
  let gained = amount;
  if (target.statuses.brittle > 0) gained = Math.floor(gained * 0.75);
  target.block += gained;
  return gained;
}

// Start-of-turn ticks: Scorch burns (through Shell? no — Shell soaks it,
// which makes defending against your own fire a real choice), Venom seeps
// straight past Shell. Both decay by 1. Returns events for animation.
export function tickStatuses(combatant, scorchBonus = 0) {
  const events = [];
  const s = combatant.statuses;
  if (s.scorch > 0) {
    const amount = s.scorch + scorchBonus;
    const result = dealDamage(combatant, amount);
    events.push({ kind: 'scorch', amount, ...result });
    s.scorch = Math.max(0, s.scorch - 1);
  }
  if (combatant.hp > 0 && s.venom > 0) {
    const result = dealDamage(combatant, s.venom, { ignoreBlock: true });
    events.push({ kind: 'venom', amount: s.venom, ...result });
    s.venom = Math.max(0, s.venom - 1);
  }
  return events;
}

// Timed debuffs count down at the end of the owner's turn.
export function decayDebuffs(combatant) {
  const s = combatant.statuses;
  for (const key of ['exposed', 'dimmed', 'brittle']) {
    if (s[key] > 0) s[key] -= 1;
  }
}

// What an enemy intends to do, as an icon + short label for its chip.
export function describeIntent(move, dmgBonus = 0, enemy = null) {
  if (!move) return { icon: 'question', label: '?', danger: 0 };
  if (move.charge) return { icon: 'spark', label: 'Charging!', danger: 2, name: move.label };
  if (move.summon) return { icon: 'skull', label: 'Summon', danger: 1, name: move.label };
  const parts = [];
  let danger = 0;
  if (move.dmg) {
    const per = attackDamage(move.dmg + dmgBonus, enemy || { statuses: emptyStatuses() }, { statuses: emptyStatuses() });
    const hits = move.hits || 1;
    parts.push({ icon: 'swords', label: hits > 1 ? `${per}×${hits}` : `${per}` });
    danger = per * hits >= 18 ? 2 : 1;
  }
  if (move.block) parts.push({ icon: 'shield', label: `${move.block}` });
  if (move.selfStatus) parts.push({ icon: STATUS_INFO[move.selfStatus].icon, label: `+${move.selfAmt}` });
  if (move.status) parts.push({ icon: STATUS_INFO[move.status].icon, label: `${move.amt}` });
  if (move.status2) parts.push({ icon: STATUS_INFO[move.status2].icon, label: `${move.amt2}` });
  if (move.heal) parts.push({ icon: 'heart', label: `${move.heal}` });
  return { parts, danger, name: move.label };
}
