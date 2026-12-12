// art.js — every visual in LUMENFALL is drawn here as inline SVG: 22 stroke
// icons for cards/relics/nodes, and 19 procedural creatures (18 enemies plus
// the lantern-keeper) built from layered silhouettes, gradients and glowing
// eyes. No image files, no fonts, nothing fetched — the abyss is code.

let uid = 0;

// ---- icons (24×24 stroke glyphs) ----
const ICON_PATHS = {
  blade: 'M5 19 L17 4 L20 3 L19 7 L8 19 Z M5 19 L3 21 M14 14 L17 17',
  shield: 'M12 3 L19 5 V11 C19 16 16 19 12 21 C8 19 5 16 5 11 V5 Z M12 7 V17',
  flame: 'M12 3 C14 7 17 9 17 13 A5 5 0 1 1 7 13 C7 10 9 8 10 6 C11 8 12 9 12 9 C12 7 12 5 12 3 Z',
  wave: 'M2 9 C5 5 8 5 11 9 C14 13 17 13 22 8 M2 15 C5 11 8 11 11 15 C14 19 17 19 22 14',
  hook: 'M15 3 V13 A5 5 0 1 1 5 13 M15 3 L18 6 M15 3 L12 6',
  eye: 'M2 12 C6 5 18 5 22 12 C18 19 6 19 2 12 Z M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9',
  net: 'M4 4 H20 V20 H4 Z M4 9 H20 M4 14 H20 M9 4 V20 M14 4 V20',
  anchor: 'M12 4 A2 2 0 1 0 12 8 A2 2 0 1 0 12 4 M12 8 V20 M5 13 C5 18 8 20 12 20 C16 20 19 18 19 13 M5 13 L3 16 M5 13 L8 15 M19 13 L21 16 M19 13 L16 15',
  spark: 'M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z',
  leaf: 'M5 19 C5 10 10 4 20 4 C20 14 14 19 5 19 Z M5 19 C8 14 12 10 17 7',
  spiral: 'M12 12 m-2 0 a2 2 0 1 1 4 0 a4.5 4.5 0 1 1 -9 0 a7.5 7.5 0 1 1 15 0',
  drop: 'M12 3 C15 8 18 11 18 15 A6 6 0 1 1 6 15 C6 11 9 8 12 3 Z',
  sun: 'M12 8 A4 4 0 1 0 12 16 A4 4 0 1 0 12 8 M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M5 5 L7 7 M17 17 L19 19 M19 5 L17 7 M7 17 L5 19',
  moon: 'M20 14 A8.5 8.5 0 1 1 10 4 A7 7 0 0 0 20 14 Z',
  star: 'M12 3 L14.5 9.5 L21 10 L16 14 L17.5 21 L12 17 L6.5 21 L8 14 L3 10 L9.5 9.5 Z',
  crown: 'M3 18 L5 8 L10 13 L12 5 L14 13 L19 8 L21 18 Z M4 21 H20',
  heart: 'M12 20 C6 16 3 12.5 3 9 A4.5 4.5 0 0 1 12 6 A4.5 4.5 0 0 1 21 9 C21 12.5 18 16 12 20 Z',
  thorn: 'M12 21 V8 M12 13 L7 9 M12 11 L17 7 M12 8 C12 5 14 3 17 3 C17 6 15 8 12 8 M7 21 H17',
  gear: 'M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9 M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M6 6 L8 8 M16 16 L18 18 M18 6 L16 8 M8 16 L6 18',
  gate: 'M5 21 V8 A7 7 0 0 1 19 8 V21 M9 21 V11 A3 3 0 0 1 15 11 V21 M2 21 H22',
  needle: 'M4 20 C10 14 16 8 20 3 M20 3 L15 4 M20 3 L19 8 M7 15 A2 2 0 1 0 7 19 A2 2 0 1 0 7 15',
  wall: 'M3 6 H21 V18 H3 Z M3 12 H21 M9 6 V12 M15 12 V18 M15 6 V12 M9 12 V18',
  shell: 'M12 21 C6 18 4 13 5 8 C6 4 9 3 12 3 C15 3 18 4 19 8 C20 13 18 18 12 21 Z M12 21 V6 M7 19 C8 13 9 8 10 5 M17 19 C16 13 15 8 14 5',
  target: 'M12 4 A8 8 0 1 0 12 20 A8 8 0 1 0 12 4 M12 8 A4 4 0 1 0 12 16 A4 4 0 1 0 12 8 M12 11.4 A0.6 0.6 0 1 0 12 12.6 A0.6 0.6 0 1 0 12 11.4',
  prism: 'M12 3 L21 19 H3 Z M12 3 L12 19 M12 10 L21 19 M12 10 L3 19',
  skull: 'M7 18 V11 A5.5 5.5 0 1 1 17 11 V18 H14 V15 H10 V18 Z M9.5 11 A1.4 1.4 0 1 0 9.5 13.8 A1.4 1.4 0 1 0 9.5 11 M14.5 11 A1.4 1.4 0 1 0 14.5 13.8 A1.4 1.4 0 1 0 14.5 11',
  camp: 'M12 4 C14 8 17 10 17 14 A5 5 0 1 1 7 14 C7 10 10 8 12 4 Z M4 21 L20 15 M20 21 L4 15',
  coin: 'M12 4 A8 8 0 1 0 12 20 A8 8 0 1 0 12 4 M12 8 V16 M15 9.5 C14 8.5 10 8.5 9.5 10.5 C9 12.5 15 12 15 14 C15 16 10 16 9 14.5',
  chest: 'M4 10 H20 V20 H4 Z M4 10 C4 6 8 4 12 4 C16 4 20 6 20 10 M10 10 H14 V14 H10 Z',
  swords: 'M4 4 L16 16 M20 4 L8 16 M4 4 L7 4 L4 7 M20 4 L17 4 L20 7 M14 18 L17 21 M10 18 L7 21',
  question: 'M9 9 A3.5 3.5 0 1 1 12 12.5 V15 M12 18.4 A0.7 0.7 0 1 0 12 19.8 A0.7 0.7 0 1 0 12 18.4',
};

