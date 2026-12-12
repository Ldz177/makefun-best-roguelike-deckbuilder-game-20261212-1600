// main.js — LUMENFALL game orchestration: run state, screen routing
// (title → map → combat → rewards → deeper acts), HUD, overlays, input.
// Combat mathematics lives in effects.js; content in cards/enemies/relics/
// events; art in art.js; the abyss behind everything in particles.js.

import { makeRng } from './rng.js';
import { CARDS, CARD_BY_ID, cardView, starterDeck, rollRewardCards, KEYWORD_INFO } from './cards.js';
import { ENEMY_BY_ID, rollEncounter, scaleFor } from './enemies.js';
import { RELIC_BY_ID, hasRelic, rollRelics, applyRelicPickup } from './relics.js';
import { EVENTS } from './events.js';
import { ACTS, NODE_INFO, generateMap, reachableFrom } from './map-gen.js';
import { STATUS_INFO, emptyStatuses, addStatus, attackDamage, dealDamage, gainBlock, tickStatuses, decayDebuffs, describeIntent } from './effects.js';
import { iconSvg, creatureSvg, KEEPER_PALETTE } from './art.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';
import { initBackground, burst } from './particles.js';
import { SHOTS } from './shots.js';

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');
const screenEl = $('#screen');
const hudEl = $('#hud');
const overlayRoot = $('#overlay-root');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let run = null;        // the current descent
let combat = null;     // active combat, or null on the map
let screen = 'title';  // title | map | combat
let selectedCard = -1; // hand index awaiting a target
let overlayOpen = false;
let enemyUid = 0;
let stageScale = 1;

// ---------- run lifecycle ----------

function newRun(seedText) {
  const seed = seedText || `lantern-${Math.floor(Math.random() * 90000 + 10000)}`;
  run = {
    seed,
    rng: makeRng(seed),
    act: 1, floor: 0,
    hp: 75, maxHp: 75, gold: 99,
    deck: starterDeck(),
    relics: [],
    map: null, currentNode: null,
    stats: { kills: 0, elites: 0, bosses: 0, cardsPlayed: 0, goldEarned: 0, damageDealt: 0 },
    lastMatchUsed: false,
    over: false,
  };
  run.map = generateMap(run.rng, run.act);
  combat = null;
  return run;
}

function score() {
  if (!run) return 0;
  const s = run.stats;
  return (run.act - 1) * 1000 + run.floor * 40 + s.kills * 25 + s.elites * 150
    + s.bosses * 500 + run.relics.length * 60 + run.gold + Math.max(0, run.hp) * 2;
}

// ---------- shared UI helpers ----------

function announce(text) { $('#status').textContent = text; }

let toastTimer = 0;
function toast(text, ms = 2600) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

let bannerTimer = 0;
function banner(html, ms = 2100) {
  const el = $('#banner');
  el.innerHTML = html;
  el.classList.remove('hidden');
  clearTimeout(bannerTimer);
  if (ms > 0) bannerTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

function hpBarHtml(hp, maxHp, block = 0) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const low = pct <= 30 ? ' low' : '';
  const badge = block > 0 ? `<div class="block-badge" data-tip="<b>Shell ${block}</b><br>Blocks attack damage. Lost at the start of the turn.">${block}</div>` : '';
  return `<span class="hpbar-wrap">${badge}<span class="hpbar" style="display:block"><span class="hpfill${low}" style="display:block;width:${pct}%"></span><span class="hptext">${Math.max(0, hp)} / ${maxHp}</span></span></span>`;
}

function relicChipHtml(relic, size = 20) {
  return `<span class="relic-chip" style="--hue:${relic.hue}" data-tip="<b>${esc(relic.name)}</b><br>${esc(relic.text)}">${iconSvg(relic.icon, size)}</span>`;
}

function renderHud() {
  if (!run || screen === 'title') { hudEl.classList.add('hidden'); return; }
  hudEl.classList.remove('hidden');
  const relics = run.relics.map((id) => relicChipHtml(RELIC_BY_ID[id])).join('');
  hudEl.innerHTML = `
    <div class="hud-brand">LUMENFALL<small>DESCENT OF THE LAST LANTERN</small></div>
    ${hpBarHtml(run.hp, run.maxHp)}
    <div class="hud-stat">${iconSvg('coin', 19)} ${run.gold}</div>
    <div class="hud-act">${ACTS[run.act - 1].name} · Floor ${run.floor}</div>
    <div class="relic-bar">${relics}</div>
    <div class="hud-right">
      ${run.relics.length <= 5 ? `<span class="seed-tag">seed ${esc(run.seed)}</span>` : ''}
      <button class="icon-btn" id="hud-deck" data-tip="<b>Your deck</b><br>${run.deck.length} cards. Click to view (D).">${iconSvg('gate', 16)} Deck ${run.deck.length}</button>
      <button class="icon-btn" id="hud-mute" data-tip="<b>Sound</b><br>Toggle music and effects (M).">${iconSvg(isMuted() ? 'moon' : 'sun', 16)} ${isMuted() ? 'Muted' : 'Sound'}</button>
    </div>`;
  $('#hud-deck').onclick = () => { initAudio(); sfx.click(); openDeckViewer(); };
  $('#hud-mute').onclick = () => { initAudio(); setMuted(!isMuted()); renderHud(); };
}

// Keyword-coloured card text; keywords also explain themselves on hover.
function richText(text) {
  return esc(text).replace(/\b(Scorch|Exposed|Dimmed|Venom|Radiance|Brittle|Shell|Glow|Exhaust|Retain|Fading|ALL)\b/g,
    (word) => `<span class="kw kw-${word.toLowerCase()}" data-tip="<b>${word}</b><br>${esc(KEYWORD_INFO[word] || '')}">${word}</span>`);
}

function cardHtml(entry, { size = '', extraClass = '', style = '', dataAttrs = '', priceTag = '' } = {}) {
  const card = cardView(entry);
  const iconSize = size === 'big' ? 62 : size === 'mini' ? 34 : 46;
  return `<div class="card ${size} rarity-${card.rarity} type-${card.type} ${extraClass}" style="--hue:${card.hue};${style}" ${dataAttrs}>
    <div class="card-inner">
      <div class="card-name">${esc(card.name)}</div>
      <div class="card-art">${iconSvg(card.icon, iconSize, 'currentColor', 1.35)}</div>
      <div class="card-type">${card.type}</div>
      <div class="card-text"><span>${richText(card.text)}</span></div>
      <div class="rarity-gem"></div>
    </div>
    <div class="card-cost">${card.cost}</div>
    ${priceTag}
  </div>`;
}

function openOverlay(html) {
  overlayOpen = true;
  overlayRoot.innerHTML = `<div class="overlay">${html}</div>`;
}
function closeOverlay() {
  overlayOpen = false;
  overlayRoot.innerHTML = '';
}

// Stage-relative coordinates of an element centre, for fx placement.
function centreOf(el) {
  const r = el.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  return { x: (r.left + r.width / 2 - s.left) / stageScale, y: (r.top + r.height / 2 - s.top) / stageScale };
}

function floatText(x, y, text, color = '#ffd98a', size = 34, freeze = false) {
  const el = document.createElement('div');
  el.className = 'dmg-num';
  el.textContent = text;
  el.style.cssText = `left:${x}px;top:${y}px;color:${color};font-size:${size}px`
    + (freeze ? ';animation:none;opacity:0.97;transform:translate(-50%,-85%) scale(1.05)' : '');
  $('#fx-layer').appendChild(el);
  if (!freeze) setTimeout(() => el.remove(), 980);
}

function shake() {
  stage.classList.remove('shake');
  void stage.offsetWidth;
  stage.classList.add('shake');
}

// ---------- title screen ----------

