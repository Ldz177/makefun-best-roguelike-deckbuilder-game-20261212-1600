// map-gen.js — branching descent maps: 15 rows of nodes per act, wired so
// every route can reach the boss and every choice is a real trade-off
// (elite loot vs. safety, rest vs. shop, event gambles). Node kinds:
// battle, elite, event, rest, shop, treasure, boss.

export const ACTS = [
  { name: 'Act I — The Flooded Stair', short: 'The Flooded Stair' },
  { name: 'Act II — The Sunken Gallery', short: 'The Sunken Gallery' },
  { name: 'Act III — The Drowned Crown', short: 'The Drowned Crown' },
];

export const NODE_INFO = {
  battle: { icon: 'swords', label: 'Battle', tip: 'Fight the things in the dark. Win cards and gold.' },
  elite: { icon: 'skull', label: 'Elite', tip: 'A named horror. Deadly — but it guards a relic.' },
  event: { icon: 'question', label: 'Unknown', tip: 'Something waits here. It might help. It might not.' },
  rest: { icon: 'camp', label: 'Rest Site', tip: 'Heal, or upgrade a card by lamplight.' },
  shop: { icon: 'coin', label: 'Drowned Market', tip: 'Buy cards and relics, or pay to forget a card.' },
  treasure: { icon: 'chest', label: 'Treasure', tip: 'A relic and gold, free for the taking.' },
  boss: { icon: 'crown', label: 'Boss', tip: 'The keeper of this act. Kill it to descend.' },
};

const ROWS = 15;
const COLS = 7;

export function generateMap(rng, act) {
  const rows = [];
  for (let row = 0; row < ROWS; row++) {
    let cols;
    if (row === ROWS - 1) cols = [3];                    // boss, alone at the top
    else if (row === ROWS - 2) cols = [1, 3, 5];         // rest before the boss
    else if (row === 7) cols = [3];                      // treasure mid-act
    else {
      const count = rng.int(3, 4);
      cols = rng.sample([0, 1, 2, 3, 4, 5, 6], count).sort((a, b) => a - b);
    }
    rows.push(cols.map((col) => ({
      id: `${row}:${col}`,
      row, col,
      kind: kindFor(rng, row, act),
      x: 0, y: 0, // filled by layout
      next: [],
      visited: false,
    })));
  }
  // Wire edges: each node reaches 1–2 nodes in the row above (within 2
  // columns), and every node above is guaranteed at least one way in.
  for (let row = 0; row < ROWS - 1; row++) {
    const here = rows[row];
    const above = rows[row + 1];
    for (const node of here) {
      let reachable = above.filter((n) => Math.abs(n.col - node.col) <= 2);
      if (reachable.length === 0) {
        // Single-node rows (treasure, boss) can sit far from edge columns;
        // a dead end would strand the run, so reach for the nearest node.
        reachable = [[...above].sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col))[0]];
      }
      const targets = reachable.length <= 2 ? reachable : rng.sample(reachable, rng.int(1, 2));
      node.next = targets.map((n) => n.id);
    }
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = [...here].sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }
  layout(rows);
  return { act, rows, nodes: Object.fromEntries(rows.flat().map((n) => [n.id, n])) };
}

function kindFor(rng, row, act) {
  if (row === ROWS - 1) return 'boss';
  if (row === ROWS - 2) return 'rest';
  if (row === 7) return 'treasure';
  if (row === 0) return 'battle';
  const roll = rng.next();
  if (row >= 4 && roll < 0.13) return 'elite';
  if (roll < 0.24) return 'event';
  if (roll < 0.34) return 'rest';
  if (roll < 0.42) return 'shop';
  return 'battle';
}

// Pixel layout inside the 1280×800 stage: boss at top, start at bottom,
// slight per-node jitter so routes feel hand-drawn, not gridded.
function layout(rows) {
  const top = 156, bottom = 724, left = 348, right = 982;
  for (const row of rows) {
    for (const node of row) {
      node.x = left + (node.col / (COLS - 1)) * (right - left);
      node.y = bottom - (node.row / (ROWS - 1)) * (bottom - top);
    }
  }
}

export function startNodes(map) {
  return map.rows[0];
}

export function reachableFrom(map, currentId) {
  if (!currentId) return startNodes(map).map((n) => n.id);
  return map.nodes[currentId].next;
}