export function iconSvg(name, size = 24, color = 'currentColor', width = 1.7) {
  const d = ICON_PATHS[name] || ICON_PATHS.star;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

// ---- creatures ----
// Each painter receives (body, accent, glow, gradId) and returns inner SVG
// in a 200×200 box. Silhouettes differ hard: bell, claw, hood, wings, coil…
const eyes = (pts, r, glow) => pts.map(([x, y]) =>
  `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="${glow}" opacity="0.25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${glow}"/>`).join('');
const teeth = (x, y, n, w, h, fill) => Array.from({ length: n }, (_, i) =>
  `<path d="M${x + i * w} ${y} l${w / 2} ${h} l${w / 2} ${-h} Z" fill="${fill}"/>`).join('');

const PAINTERS = {
  jelly: (b, a, g, id) => `
    <path d="M45 95 C40 45 70 22 100 22 C130 22 160 45 155 95 C140 84 128 96 115 86 C104 96 96 96 85 86 C72 96 60 84 45 95 Z" fill="url(#${id})"/>
    <path d="M62 92 C58 120 70 138 60 168 M88 94 C86 124 96 140 88 176 M112 94 C114 124 104 140 112 176 M138 92 C142 120 130 138 140 168" stroke="${a}" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.85"/>
    <ellipse cx="100" cy="58" rx="30" ry="20" fill="${a}" opacity="0.35"/>
    ${eyes([[82, 66], [118, 66]], 4.5, g)}`,
  crab: (b, a, g, id) => `
    <path d="M18 128 L52 108 M182 128 L148 108 M26 152 L56 132 M174 152 L144 132" stroke="${b}" stroke-width="11" stroke-linecap="round"/>
    <circle cx="34" cy="66" r="27" fill="url(#${id})"/><circle cx="166" cy="66" r="27" fill="url(#${id})"/>
    <path d="M34 44 L52 30 L44 58 Z M166 44 L148 30 L156 58 Z" fill="${a}"/>
    <ellipse cx="100" cy="112" rx="58" ry="42" fill="url(#${id})"/>
    <path d="M58 92 C76 78 124 78 142 92 M54 116 C76 104 124 104 146 116" stroke="${a}" stroke-width="5" fill="none" opacity="0.8"/>
    <path d="M86 76 L80 52 M114 76 L120 52" stroke="${b}" stroke-width="7" stroke-linecap="round"/>
    ${eyes([[80, 48], [120, 48]], 5, g)}${teeth(82, 132, 5, 8, 9, '#f4ead2')}`,
  acolyte: (b, a, g, id) => `
    <path d="M100 18 C128 18 140 44 138 72 L152 178 L118 166 L100 180 L82 166 L48 178 L62 72 C60 44 72 18 100 18 Z" fill="url(#${id})"/>
    <ellipse cx="100" cy="62" rx="26" ry="30" fill="#0b1420"/>
    <path d="M62 96 C84 108 116 108 138 96" stroke="${a}" stroke-width="6" fill="none"/>
    <path d="M138 108 L162 128" stroke="${a}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="166" cy="140" r="15" fill="none" stroke="${a}" stroke-width="4"/>
    <circle cx="166" cy="140" r="6" fill="${g}"/><circle cx="166" cy="140" r="13" fill="${g}" opacity="0.25"/>
    ${eyes([[90, 60], [110, 60]], 3.6, g)}`,
  moth: (b, a, g, id) => `
    <path d="M96 84 C60 40 22 34 14 58 C8 82 44 104 92 102 Z" fill="url(#${id})" opacity="0.92"/>
    <path d="M104 84 C140 40 178 34 186 58 C192 82 156 104 108 102 Z" fill="url(#${id})" opacity="0.92"/>
    <path d="M94 108 C64 116 44 140 54 156 C64 170 90 146 96 124 Z M106 108 C136 116 156 140 146 156 C136 170 110 146 104 124 Z" fill="${b}" opacity="0.75"/>
    <circle cx="48" cy="66" r="11" fill="${g}" opacity="0.5"/><circle cx="152" cy="66" r="11" fill="${g}" opacity="0.5"/>
    <ellipse cx="100" cy="112" rx="17" ry="46" fill="${b}"/>
    <path d="M92 70 C80 48 64 40 50 42 M108 70 C120 48 136 40 150 42" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${eyes([[93, 82], [107, 82]], 4, g)}`,
  eel: (b, a, g, id) => `
    <path d="M28 160 C60 118 44 84 84 66 C120 50 138 74 162 44" stroke="url(#${id})" stroke-width="30" fill="none" stroke-linecap="round"/>
    <path d="M28 160 C60 118 44 84 84 66 C120 50 138 74 162 44" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round" opacity="0.55"/>
    <path d="M150 30 L188 52 L158 66 C146 54 144 42 150 30 Z" fill="url(#${id})"/>
    ${teeth(160, 58, 4, 7, 10, '#eafff4')}
    <path d="M70 92 L44 108 L72 116 Z M112 62 L96 36 L124 48 Z" fill="${a}" opacity="0.85"/>
    ${eyes([[162, 44]], 4.5, g)}`,
  wraith: (b, a, g, id) => `
    <path d="M100 14 C134 14 148 48 144 84 L158 182 L128 164 L112 184 L96 162 L78 184 L64 162 L42 182 L56 84 C52 48 66 14 100 14 Z" fill="url(#${id})" opacity="0.96"/>
    <ellipse cx="100" cy="64" rx="30" ry="36" fill="#0a0e1e"/>
    <path d="M58 104 C40 116 30 134 34 150 M142 104 C160 116 170 134 166 150" stroke="${a}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M28 148 l-6 16 M36 152 l0 16 M172 148 l6 16 M164 152 l0 16" stroke="${g}" stroke-width="4" stroke-linecap="round"/>
    ${eyes([[88, 58], [112, 58]], 4.2, g)}
    <ellipse cx="100" cy="84" rx="7" ry="12" fill="${g}" opacity="0.8"/>`,
  golem: (b, a, g, id) => `
    <path d="M52 176 L58 96 L34 70 L52 44 L84 58 L100 30 L118 58 L150 42 L168 72 L144 96 L150 176 Z" fill="url(#${id})"/>
    <path d="M58 96 L20 140 L40 156 L66 122 M144 96 L182 138 L162 156 L136 122" fill="${b}"/>
    <path d="M84 58 L70 30 L92 22 L98 48 M118 58 L132 28 L112 20 L104 46" fill="${a}" opacity="0.9"/>
    <circle cx="76" cy="120" r="10" fill="${a}" opacity="0.65"/><circle cx="128" cy="140" r="13" fill="${a}" opacity="0.5"/>
    <circle cx="100" cy="104" r="15" fill="${g}" opacity="0.3"/><circle cx="100" cy="104" r="7" fill="${g}"/>
    ${eyes([[86, 76], [114, 76]], 4, g)}`,
  choir: (b, a, g, id) => `
    <ellipse cx="100" cy="104" rx="72" ry="62" fill="url(#${id})"/>
    <ellipse cx="100" cy="116" rx="46" ry="34" fill="#160a12"/>
    ${teeth(62, 92, 8, 9.5, 16, '#f7e8ee')}${teeth(66, 146, 7, 9.5, -13, '#e8d2dc')}
    <path d="M40 66 C30 44 44 28 60 34 M160 66 C170 44 156 28 140 34" stroke="${a}" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${eyes([[66, 62], [134, 62], [100, 48]], 4.4, g)}`,
  revenant: (b, a, g, id) => `
    <path d="M100 34 C126 34 138 58 136 86 L148 180 L118 168 L100 182 L82 168 L52 180 L64 86 C62 58 74 34 100 34 Z" fill="url(#${id})"/>
    <path d="M72 40 L78 12 L92 32 L100 8 L108 32 L122 12 L128 40 Z" fill="${g}"/>
    <ellipse cx="100" cy="70" rx="24" ry="28" fill="#0d0a1c"/>
    <path d="M136 100 L168 70" stroke="${a}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="172" cy="64" r="10" fill="${g}"/><circle cx="172" cy="64" r="18" fill="${g}" opacity="0.25"/>
    ${eyes([[91, 68], [109, 68]], 3.8, g)}`,
  serpent: (b, a, g, id) => `
    <path d="M24 168 C70 168 60 120 104 116 C148 112 138 70 104 62" stroke="url(#${id})" stroke-width="34" fill="none" stroke-linecap="round"/>
    <path d="M88 34 L140 22 L168 52 L132 78 L92 70 Z" fill="url(#${id})"/>
    <path d="M132 78 L168 52 L158 86 L120 88 Z" fill="${b}"/>
    ${teeth(128, 74, 5, 8, 13, '#eafffa')}
    <path d="M96 36 L76 12 L104 20 M112 30 L104 4 L128 18" fill="${a}"/>
    <path d="M166 60 L190 54 M166 66 L188 72" stroke="#ff7d9c" stroke-width="4" stroke-linecap="round"/>
    ${eyes([[122, 46]], 5, g)}`,
  hollow: (b, a, g, id) => `
    <path d="M100 20 C128 20 140 46 138 74 L150 180 L116 168 L100 182 L84 168 L50 180 L62 74 C60 46 72 20 100 20 Z" fill="url(#${id})"/>
    <ellipse cx="100" cy="64" rx="25" ry="29" fill="#05060a"/>
    <path d="M62 104 L34 128 M138 104 L166 122" stroke="${b}" stroke-width="10" stroke-linecap="round"/>
    <rect x="156" y="112" width="26" height="36" rx="5" fill="none" stroke="${a}" stroke-width="4"/>
    <circle cx="169" cy="130" r="5" fill="#39415a"/>
    <path d="M78 128 C90 118 110 118 122 128" stroke="${a}" stroke-width="5" fill="none" opacity="0.7"/>
    ${eyes([[90, 62], [110, 62]], 3.4, '#5a6a8a')}`,
  leviathan: (b, a, g, id) => `
    <path d="M14 108 C40 52 110 30 162 62 C186 76 192 96 186 112 C150 96 120 128 84 138 C48 148 20 134 14 108 Z" fill="url(#${id})"/>
    <path d="M30 116 C70 96 140 96 184 112 C160 142 96 156 58 142 C38 134 28 126 30 116 Z" fill="#0a1626"/>
    ${teeth(52, 108, 11, 11, 18, '#eaf3ff')}
    <path d="M70 52 L52 20 L92 36 M118 40 L112 8 L142 30" fill="${a}" opacity="0.9"/>
    <path d="M60 140 L34 172 L78 160 M140 138 L128 174 L164 150" fill="${b}"/>
    ${eyes([[148, 74]], 5.5, g)}`,
  belldiver: (b, a, g, id) => `
    <path d="M64 84 L48 180 L82 180 L94 116 L106 116 L118 180 L152 180 L136 84 Z" fill="url(#${id})"/>
    <circle cx="100" cy="58" r="42" fill="url(#${id})"/>
    <circle cx="100" cy="58" r="27" fill="#101820"/>
    <path d="M73 58 H127 M100 31 V85" stroke="${a}" stroke-width="5"/>
    <path d="M60 100 L24 138 M140 100 L176 130" stroke="${b}" stroke-width="13" stroke-linecap="round"/>
    <path d="M176 130 L186 162 M168 134 L172 164" stroke="${a}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="100" cy="14" r="8" fill="none" stroke="${a}" stroke-width="5"/>
    ${eyes([[90, 56], [110, 56]], 3.6, g)}`,
  mothmother: (b, a, g, id) => `
    <path d="M94 78 C48 22 8 22 6 52 C4 84 48 108 92 100 Z" fill="url(#${id})"/>
    <path d="M106 78 C152 22 192 22 194 52 C196 84 152 108 108 100 Z" fill="url(#${id})"/>
    <path d="M92 112 C56 124 36 152 50 168 C64 182 90 150 96 128 Z M108 112 C144 124 164 152 150 168 C136 182 110 150 104 128 Z" fill="${b}" opacity="0.8"/>
    <circle cx="42" cy="58" r="14" fill="${g}" opacity="0.45"/><circle cx="158" cy="58" r="14" fill="${g}" opacity="0.45"/>
    <circle cx="42" cy="58" r="6" fill="#1c0f26"/><circle cx="158" cy="58" r="6" fill="#1c0f26"/>
    <ellipse cx="100" cy="116" rx="20" ry="52" fill="${b}"/>
    <path d="M90 66 C74 40 54 30 36 34 M110 66 C126 40 146 30 164 34" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${eyes([[92, 82], [108, 82]], 4.4, g)}`,
  warden: (b, a, g, id) => `
    <path d="M58 180 L64 92 L40 60 L74 40 L100 56 L126 40 L160 60 L136 92 L142 180 Z" fill="url(#${id})"/>
    <path d="M74 40 L100 10 L126 40 L112 58 L88 58 Z" fill="${a}"/>
    <ellipse cx="100" cy="80" rx="22" ry="26" fill="#17100a"/>
    <path d="M136 92 L178 52" stroke="${a}" stroke-width="8" stroke-linecap="round"/>
    <path d="M178 52 L196 30 L188 62 Z" fill="${g}"/>
    <path d="M64 92 L28 118 L44 146 L70 120 Z" fill="${b}"/>
    <circle cx="100" cy="128" r="14" fill="${g}" opacity="0.3"/><circle cx="100" cy="128" r="6.5" fill="${g}"/>
    ${eyes([[92, 78], [108, 78]], 3.8, g)}`,
  floodgate: (b, a, g, id) => `
    <path d="M40 186 V70 A60 52 0 0 1 160 70 V186 L132 186 V84 A32 30 0 0 0 68 84 V186 Z" fill="url(#${id})"/>
    <path d="M52 186 V78 M148 186 V78 M40 120 H68 M132 120 H160" stroke="${a}" stroke-width="6"/>
    <circle cx="100" cy="52" r="17" fill="none" stroke="${a}" stroke-width="6"/>
    <path d="M100 35 V69 M83 52 H117" stroke="${a}" stroke-width="5"/>
    <path d="M68 150 C84 138 116 138 132 150 L132 186 L68 186 Z" fill="${a}" opacity="0.45"/>
    ${eyes([[84, 96], [116, 96]], 5, g)}`,
  sunkenchoir: (b, a, g, id) => `
    <path d="M100 8 C140 8 158 46 154 88 L170 186 L134 168 L114 188 L96 164 L76 188 L58 166 L30 186 L46 88 C42 46 60 8 100 8 Z" fill="url(#${id})"/>
    <ellipse cx="100" cy="66" rx="34" ry="40" fill="#0d0618"/>
    <ellipse cx="100" cy="84" rx="13" ry="19" fill="${g}" opacity="0.85"/>
    <path d="M46 104 C24 118 16 140 22 158 M154 104 C176 118 184 140 178 158" stroke="${a}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cx="58" cy="34" r="7" fill="${g}" opacity="0.7"/><circle cx="142" cy="34" r="7" fill="${g}" opacity="0.7"/>
    ${eyes([[86, 54], [114, 54]], 4.6, g)}`,
  crown: (b, a, g, id) => `
    <path d="M100 44 C140 44 158 84 154 124 L168 190 L128 174 L100 190 L72 174 L32 190 L46 124 C42 84 60 44 100 44 Z" fill="url(#${id})"/>
    <path d="M56 64 L66 20 L88 50 L100 12 L112 50 L134 20 L144 64 C118 77 82 77 56 64 Z" fill="#d9a84a" stroke="#8a6414" stroke-width="3"/>
    <circle cx="66" cy="18" r="6" fill="${g}"/><circle cx="100" cy="10" r="7" fill="${g}"/><circle cx="134" cy="18" r="6" fill="${g}"/>
    <circle cx="82" cy="60" r="4.5" fill="#7fe8d4"/><circle cx="100" cy="64" r="5" fill="#ff8aa0"/><circle cx="118" cy="60" r="4.5" fill="#7fe8d4"/>
    <ellipse cx="100" cy="104" rx="32" ry="38" fill="#0a0616"/>
    <path d="M46 128 C22 142 14 164 20 182 M154 128 C178 142 186 164 180 182" stroke="${a}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="152" r="12" fill="${g}" opacity="0.35"/><circle cx="100" cy="152" r="5.5" fill="${g}"/>
    ${eyes([[86, 96], [114, 96]], 5, g)}`,
  keeper: (b, a, g, id) => `
    <path d="M100 26 C124 26 134 50 132 76 L144 182 L114 170 L100 184 L86 170 L56 182 L68 76 C66 50 76 26 100 26 Z" fill="${b}"/>
    <path d="M100 26 C124 26 134 50 132 76 L128 92 C116 78 84 78 72 92 L68 76 C66 50 76 26 100 26 Z" fill="${a}"/>
    <path d="M72 96 C88 108 112 108 128 96 L124 116 C110 124 90 124 76 116 Z" fill="${a}" opacity="0.75"/>
    <path d="M84 128 L100 142 L116 128 L112 168 L100 178 L88 168 Z" fill="#0e2c3e" opacity="0.8"/>
    <ellipse cx="100" cy="62" rx="21" ry="24" fill="#14202e"/>
    <path d="M132 96 L158 116" stroke="${b}" stroke-width="11" stroke-linecap="round"/>
    <path d="M68 96 L48 132" stroke="${b}" stroke-width="11" stroke-linecap="round"/>
    <rect x="146" y="108" width="34" height="46" rx="7" fill="#1a2432" stroke="${a}" stroke-width="4"/>
    <path d="M152 108 C152 96 174 96 174 108" stroke="${a}" stroke-width="4" fill="none"/>
    <circle cx="163" cy="131" r="21" fill="${g}" opacity="0.28"/>
    <path d="M163 118 C168 126 170 130 170 136 A7 7 0 1 1 156 136 C156 130 158 126 163 118 Z" fill="${g}"/>
    ${eyes([[93, 60], [107, 60]], 3, '#ffe9b0')}`,
};

export function creatureSvg(kind, palette, size = 200) {
  const [body, accent, glow] = palette;
  const id = `cg${++uid}`;
  const paint = PAINTERS[kind] || PAINTERS.jelly;
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${accent}"/><stop offset="0.55" stop-color="${body}"/><stop offset="1" stop-color="#0a1220"/>
    </linearGradient></defs>
    <ellipse cx="100" cy="188" rx="58" ry="9" fill="#000" opacity="0.35"/>
    ${paint(body, accent, glow, id)}
  </svg>`;
}

export const KEEPER_PALETTE = ['#274b5e', '#d9a84a', '#ffd98a'];