function showTitle(seedText = '') {
  screen = 'title';
  combat = null;
  closeOverlay();
  renderHud();
  screenEl.innerHTML = `
    <div class="title-wrap">
      <div class="title-left">
        <h1 class="game-title">LUMENFALL</h1>
        <div class="game-subtitle">Descent of the Last Lantern</div>
        <p class="title-blurb">The lighthouse drowned a century ago, but its light never went out —
          it sank. You are the <b>last lantern-keeper</b>, diving a flooded trench of
          <b>three acts</b> with a deck of <b>48 cards</b> and <b>18 relics</b> to find.
          Read every enemy's <b>intent</b>, spend your <b>Glow</b> wisely, and kill
          <b>the Drowned Crown</b> before the dark learns your name.</p>
        <div class="title-actions">
          <button class="btn" id="btn-begin">Begin the Descent</button>
          <button class="btn btn-ghost" id="btn-how">How to Play</button>
        </div>
        <div class="seed-row">
          <label for="seed-input">Run seed</label>
          <input id="seed-input" value="${esc(seedText)}" placeholder="random" maxlength="24">
          <span>same seed = same descent</span>
        </div>
        <div class="howto hidden" id="howto">
          <b>Each turn</b> you draw 5 cards and refill <b>Glow</b> (energy). Click a card to play it —
          attacks then ask for a target. Number keys <b>1–9</b> select cards, <b>E</b> ends the turn.<br>
          <b>Intents</b> above enemies show exactly what they will do next: plan your <b>Shell</b> (block)
          around them. <b>Scorch</b> burns, <b>Venom</b> seeps past Shell, <b>Exposed</b> takes +50% damage,
          <b>Dimmed</b> deals −25%, <b>Radiance</b> strengthens every attack.<br>
          Win battles to draft cards, take <b>elites</b> for relics, rest to heal or upgrade,
          and choose your route on the map. Three bosses stand between you and the bottom.
        </div>
      </div>
      <div class="title-keeper">${creatureSvg('keeper', KEEPER_PALETTE, 400)}</div>
      <div class="title-foot">A complete roguelike deckbuilder in vanilla JS · keyboard + mouse · no downloads, no network</div>
    </div>`;
  $('#btn-begin').onclick = () => {
    initAudio(); sfx.buff();
    newRun($('#seed-input').value.trim() || undefined);
    showMap();
    banner(`${ACTS[0].name}<small>Choose your first step down</small>`, 2400);
  };
  $('#btn-how').onclick = () => { initAudio(); sfx.click(); $('#howto').classList.toggle('hidden'); };
  announce('LUMENFALL title screen. Begin the Descent to play.');
}

// ---------- map screen ----------

function showMap() {
  screen = 'map';
  combat = null;
  closeOverlay();
  renderHud();
  const map = run.map;
  const reachable = new Set(reachableFrom(map, run.currentNode));
  const edges = [];
  for (const node of Object.values(map.nodes)) {
    for (const nextId of node.next) {
      const up = map.nodes[nextId];
      const taken = node.visited && up.visited;
      const open = node.id === run.currentNode || (!run.currentNode && node.row === 0);
      edges.push(`<line x1="${node.x}" y1="${node.y}" x2="${up.x}" y2="${up.y}"
        stroke="${taken ? '#ffd98a' : open ? 'rgba(255,217,138,0.75)' : 'rgba(143,184,201,0.34)'}"
        stroke-width="${taken ? 4 : 2.5}" stroke-dasharray="${taken ? '0' : '7 7'}" stroke-linecap="round"/>`);
    }
  }
  const nodes = Object.values(map.nodes).map((node) => {
    const info = NODE_INFO[node.kind];
    const cls = ['map-node', `kind-${node.kind}`,
      node.visited ? 'visited' : '',
      node.id === run.currentNode ? 'current' : '',
      reachable.has(node.id) ? 'reachable' : ''].join(' ');
    return `<div class="${cls}" data-node="${node.id}" style="left:${node.x}px;top:${node.y}px"
      data-tip="<b>${info.label}</b> · floor ${node.row + 1}<br>${info.tip}">${iconSvg(info.icon, node.kind === 'boss' ? 34 : 22)}</div>`;
  }).join('');
  const legend = Object.entries(NODE_INFO).map(([kind, info]) =>
    `<div class="legend-row"><span class="legend-dot">${iconSvg(info.icon, 16)}</span>${info.label}</div>`).join('');
  screenEl.innerHTML = `
    <div class="map-wrap">
      <svg class="map-edges" width="1280" height="800">${edges.join('')}</svg>
      ${nodes}
      <div class="act-banner">
        <h2>${ACTS[run.act - 1].name.toUpperCase()}</h2>
        <p>${run.currentNode ? 'The way down glows gold. Choose your next room.' : 'Pick a glowing room to begin the descent.'}</p>
      </div>
      <div class="map-legend"><h3>THE WAY DOWN</h3>${legend}
        <div class="map-hint">Elites guard relics. Rest before the boss. Every route reaches the crown — not every route survives it.</div>
      </div>
      <div class="map-progress"><h3>THE KEEPER</h3>
        <div>Health <b>${run.hp} / ${run.maxHp}</b></div>
        <div>Gold <b>${run.gold}</b></div>
        <div>Deck <b>${run.deck.length} cards</b></div>
        <div>Relics <b>${run.relics.length}</b></div>
        <div>Kills <b>${run.stats.kills}</b></div>
        <div>Score <b>${score()}</b></div>
        <div>Seed <b>${esc(run.seed)}</b></div>
      </div>
    </div>`;
  screenEl.querySelectorAll('.map-node.reachable').forEach((el) => {
    el.onclick = () => { initAudio(); enterNode(map.nodes[el.dataset.node]); };
  });
  announce(`${ACTS[run.act - 1].name}. Choose a glowing room.`);
}

function enterNode(node) {
  node.visited = true;
  run.currentNode = node.id;
  run.floor = node.row + 1;
  sfx.click();
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startCombat(rollEncounter(run.rng, run.act, node.kind, run.floor), node.kind);
  } else if (node.kind === 'rest') openRest();
  else if (node.kind === 'shop') openShop();
  else if (node.kind === 'event') openEvent();
  else if (node.kind === 'treasure') openTreasure();
}

// ---------- non-combat rooms ----------

function gainGold(amount, silent = false) {
  run.gold = Math.max(0, run.gold + amount);
  if (amount > 0) run.stats.goldEarned += amount;
  if (!silent && amount !== 0) sfx.gold();
  renderHud();
}

function gainRelic(id) {
  run.relics.push(id);
  applyRelicPickup(run, id);
  sfx.buff();
  renderHud();
  toast(`Relic gained: ${RELIC_BY_ID[id].name}`);
}

function openRest() {
  renderHud();
  const healAmt = Math.ceil(run.maxHp * 0.3 * (hasRelic(run, 'diversBell') ? 1.5 : 1));
  openOverlay(`<div class="panel">
    <div class="event-art" style="--hue:36">${iconSvg('camp', 46)}</div>
    <h2>REST SITE</h2>
    <p class="event-text">A dry ledge, a ring of old stones, and just enough air to think.
      Your lantern steadies. The dark, politely, waits.</p>
    <div class="choice-list">
      <button class="choice-btn" id="rest-heal"><b>Rest</b><span>Heal ${healAmt} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + healAmt)})</span></button>
      <button class="choice-btn" id="rest-upgrade"><b>Sharpen by Lamplight</b><span>Upgrade a card in your deck (+)</span></button>
      <button class="choice-btn" id="rest-leave"><b>Press On</b><span>Leave without resting</span></button>
    </div></div>`);
  $('#rest-heal').onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmt);
    sfx.heal(); closeOverlay(); showMap();
    toast(`Rested. +${healAmt} HP.`);
  };
  $('#rest-upgrade').onclick = () => openDeckPicker('Choose a card to upgrade', (entry) => {
    entry.up = true; sfx.buff(); closeOverlay(); showMap();
    toast(`${CARD_BY_ID[entry.id].name} upgraded!`);
  }, (entry) => !entry.up, () => openRest());
  $('#rest-leave').onclick = () => { sfx.click(); closeOverlay(); showMap(); };
}

function openTreasure() {
  const gold = run.rng.int(30, 60) + (hasRelic(run, 'keepersKey') ? 60 : 0);
  const offers = rollRelics(run.rng, run, 2);
  gainGold(gold, true);
  openOverlay(`<div class="panel">
    <div class="event-art" style="--hue:170">${iconSvg('chest', 46)}</div>
    <h2>TREASURE</h2>
    <p class="panel-sub">A keeper's cache, sealed against the water. Inside: <b style="color:#ffd94a">${gold} gold</b>${offers.length ? ' and a choice of relics' : ''}.</p>
    <div class="reward-relics">${offers.map((r) => `
      <div class="relic-offer" data-relic="${r.id}">${relicChipHtml(r, 28)}<h4>${esc(r.name)}</h4><p>${esc(r.text)}</p></div>`).join('')}
    </div>
    <div class="panel-actions"><button class="btn btn-ghost btn-small" id="treasure-skip">Take only the gold</button></div>
  </div>`);
  sfx.gold();
  overlayRoot.querySelectorAll('[data-relic]').forEach((el) => {
    el.onclick = () => { gainRelic(el.dataset.relic); closeOverlay(); showMap(); };
  });
  $('#treasure-skip').onclick = () => { closeOverlay(); showMap(); };
}

function openEvent() {
  const event = run.rng.pick(EVENTS);
  const api = {
    gold: (n, msg) => { gainGold(n + (n > 0 && hasRelic(run, 'abyssalCompass') ? 40 : 0), true); return msg; },
    heal: (n, msg) => { run.hp = Math.min(run.maxHp, run.hp + n); sfx.heal(); renderHud(); return msg; },
    hurt: (n) => { run.hp = Math.max(1, run.hp - n); sfx.hurt(); renderHud(); },
    maxHp: (n) => { run.maxHp += n; run.hp += n; renderHud(); },
    relic: (msg) => {
      const [relic] = rollRelics(run.rng, run, 1);
      if (relic) gainRelic(relic.id);
      return msg;
    },
    card: (msg, rarity) => {
      const pool = CARDS.filter((c) => rarity ? c.rarity === rarity : c.rarity !== 'starter');
      const card = run.rng.pick(pool);
      run.deck.push({ id: card.id, up: false });
      sfx.buff(); renderHud();
      return `${msg} <b style="color:#ffd98a">(${card.name} added to your deck)</b>`;
    },
    upgradeRandom: (msg) => {
      const candidates = run.deck.filter((e) => !e.up);
      if (candidates.length) run.rng.pick(candidates).up = true;
      sfx.buff();
      return msg;
    },
    removeRandom: (msg) => {
      if (run.deck.length > 5) run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
      renderHud();
      return msg;
    },
  };
  openOverlay(`<div class="panel">
    <div class="event-art" style="--hue:${event.hue}">${iconSvg(event.icon, 46)}</div>
    <h2>${esc(event.title).toUpperCase()}</h2>
    <p class="event-text">${esc(event.text)}</p>
    <div class="choice-list">${event.choices.map((choice, i) => `
      <button class="choice-btn" data-choice="${i}"><b>${esc(choice.label)}</b><span>${esc(choice.hint)}</span></button>`).join('')}
    </div></div>`);
  overlayRoot.querySelectorAll('[data-choice]').forEach((el) => {
    el.onclick = () => {
      const outcome = event.choices[Number(el.dataset.choice)].resolve(run, run.rng, api);
      renderHud();
      openOverlay(`<div class="panel">
        <div class="event-art" style="--hue:${event.hue}">${iconSvg(event.icon, 46)}</div>
        <h2>${esc(event.title).toUpperCase()}</h2>
        <p class="event-text">${outcome}</p>
        <div class="panel-actions"><button class="btn" id="event-continue">Descend Further</button></div>
      </div>`);
      $('#event-continue').onclick = () => { sfx.click(); closeOverlay(); showMap(); };
    };
  });
}

function openShop() {
  const discount = hasRelic(run, 'gullFeather') ? 0.8 : 1;
  const price = (base) => Math.round(base * discount);
  const cardStock = rollRewardCards(run.rng, run.act, 'elite')
    .concat(rollRewardCards(run.rng, run.act, 'normal')).slice(0, 5)
    .map((card) => ({ card, price: price(card.rarity === 'rare' ? 165 : card.rarity === 'uncommon' ? 95 : 55), sold: false }));
  const relicStock = rollRelics(run.rng, run, 2)
    .map((relic) => ({ relic, price: price(160), sold: false }));
  let removalPrice = hasRelic(run, 'keepersKey') ? 0 : price(75);

  function render() {
    renderHud();
    openOverlay(`<div class="panel panel-shop" style="max-width:1120px">
      <h2>THE DROWNED MARKET</h2>
      <p class="panel-sub">The enormous shopkeeper gestures at everything. You have <b style="color:#ffd94a">${run.gold} gold</b>.</p>
      <div class="shop-grid">${cardStock.map((item, i) => item.sold
        ? `<div class="card big" style="opacity:0.25;cursor:default"><div class="card-inner"><div class="card-text"><span>SOLD</span></div></div></div>`
        : cardHtml({ id: item.card.id, up: false }, {
            size: 'big', dataAttrs: `data-buy-card="${i}"`,
            priceTag: `<div class="price-tag ${run.gold < item.price ? 'cant' : ''}">${item.price} gold</div>`,
          })).join('')}
      </div>
      <div class="shop-relics">${relicStock.map((item, i) => `
        <div class="relic-offer" data-buy-relic="${i}" style="${item.sold ? 'opacity:0.3;pointer-events:none' : ''}">
          ${relicChipHtml(item.relic, 28)}<h4>${esc(item.relic.name)}</h4><p>${esc(item.relic.text)}</p>
          <p style="color:${run.gold < item.price ? '#ff9d8a' : '#ffd94a'};font-weight:800">${item.sold ? 'SOLD' : `${item.price} gold`}</p>
        </div>`).join('')}
        <div class="relic-offer" id="shop-remove">
          <span class="relic-chip" style="--hue:350">${iconSvg('moon', 28)}</span>
          <h4>Forget a Card</h4><p>The shopkeeper will take one memory off your hands. Permanently.</p>
          <p style="color:${run.gold < removalPrice ? '#ff9d8a' : '#ffd94a'};font-weight:800">${removalPrice === 0 ? 'FREE (Keeper\u2019s Key)' : `${removalPrice} gold`}</p>
        </div>
      </div>
      <div class="panel-actions"><button class="btn" id="shop-leave">Leave the Market</button></div>
    </div>`);
    overlayRoot.querySelectorAll('[data-buy-card]').forEach((el) => {
      el.onclick = () => {
        const item = cardStock[Number(el.dataset.buyCard)];
        if (run.gold < item.price) { toast('Not enough gold.'); return; }
        gainGold(-item.price); item.sold = true;
        run.deck.push({ id: item.card.id, up: false });
        sfx.gold(); toast(`${item.card.name} added to your deck.`); render();
      };
    });
    overlayRoot.querySelectorAll('[data-buy-relic]').forEach((el) => {
      el.onclick = () => {
        const item = relicStock[Number(el.dataset.buyRelic)];
        if (run.gold < item.price) { toast('Not enough gold.'); return; }
        gainGold(-item.price); item.sold = true;
        gainRelic(item.relic.id); render();
      };
    });
    $('#shop-remove').onclick = () => {
      if (run.gold < removalPrice) { toast('Not enough gold.'); return; }
      openDeckPicker('Choose a card to forget', (entry) => {
        gainGold(-removalPrice);
        run.deck.splice(run.deck.indexOf(entry), 1);
        removalPrice += 25;
        toast(`${CARD_BY_ID[entry.id].name} forgotten.`);
        render();
      }, () => true, () => render());
    };
    $('#shop-leave').onclick = () => { sfx.click(); closeOverlay(); showMap(); };
  }
  render();
}

// Deck grid used by the viewer, rest upgrades and shop removal.
function openDeckPicker(title, onPick, filter = () => true, onCancel = null) {
  const entries = [...run.deck].sort((a, b) =>
    CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
  openOverlay(`<div class="panel">
    <h2 style="font-size:27px">${esc(title).toUpperCase()}</h2>
    <p class="panel-sub">${run.deck.length} cards in your deck</p>
    <div class="deck-grid">${entries.map((entry) => {
      const idx = run.deck.indexOf(entry);
      const ok = filter(entry);
      return cardHtml(entry, { size: 'mini', extraClass: ok ? '' : 'unplayable', dataAttrs: `data-pick="${idx}"` });
    }).join('')}</div>
    <div class="panel-actions"><button class="btn btn-ghost btn-small" id="picker-cancel">Cancel</button></div>
  </div>`);
  overlayRoot.querySelectorAll('[data-pick]').forEach((el) => {
    el.onclick = () => {
      const entry = run.deck[Number(el.dataset.pick)];
      if (!filter(entry)) { toast('That card is already upgraded.'); return; }
      onPick(entry);
    };
  });
  $('#picker-cancel').onclick = () => {
    sfx.click();
    if (onCancel) { onCancel(); return; }
    closeOverlay();
    if (screen === 'map') showMap();
    else if (screen === 'combat') renderCombat();
  };
}

function openDeckViewer() {
  openDeckPicker('Your Deck', () => {}, () => false);
  const cancel = $('#picker-cancel');
  if (cancel) cancel.textContent = 'Close';
}

// ---------- combat setup ----------

function makeEnemy(id, act, floor) {
  const def = ENEMY_BY_ID[id];
  const { hpMult, dmgBonus } = scaleFor(act, floor, def.tier);
  const maxHp = Math.round(def.hp * hpMult * run.rng.int(92, 108) / 100);
  return {
    uid: ++enemyUid, def, hp: maxHp, maxHp, block: 0,
    statuses: emptyStatuses(), moveIdx: 0, move: null,
    dmgBonus, phasesHit: new Set(), justSummoned: false,
  };
}

function chooseMove(enemy) {
  const pattern = enemy.def.pattern;
  enemy.move = enemy.def.moves[pattern[enemy.moveIdx % pattern.length]];
  enemy.moveIdx += 1;
}

function startCombat(enemyIds, kind) {
  screen = 'combat';
  selectedCard = -1;
  const maxEnergy = 3 + (hasRelic(run, 'brassWick') ? 1 : 0);
  combat = {
    kind,
    enemies: enemyIds.map((id) => makeEnemy(id, run.act, run.floor)),
    player: {
      hp: run.hp, maxHp: run.maxHp,
      block: hasRelic(run, 'ironBarnacle') ? 10 : 0,
      statuses: emptyStatuses(),
      powers: {},
      energy: maxEnergy, maxEnergy,
    },
    drawPile: run.rng.shuffle(run.deck.map((e) => ({ ...e }))),
    hand: [], discardPile: [], exhaustPile: [],
    turn: 1, lock: false, over: false,
    firstAttackUsed: false, cardsThisTurn: 0, phoenixUsed: false,
    hint: '',
  };
  if (hasRelic(run, 'coralCrown')) combat.player.statuses.radiance += 1;
  for (const enemy of combat.enemies) {
    chooseMove(enemy);
    if (hasRelic(run, 'venomVial')) addStatus(enemy, 'venom', 2);
  }
  drawCards(5 + (hasRelic(run, 'tidePearl') ? 2 : 0));
  renderHud();
  renderCombat();
  if (kind === 'boss') { sfx.boss(); banner(`${enemyIds.map((id) => ENEMY_BY_ID[id].name).join('')}<small>Kill it, or the light goes out</small>`); }
  else if (kind === 'elite') banner(`ELITE<small>${ENEMY_BY_ID[enemyIds[0]].name} guards a relic</small>`, 1700);
  announce(`Combat against ${combat.enemies.map((e) => e.def.name).join(', ')}.`);
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      toast('Discard pile shuffled into your deck.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
  sfx.draw();
}

function syncPlayerHp() {
  run.hp = Math.max(0, combat.player.hp);
  renderHud();
}

// ---------- combat rendering ----------

function statusChipsHtml(combatant) {
  return Object.entries(combatant.statuses)
    .filter(([, v]) => v > 0)
    .map(([key, v]) => {
      const info = STATUS_INFO[key];
      return `<span class="status-chip" style="--c:${info.color}" data-tip="<b>${info.label} ${v}</b><br>${info.tip}">${iconSvg(info.icon, 15)}${v}</span>`;
    }).join('');
}

function intentHtml(enemy) {
  const intent = describeIntent(enemy.move, enemy.dmgBonus, enemy);
  const parts = intent.parts
    ? intent.parts.map((p) => `<span class="intent-part">${iconSvg(p.icon, 19)}${esc(p.label)}</span>`).join('')
    : `<span class="intent-part">${iconSvg(intent.icon, 19)}${esc(intent.label)}</span>`;
  const lethal = enemy.move?.dmg && attackDamage(enemy.move.dmg + enemy.dmgBonus, enemy, combat.player) * (enemy.move.hits || 1)
    >= combat.player.hp + combat.player.block;
  return `<div class="intent danger-${lethal ? 2 : intent.danger}" data-tip="<b>${esc(intent.name || 'Intent')}</b><br>${intentTip(enemy)}">
    ${parts}<span class="intent-name">${esc(intent.name || '')}</span></div>`;
}

function intentTip(enemy) {
  const move = enemy.move;
  if (!move) return '';
  if (move.charge) return 'It is gathering strength. Next turn will hurt — a lot.';
  if (move.summon) return 'It will call another creature into the fight.';
  const bits = [];
  if (move.dmg) bits.push(`Attack for ${attackDamage(move.dmg + enemy.dmgBonus, enemy, combat.player)}${move.hits > 1 ? ` × ${move.hits} hits` : ''} damage`);
  if (move.block) bits.push(`gain ${move.block} Shell`);
  if (move.selfStatus) bits.push(`gain ${move.selfAmt} ${STATUS_INFO[move.selfStatus].label}`);
  if (move.status) bits.push(`apply ${move.amt} ${STATUS_INFO[move.status].label} to you`);
  if (move.status2) bits.push(`apply ${move.amt2} ${STATUS_INFO[move.status2].label} to you`);
  if (move.heal) bits.push(`heal ${move.heal} HP`);
  return `Next turn it will ${bits.join(', ')}.`;
}

const ENEMY_SLOTS = {
  1: [{ x: 830, size: 250 }],
  2: [{ x: 705, size: 225 }, { x: 985, size: 225 }],
  3: [{ x: 615, size: 205 }, { x: 845, size: 215 }, { x: 1068, size: 205 }],
  4: [{ x: 560, size: 180 }, { x: 760, size: 190 }, { x: 955, size: 190 }, { x: 1140, size: 180 }],
};

function renderCombat() {
  if (!combat) return;
  const p = combat.player;
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const slots = ENEMY_SLOTS[Math.min(4, Math.max(1, alive.length))];
  const selected = selectedCard >= 0 ? cardView(combat.hand[selectedCard]) : null;
  const targeting = selected && selected.target === 'enemy';

  const enemiesHtml = alive.map((enemy, i) => {
    const slot = slots[i];
    const size = Math.round(slot.size * (enemy.def.tier === 'boss' ? 1.28 : enemy.def.scale));
    const top = enemy.def.tier === 'boss' ? 122 : 184 - (size - 205) / 2;
    return `<div class="combatant enemy ${enemy.def.tier === 'boss' ? 'boss-size' : ''} ${targeting ? 'targetable' : ''}"
        data-enemy="${enemy.uid}" style="left:${slot.x - size / 2}px;top:${top}px;width:${Math.max(size, 210)}px;margin-left:${(size - Math.max(size, 210)) / 2}px">
      ${intentHtml(enemy)}
      <div class="art" style="animation-delay:${i * 0.7}s">${creatureSvg(enemy.def.art, enemy.def.palette, size)}</div>
      <div><span class="name-plate ${enemy.def.tier}">${esc(enemy.def.name)}</span></div>
      ${hpBarHtml(enemy.hp, enemy.maxHp, enemy.block)}
      <div class="status-row">${statusChipsHtml(enemy)}</div>
    </div>`;
  }).join('');

  const pips = Array.from({ length: p.maxEnergy }, (_, i) => `<i class="${i < p.energy ? 'lit' : ''}"></i>`).join('');
  const handHtml = combat.hand.map((entry, i) => {
    const card = cardView(entry);
    const mid = (combat.hand.length - 1) / 2;
    const rotate = (i - mid) * 3.6;
    const lift = Math.abs(i - mid) * 8;
    const playable = card.cost <= p.energy && !combat.lock && !combat.over;
    return cardHtml(entry, {
      extraClass: `${playable ? 'playable' : 'unplayable'} ${i === selectedCard ? 'selected' : ''}`,
      style: `transform:rotate(${rotate}deg) translateY(${lift}px);z-index:${10 + i}`,
      dataAttrs: `data-hand="${i}"`,
    });
  }).join('');

  const powers = Object.entries(p.powers).filter(([, v]) => v > 0);
  const powerChips = powers.map(([key, v]) =>
    `<span class="status-chip" style="--c:#e6dcff" data-tip="<b>${esc(POWER_NAMES[key] || key)}</b><br>${esc(POWER_TIPS[key] || '')}">${iconSvg('star', 15)}${v}</span>`).join('');

  screenEl.innerHTML = `
    <div class="combat-wrap">
      <div class="turn-tag">${ACTS[run.act - 1].short.toUpperCase()} · ${combat.kind === 'boss' ? 'BOSS' : combat.kind === 'elite' ? 'ELITE' : 'BATTLE'} · TURN ${combat.turn}</div>
      <div class="combatant player" data-player="1" style="left:88px;top:246px;width:250px">
        <div class="art">${creatureSvg('keeper', KEEPER_PALETTE, 218)}</div>
        <div><span class="name-plate">The Last Keeper</span></div>
        ${hpBarHtml(p.hp, p.maxHp, p.block)}
        <div class="status-row">${statusChipsHtml(p)}${powerChips}</div>
      </div>
      ${enemiesHtml}
      <div class="pile pile-draw" id="pile-draw" data-tip="<b>Draw pile</b><br>${combat.drawPile.length} cards. Click to view your deck.">
        <div class="pile-card">${iconSvg('flame', 30)}</div>
        <div class="pile-count">${combat.drawPile.length}</div><div class="pile-label">DRAW</div>
      </div>
      <div class="pile pile-discard" id="pile-discard" data-tip="<b>Discard pile</b><br>${combat.discardPile.length} cards. Shuffled back when your deck runs out.">
        <div class="pile-card" style="filter:saturate(0.4) brightness(0.8)">${iconSvg('moon', 30)}</div>
        <div class="pile-count">${combat.discardPile.length}</div><div class="pile-label">DISCARD</div>
      </div>
      ${combat.exhaustPile.length ? `<div class="pile pile-exhaust" data-tip="<b>Exhausted</b><br>${combat.exhaustPile.length} cards gone for this combat.">
        <div class="pile-card" style="filter:grayscale(0.9) brightness(0.65)">${iconSvg('skull', 28)}</div>
        <div class="pile-count">${combat.exhaustPile.length}</div><div class="pile-label">EXHAUST</div>
      </div>` : ''}
      <div class="energy-orb" data-tip="<b>Glow ${p.energy} / ${p.maxEnergy}</b><br>Your energy. Cards cost Glow; it refills each turn.">
        <div class="energy-num">${p.energy}/${p.maxEnergy}</div>
        <div class="energy-label">GLOW</div>
        <div class="energy-pips">${pips}</div>
      </div>
      <button class="end-turn ${p.energy === 0 && !combat.lock ? 'ready' : ''}" id="end-turn" ${combat.lock || combat.over ? 'disabled' : ''}>
        End Turn<small>PRESS E</small>
      </button>
      ${combat.hint ? `<div class="hint-bar">${esc(combat.hint)}</div>` : ''}
      <div class="hand">${handHtml}</div>
    </div>`;

  screenEl.querySelectorAll('[data-hand]').forEach((el) => {
    el.onclick = () => onCardClicked(Number(el.dataset.hand));
    el.onmouseenter = () => sfx.hover();
  });
  screenEl.querySelectorAll('[data-enemy]').forEach((el) => {
    el.onclick = () => onEnemyClicked(Number(el.dataset.enemy));
  });
  const endBtn = $('#end-turn');
  if (endBtn) endBtn.onclick = () => { initAudio(); endPlayerTurn(); };
  const drawPile = $('#pile-draw');
  if (drawPile) drawPile.onclick = () => openDeckViewer();
}

const POWER_NAMES = {
  emberHeart: 'Ember Heart', thornShell: 'Thorn Shell', crownOfTides: 'Crown of Tides',
  tideEngine: 'Tide Engine', lanternOil: 'Bottomless Oil', phoenixWick: 'Phoenix Wick',
};
const POWER_TIPS = {
  emberHeart: 'Scorch you apply is stronger, and burns harder.',
  thornShell: 'Attackers take damage back when they hit you.',
  crownOfTides: 'Gain Shell at the start of your turn.',
  tideEngine: 'Draw an extra card each turn.',
  lanternOil: 'Gain extra Glow each turn.',
  phoenixWick: 'The first time you would die, heal instead.',
};

// ---------- playing cards ----------

function onCardClicked(index) {
  initAudio();
  if (!combat || combat.lock || combat.over || overlayOpen) return;
  const entry = combat.hand[index];
  if (!entry) return;
  const card = cardView(entry);
  if (card.cost > combat.player.energy) {
    toast(`Not enough Glow — ${card.name} costs ${card.cost}.`);
    sfx.debuff();
    return;
  }
  if (card.target === 'enemy') {
    selectedCard = selectedCard === index ? -1 : index;
    combat.hint = selectedCard >= 0 ? `${card.name}: choose a target (Esc to cancel).` : '';
    sfx.click();
    renderCombat();
  } else {
    playCard(index, null);
  }
}

function onEnemyClicked(uid) {
  if (!combat || combat.lock || combat.over || selectedCard < 0) return;
  const enemy = combat.enemies.find((e) => e.uid === uid && e.hp > 0);
  if (!enemy) return;
  const index = selectedCard;
  selectedCard = -1;
  playCard(index, enemy);
}

async function playCard(index, target) {
  const entry = combat.hand[index];
  const card = cardView(entry);
  const p = combat.player;
  combat.lock = true;
  combat.hint = '';
  p.energy -= card.cost;
  combat.hand.splice(index, 1);
  run.stats.cardsPlayed += 1;
  combat.cardsThisTurn += 1;
  sfx.playCard();

  // The card flies from the hand to its target before effects land.
  const cardEl = screenEl.querySelector(`[data-hand="${index}"]`);
  const targetEl = target
    ? screenEl.querySelector(`[data-enemy="${target.uid}"] .art`)
    : screenEl.querySelector('[data-player] .art');
  if (cardEl && targetEl) {
    const from = centreOf(cardEl);
    const to = centreOf(targetEl);
    const clone = cardEl.cloneNode(true);
    clone.className = 'card flying-card';
    clone.style.cssText = `left:${from.x - 75}px;top:${from.y - 105}px;--hue:${card.hue}`;
    $('#fx-layer').appendChild(clone);
    renderCombat();
    requestAnimationFrame(() => {
      clone.style.left = `${to.x - 45}px`;
      clone.style.top = `${to.y - 63}px`;
      clone.style.transform = 'scale(0.6) rotate(6deg)';
      clone.style.opacity = '0.25';
    });
    await sleep(330);
    clone.remove();
  } else {
    renderCombat();
  }

  const fx = card.fx;
  const targets = card.target === 'all'
    ? combat.enemies.filter((e) => e.hp > 0)
    : target ? [target] : [];

  if (fx.selfDmg) {
    p.hp = Math.max(0, p.hp - fx.selfDmg);
    floatAtPlayer(`-${fx.selfDmg}`, '#ff9d8a', 30);
    sfx.hurt();
    syncPlayerHp();
    if (await checkPlayerDeath()) return;
  }

  // Damage (possibly several hits, possibly a special formula).
  let baseDmg = fx.dmg || 0;
  if (fx.special === 'scorchBurst' && target) baseDmg = target.statuses.scorch * (fx.mult || 2);
  if (fx.special === 'shellSlam') baseDmg = p.block;
  if (fx.special === 'relicBonus') baseDmg = fx.dmg + run.relics.length * (2 + (fx.bonus || 0));
  if (fx.special === 'kelpBonus' && target?.statuses.scorch > 0) baseDmg += fx.bonus;
  if (fx.special === 'pinpoint' && target?.statuses.exposed > 0) baseDmg *= 2;
  if (fx.stripBlock && target) target.block = 0;

  let killedAny = false;
  if (baseDmg > 0 || fx.special === 'shellSlam' || fx.special === 'scorchBurst') {
    const hits = fx.hits || 1;
    for (let hit = 0; hit < hits; hit++) {
      for (const enemy of targets) {
        if (enemy.hp <= 0) continue;
        let dmg = attackDamage(baseDmg, p, enemy);
        if (!combat.firstAttackUsed && hasRelic(run, 'mothLantern') && card.type === 'attack') {
          dmg += 8;
          combat.firstAttackUsed = true;
          toast('Moth Lantern flares: +8 damage!');
        }
        const result = dealDamage(enemy, dmg);
        run.stats.damageDealt += result.dealt;
        sfx.hit(dmg >= 16);
        if (dmg >= 16) shake();
        flashEnemy(enemy);
        floatAtEnemy(enemy, result.dealt > 0 ? `-${result.dealt}` : 'Blocked',
          result.dealt > 0 ? '#ffd98a' : '#9fd9ff', result.dealt >= 16 ? 48 : 36);
        burstAtEnemy(enemy, card.fx.scorch ? 'ember' : 'spark', dmg >= 16 ? 34 : 20);
        if (result.killed) killedAny = true;
        await checkBossPhase(enemy);
      }
      renderCombat();
      if (hit < hits - 1) await sleep(190);
    }
  }

  // Statuses on targets (Scorch is boosted by Ember Heart / Ember Locket).
  const scorchBoost = (p.powers.emberHeart || 0) + (hasRelic(run, 'emberLocket') ? 1 : 0);
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (fx.scorch) { addStatus(enemy, 'scorch', fx.scorch + scorchBoost); burstAtEnemy(enemy, 'ember', 16); }
    if (fx.exposed) addStatus(enemy, 'exposed', fx.exposed);
    if (fx.venom) { addStatus(enemy, 'venom', fx.venom); burstAtEnemy(enemy, 'venom', 14); }
    if (fx.dimmed) addStatus(enemy, 'dimmed', fx.dimmed);
  }
  if (fx.scorch || fx.venom) sfx.burn();
  else if (fx.exposed || fx.dimmed) sfx.debuff();

  // Keeper-side effects.
  if (fx.block) {
    const gained = gainBlock(p, fx.block);
    floatAtPlayer(`+${gained} Shell`, '#9fd9ff', 27);
    sfx.blocked();
  }
  if (fx.radiance) { addStatus(p, 'radiance', fx.radiance); sfx.buff(); }
  if (fx.cleanse) { p.statuses.dimmed = 0; p.statuses.exposed = 0; p.statuses.brittle = 0; p.statuses.venom = 0; sfx.heal(); }
  if (fx.heal) {
    p.hp = Math.min(p.maxHp, p.hp + fx.heal);
    floatAtPlayer(`+${fx.heal}`, '#8ae86a', 32);
    sfx.heal(); syncPlayerHp();
  }
  if (fx.glow) { p.energy += fx.glow; floatAtPlayer(`+${fx.glow} Glow`, '#ffe9a8', 27); }
  if (fx.power) {
    p.powers[fx.power] = (p.powers[fx.power] || 0) + (fx.powerAmt || 1);
    toast(`${POWER_NAMES[fx.power]} — ${POWER_TIPS[fx.power]}`);
    sfx.buff();
  }
  if (fx.special === 'sluice') {
    const discarded = combat.hand.length;
    combat.discardPile.push(...combat.hand);
    combat.hand = [];
    drawCards(discarded + 1 + (fx.bonus || 0));
  }
  if (fx.special === 'secondWind') {
    const gained = gainBlock(p, Math.min(16 + (fx.bonus || 0) * 4, combat.discardPile.length * (4 + (fx.bonus || 0))));
    floatAtPlayer(`+${gained} Shell`, '#9fd9ff', 27);
    sfx.blocked();
  }
  if (fx.draw) drawCards(fx.draw);
  if (fx.special === 'drawOnKill' && killedAny) { drawCards(1); toast('Hookline reels in a card.'); }
  if (hasRelic(run, 'pocketTide') && combat.cardsThisTurn % 3 === 0) {
    drawCards(1);
    toast('Pocket Tide: draw 1.');
  }

  // Where the card goes afterwards.
  if (card.type === 'power' || fx.exhaust) combat.exhaustPile.push(entry);
  else combat.discardPile.push(entry);

  renderCombat();
  await sleep(160);
  combat.lock = false;
  if (await checkCombatEnd()) return;
  renderCombat();
}

function flashEnemy(enemy) {
  const el = screenEl.querySelector(`[data-enemy="${enemy.uid}"]`);
  if (el) { el.classList.add('hit-flash'); setTimeout(() => el.classList.remove('hit-flash'), 170); }
}
function floatAtEnemy(enemy, text, color, size) {
  const el = screenEl.querySelector(`[data-enemy="${enemy.uid}"] .art`);
  if (el) { const c = centreOf(el); floatText(c.x + (Math.random() * 36 - 18), c.y - 30, text, color, size); }
}
function burstAtEnemy(enemy, kind, count) {
  const el = screenEl.querySelector(`[data-enemy="${enemy.uid}"] .art`);
  if (el) { const c = centreOf(el); burst(c.x, c.y, kind, count); }
}
function floatAtPlayer(text, color, size) {
  const el = screenEl.querySelector('[data-player] .art');
  if (el) { const c = centreOf(el); floatText(c.x, c.y - 40, text, color, size); }
}

async function checkBossPhase(enemy) {
  if (!enemy.def.phases || enemy.hp <= 0) return;
  for (const phase of enemy.def.phases) {
    if (enemy.hp / enemy.maxHp <= phase.at && !enemy.phasesHit.has(phase.at)) {
      enemy.phasesHit.add(phase.at);
      banner(phase.banner, 2300);
      sfx.boss(); shake();
      if (phase.selfStatus) addStatus(enemy, phase.selfStatus, phase.selfAmt);
      if (phase.block) enemy.block += phase.block;
      if (phase.summon) summonEnemy(phase.summon);
      renderCombat();
      await sleep(900);
    }
  }
}

function summonEnemy(id) {
  if (combat.enemies.filter((e) => e.hp > 0).length >= 4) return null;
  const enemy = makeEnemy(id, run.act, run.floor);
  enemy.justSummoned = true;
  chooseMove(enemy);
  combat.enemies.push(enemy);
  toast(`${enemy.def.name} joins the fight!`);
  return enemy;
}

// ---------- enemy turn ----------

async function endPlayerTurn() {
  if (!combat || combat.lock || combat.over || overlayOpen) return;
  combat.lock = true;
  selectedCard = -1;
  combat.hint = '';
  sfx.turn();

  // End of keeper turn: Fading vanishes, Retain stays, the rest discard.
  const kept = [];
  for (const entry of combat.hand) {
    const card = cardView(entry);
    if (card.fx.fading) combat.exhaustPile.push(entry);
    else if (card.fx.retain) kept.push(entry);
    else combat.discardPile.push(entry);
  }
  combat.hand = kept;
  if (hasRelic(run, 'stormGlass') && combat.player.block === 0) {
    combat.player.block += 6;
    toast('Storm Glass: +6 Shell.');
  }
  decayDebuffs(combat.player);
  renderCombat();
  await sleep(420);

  // Enemies act in order; their start-of-turn Scorch/Venom ticks first.
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || combat.over) continue;
    enemy.block = 0;
    const scorchBonus = combat.player.powers.emberHeart ? 1 : 0;
    for (const event of tickStatuses(enemy, scorchBonus)) {
      floatAtEnemy(enemy, `-${event.dealt}`, event.kind === 'scorch' ? '#ff9d4a' : '#8ae86a', 32);
      burstAtEnemy(enemy, event.kind === 'scorch' ? 'ember' : 'venom', 18);
      if (event.kind === 'scorch') sfx.burn(); else sfx.poison();
      renderCombat();
      await sleep(430);
    }
    if (enemy.hp <= 0) { await onEnemyDeath(enemy); continue; }
    if (await checkCombatEnd()) return;
    if (!enemy.justSummoned) await enemyActs(enemy);
    enemy.justSummoned = false;
    decayDebuffs(enemy);
    chooseMove(enemy);
    renderCombat();
    if (await checkPlayerDeath()) return;
    await sleep(240);
  }
  if (await checkCombatEnd()) return;

  // Start of keeper turn.
  combat.turn += 1;
  combat.cardsThisTurn = 0;
  const p = combat.player;
  p.block = hasRelic(run, 'mirrorShard') ? Math.floor(p.block / 2) : 0;
  for (const event of tickStatuses(p)) {
    floatAtPlayer(`-${event.dealt}`, event.kind === 'scorch' ? '#ff9d4a' : '#8ae86a', 32);
    sfx.hurt(); syncPlayerHp();
    renderCombat();
    await sleep(430);
  }
  if (await checkPlayerDeath()) return;
  if (p.powers.crownOfTides) gainBlock(p, p.powers.crownOfTides);
  p.energy = p.maxEnergy + (p.powers.lanternOil || 0);
  drawCards(5 + (p.powers.tideEngine || 0));
  combat.lock = false;
  combat.hint = combat.turn === 2 ? 'Intents show what enemies do next — Shell up against big numbers.' : '';
  renderCombat();
  announce(`Turn ${combat.turn}. Your move.`);
}

async function enemyActs(enemy) {
  const move = enemy.move;
  const p = combat.player;
  const el = screenEl.querySelector(`[data-enemy="${enemy.uid}"]`);
  if (move.dmg) {
    if (el) el.classList.add('lunge-left');
    await sleep(210);
    const hits = move.hits || 1;
    for (let hit = 0; hit < hits; hit++) {
      const dmg = attackDamage(move.dmg + enemy.dmgBonus, enemy, p);
      const result = dealDamage(p, dmg);
      if (result.dealt > 0) {
        floatAtPlayer(`-${result.dealt}`, '#ff8a7a', result.dealt >= 16 ? 46 : 36);
        sfx.hurt();
        if (result.dealt >= 16) shake();
        const playerEl = screenEl.querySelector('[data-player]');
        if (playerEl) { playerEl.classList.add('hit-flash'); setTimeout(() => playerEl.classList.remove('hit-flash'), 170); }
      } else {
        floatAtPlayer('Blocked', '#9fd9ff', 28);
        sfx.blocked();
      }
      if (p.powers.thornShell && enemy.hp > 0) {
        const thorn = dealDamage(enemy, p.powers.thornShell);
        floatAtEnemy(enemy, `-${thorn.dealt}`, '#8ae86a', 26);
      }
      syncPlayerHp();
      renderCombat();
      if (p.hp <= 0) break;
      if (hit < hits - 1) await sleep(230);
    }
    if (el) el.classList.remove('lunge-left');
  }
  if (move.block) { gainBlock(enemy, move.block); floatAtEnemy(enemy, `+${move.block} Shell`, '#9fd9ff', 25); }
  if (move.selfStatus) { addStatus(enemy, move.selfStatus, move.selfAmt); sfx.buff(); }
  if (move.status) { addStatus(p, move.status, move.amt); sfx.debuff(); toast(`${enemy.def.name} applies ${move.amt} ${STATUS_INFO[move.status].label} to you.`); }
  if (move.status2) addStatus(p, move.status2, move.amt2);
  if (move.heal) { enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal); floatAtEnemy(enemy, `+${move.heal}`, '#8ae86a', 28); }
  if (move.summon) { summonEnemy(move.summon); sfx.debuff(); }
  if (move.charge) { sfx.debuff(); burstAtEnemy(enemy, 'spark', 16); }
  renderCombat();
  await sleep(300);
}

async function onEnemyDeath(enemy) {
  run.stats.kills += 1;
  if (enemy.def.tier === 'elite') run.stats.elites += 1;
  if (enemy.def.tier === 'boss') run.stats.bosses += 1;
  sfx.death();
  burstAtEnemy(enemy, 'soul', 36);
  const el = screenEl.querySelector(`[data-enemy="${enemy.uid}"]`);
  if (el) el.classList.add('dying');
  await sleep(480);
  renderCombat();
}

// Returns true when combat is finished (victory handled).
async function checkCombatEnd() {
  if (!combat || combat.over) return combat?.over || false;
  const dead = combat.enemies.filter((e) => e.hp <= 0 && !e.counted);
  for (const enemy of dead) { enemy.counted = true; await onEnemyDeath(enemy); }
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    await onVictory();
    return true;
  }
  return false;
}

// Returns true when the keeper is truly dead (defeat handled).
async function checkPlayerDeath() {
  if (!combat || combat.player.hp > 0) return false;
  const p = combat.player;
  if (p.powers.phoenixWick && !combat.phoenixUsed) {
    combat.phoenixUsed = true;
    p.hp = p.powers.phoenixWick;
    banner('PHOENIX WICK<small>The last light refuses to go out</small>');
    sfx.heal(); syncPlayerHp(); renderCombat();
    await sleep(900);
    return false;
  }
  if (hasRelic(run, 'lastMatch') && !run.lastMatchUsed) {
    run.lastMatchUsed = true;
    p.hp = Math.ceil(p.maxHp * 0.3);
    banner('THE LAST MATCH<small>Struck in the dark, just in time</small>');
    sfx.heal(); syncPlayerHp(); renderCombat();
    await sleep(900);
    return false;
  }
  combat.over = true;
  syncPlayerHp();
  await sleep(600);
  showDefeat();
  return true;
}

// ---------- victory, rewards, deeper acts ----------

async function onVictory() {
  // Map nodes call regular fights 'battle'; reward tables call them 'normal'.
  const kind = combat.kind === 'battle' ? 'normal' : combat.kind;
  sfx.victory();
  if (hasRelic(run, 'saltCharm')) {
    run.hp = Math.min(run.maxHp, run.hp + 6);
    toast('Salt Charm: +6 HP.');
  }
  renderHud();
  await sleep(650);
  if (kind === 'boss' && run.act === 3) { showVictory(); return; }
  const baseGold = kind === 'boss' ? run.rng.int(90, 120)
    : kind === 'elite' ? run.rng.int(55, 85) : run.rng.int(18, 38);
  const gold = Math.round(baseGold * (hasRelic(run, 'gildedHook') ? 1.25 : 1));
  openReward({
    kind, gold,
    cards: rollRewardCards(run.rng, run.act, kind),
    relics: kind === 'normal' ? [] : rollRelics(run.rng, run, 2),
  });
}

function openReward({ kind, gold, cards, relics }) {
  gainGold(gold, true);
  sfx.gold();
  let cardTaken = false;
  let relicTaken = relics.length === 0;
  const title = kind === 'boss' ? 'THE WAY DOWN OPENS' : kind === 'elite' ? 'ELITE SLAIN' : 'VICTORY';
  function render() {
    openOverlay(`<div class="panel panel-reward">
      <h2>${title}</h2>
      <div class="reward-loot"><span class="loot-chip">${iconSvg('coin', 19)} +${gold} gold</span>
      ${hasRelic(run, 'saltCharm') ? `<span class="loot-chip">${iconSvg('heart', 18)} Salt Charm +6 HP</span>` : ''}</div>
      <p class="panel-sub">${cardTaken ? 'Card added to your deck.' : 'Choose a card for your deck — or skip to keep it lean.'}</p>
      <div class="reward-cards">${cards.map((card) => cardHtml({ id: card.id, up: false },
        { size: 'big', extraClass: cardTaken ? 'unplayable' : '', dataAttrs: `data-reward-card="${card.id}"` })).join('')}</div>
      ${relics.length ? `<p class="panel-sub" style="margin-top:14px">${relicTaken ? 'Relic claimed.' : 'And claim a relic:'}</p>
      <div class="reward-relics">${relics.map((r) => `
        <div class="relic-offer ${relicTaken ? '' : ''}" data-reward-relic="${r.id}" style="${relicTaken ? 'opacity:0.45;pointer-events:none' : ''}">
          ${relicChipHtml(r, 28)}<h4>${esc(r.name)}</h4><p>${esc(r.text)}</p></div>`).join('')}</div>` : ''}
      <div class="panel-actions">
        ${cardTaken ? '' : '<button class="btn btn-ghost btn-small" id="reward-skip">Skip Card</button>'}
        <button class="btn" id="reward-continue" ${relicTaken ? '' : 'disabled'}>${kind === 'boss' ? 'Descend to the Next Act' : 'Continue the Descent'}</button>
      </div>
    </div>`);
    overlayRoot.querySelectorAll('[data-reward-card]').forEach((el) => {
      el.onclick = () => {
        if (cardTaken) return;
        cardTaken = true;
        run.deck.push({ id: el.dataset.rewardCard, up: false });
        sfx.buff();
        el.classList.add('chosen');
        renderHud();
        render();
      };
    });
    overlayRoot.querySelectorAll('[data-reward-relic]').forEach((el) => {
      el.onclick = () => {
        if (relicTaken) return;
        relicTaken = true;
        gainRelic(el.dataset.rewardRelic);
        render();
      };
    });
    const skip = $('#reward-skip');
    if (skip) skip.onclick = () => { cardTaken = true; sfx.click(); render(); };
    $('#reward-continue').onclick = () => {
      sfx.click();
      closeOverlay();
      if (kind === 'boss') nextAct();
      else showMap();
    };
  }
  render();
}

function nextAct() {
  run.act += 1;
  run.floor = 0;
  run.currentNode = null;
  run.hp = Math.min(run.maxHp, run.hp + Math.ceil(run.maxHp * 0.3));
  run.map = generateMap(run.rng, run.act);
  showMap();
  banner(`${ACTS[run.act - 1].name}<small>The lantern burns lower. So do you. (+30% HP)</small>`, 2800);
  sfx.boss();
}

function statsHtml() {
  const s = run.stats;
  return `<div class="stats-table">
    <div><span>Act reached</span><b>${run.act} — ${ACTS[run.act - 1].short}</b></div>
    <div><span>Floor</span><b>${run.floor}</b></div>
    <div><span>Creatures slain</span><b>${s.kills}</b></div>
    <div><span>Elites / Bosses</span><b>${s.elites} / ${s.bosses}</b></div>
    <div><span>Cards played</span><b>${s.cardsPlayed}</b></div>
    <div><span>Damage dealt</span><b>${s.damageDealt}</b></div>
    <div><span>Deck / Relics</span><b>${run.deck.length} cards · ${run.relics.length} relics</b></div>
    <div><span>Seed</span><b>${esc(run.seed)}</b></div>
    <div><span>Final score</span><b>${score()}</b></div>
  </div>`;
}

function showVictory() {
  screen = 'title';
  sfx.victory();
  openOverlay(`<div class="panel">
    <div class="event-art" style="--hue:45">${iconSvg('sun', 48)}</div>
    <h2 class="end-title victory">DAWN, AT LAST</h2>
    <p class="event-text">The Drowned Crown shatters. For the first time in a century,
      light climbs the trench instead of sinking — and somewhere far above,
      a lighthouse keeper who does not exist yet looks up and smiles.</p>
    ${statsHtml()}
    <div class="panel-actions">
      <button class="btn" id="end-again">Descend Again</button>
      <button class="btn btn-ghost" id="end-title">Title Screen</button>
    </div></div>`);
  $('#end-again').onclick = () => { newRun(); showMap(); };
  $('#end-title').onclick = () => showTitle(run.seed);
  announce('Victory. The Drowned Crown is slain.');
}

function showDefeat() {
  screen = 'title';
  sfx.defeat();
  openOverlay(`<div class="panel">
    <div class="event-art" style="--hue:350">${iconSvg('moon', 48)}</div>
    <h2 class="end-title defeat">THE LIGHT GOES OUT</h2>
    <p class="event-text">The trench keeps what it catches. Your lantern drifts down
      to join the others, still warm, waiting for the next keeper brave or
      foolish enough to dive.</p>
    ${statsHtml()}
    <div class="panel-actions">
      <button class="btn" id="end-again">Try Another Descent</button>
      <button class="btn btn-ghost" id="end-title">Title Screen</button>
    </div></div>`);
  $('#end-again').onclick = () => { newRun(); showMap(); };
  $('#end-title').onclick = () => showTitle(run.seed);
  announce('Defeat. The light goes out.');
}

// ---------- input, tooltip, scaling ----------

document.addEventListener('keydown', (event) => {
  if (event.target.tagName === 'INPUT') return;
  const key = event.key.toLowerCase();
  if (key === 'm') { initAudio(); setMuted(!isMuted()); renderHud(); return; }
  if (overlayOpen) {
    if (key === 'escape') { closeOverlay(); if (screen === 'map') showMap(); else if (screen === 'combat') renderCombat(); }
    return;
  }
  if (screen !== 'combat' || !combat) return;
  if (key >= '1' && key <= '9') onCardClicked(Number(key) - 1);
  else if (key === 'e' || key === ' ') { event.preventDefault(); initAudio(); endPlayerTurn(); }
  else if (key === 'escape' && selectedCard >= 0) { selectedCard = -1; combat.hint = ''; renderCombat(); }
  else if (key === 'd') openDeckViewer();
});

const tooltipEl = $('#tooltip');
document.addEventListener('mouseover', (event) => {
  const holder = event.target.closest('[data-tip]');
  if (!holder) { tooltipEl.classList.add('hidden'); return; }
  tooltipEl.innerHTML = holder.dataset.tip;
  tooltipEl.classList.remove('hidden');
});
document.addEventListener('mousemove', (event) => {
  if (tooltipEl.classList.contains('hidden')) return;
  const s = stage.getBoundingClientRect();
  const x = (event.clientX - s.left) / stageScale;
  const y = (event.clientY - s.top) / stageScale;
  tooltipEl.style.left = `${Math.min(1280 - 316, Math.max(8, x + 18))}px`;
  tooltipEl.style.top = `${Math.min(800 - 130, Math.max(60, y + 16))}px`;
});
document.addEventListener('pointerdown', () => initAudio(), { once: true });

function fitStage() {
  stageScale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `scale(${stageScale})`;
}
window.addEventListener('resize', fitStage);

// ---------- screenshot staging (real code paths, fixed seeds) ----------

function stageShot(name) {
  const shot = SHOTS[name];
  if (!shot) return false;
  newRun(shot.seed);
  const r = shot.run;
  run.act = r.act; run.floor = r.floor; run.hp = r.hp; run.maxHp = r.maxHp; run.gold = r.gold;
  run.relics = [...r.relics];
  for (const id of r.extraDeck || []) run.deck.push({ id, up: false });
  run.map = generateMap(run.rng, run.act);

  if (name === 'map') {
    // Walk a real route up the map so visited/reachable states are genuine.
    let node = run.rng.pick(run.map.rows[0]);
    for (let step = 0; step < shot.mapPath; step++) {
      node.visited = true;
      run.currentNode = node.id;
      run.floor = node.row + 1;
      const next = node.next.map((id) => run.map.nodes[id]);
      if (!next.length) break;
      node = run.rng.pick(next);
    }
    run.floor = r.floor;
    showMap();
    return true;
  }

  const c = shot.combat;
  startCombat(c.enemies.map((e) => e.id), name === 'boss' ? 'boss' : name === 'reward' ? 'elite' : 'battle');
  combat.enemies.forEach((enemy, i) => {
    const spec = c.enemies[i];
    enemy.hp = Math.max(1, Math.round(enemy.maxHp * spec.hpFrac));
    enemy.moveIdx = spec.moveIdx;
    enemy.move = enemy.def.moves[enemy.def.pattern[spec.moveIdx % enemy.def.pattern.length]];
    enemy.block = spec.block || 0;
    Object.assign(enemy.statuses, spec.statuses || {});
  });
  combat.hand = c.hand.map((id) => ({ id, up: false }));
  combat.player.energy = c.energy;
  combat.player.block = c.block;
  combat.turn = c.turn;
  Object.assign(combat.player.statuses, c.playerStatuses || {});
  combat.discardPile = Array.from({ length: c.discardCount || 0 }, () => ({ id: 'jab', up: false }));
  combat.hint = c.hint || '';
  renderHud();
  renderCombat();
  if (c.banner) banner(c.banner, 0);
  if (c.damageNumber) {
    // A damage number frozen mid-flight, as a screenshot of real combat
    // would catch it — same element and styling the game itself spawns.
    const enemy = combat.enemies[c.damageNumber.enemy];
    const el = screenEl.querySelector(`[data-enemy="${enemy.uid}"] .art`);
    if (el) {
      const centre = centreOf(el);
      floatText(centre.x + 26, centre.y - 34, c.damageNumber.text, c.damageNumber.color, c.damageNumber.size, true);
    }
  }
  if (name === 'reward') {
    openReward({
      kind: shot.reward.kind, gold: shot.reward.gold,
      cards: shot.reward.cards.map((id) => CARD_BY_ID[id]),
      relics: shot.reward.relics.map((id) => RELIC_BY_ID[id]),
    });
  }
  return true;
}

// ---------- boot ----------

fitStage();
initBackground($('#abyss'));
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
// Screenshot staging shows the settled frame: no entrance fade to catch
// mid-animation (styles.css keys off this class).
if (shotName) document.body.classList.add('shot-mode');
if (!shotName || !stageShot(shotName)) {
  showTitle(params.get('seed') || '');
}
window.__lumenfall = { get run() { return run; }, get combat() { return combat; } };
