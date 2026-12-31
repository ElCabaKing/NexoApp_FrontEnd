import type { Family, FoeKey, RelicKey } from './engine/content';

// Our own drawings, in the flat style of the characters of Nexo Tycoon.
// `var(--f)` is the colour of each foe.

const INK = '#1b1730';
const eyes = (x1: number, x2: number, y: number, color = '#ffdf3d', r = 4) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>`;

/** SVG contents for a 100 by 100 view box. */
export const FAMILY_ART: Record<Family, string> = {
  ORC: `<path d="M12 100q4-28 38-28t38 28z" fill="#4a4458"/><path d="M4 40l24 6v14zM96 40l-24 6v14z" fill="var(--f)"/><circle cx="50" cy="50" r="27" fill="var(--f)"/><path d="M24 44q2-26 26-26t26 26l-14-6-12 6-12-6z" fill="#5d5670"/><path d="M50 18v-9" stroke="#5d5670" stroke-width="5"/>${eyes(40, 60, 50)}<path d="M36 64h28" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="m39 64 3-9 4 9zM54 64l4-9 3 9z" fill="#fff"/>`,
  TROLL: `<path d="M4 100q2-46 46-46t46 46z" fill="var(--f)"/><path d="M28 30q0-20 22-20t22 20v24q0 14-22 14T28 54z" fill="var(--f)"/><path d="M50 10q22 0 22 20v24q0 14-22 14 12-26 0-58z" fill="#0002"/>${eyes(41, 59, 34, '#fff', 3.5)}<path d="M36 26h28" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><ellipse cx="50" cy="44" rx="7" ry="6" fill="#0003"/><path d="M38 56h24" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="m40 56 3-7 3 7zM54 56l3-7 3 7z" fill="#fff"/><path d="M80 96 92 34" stroke="#7a4a24" stroke-width="10" stroke-linecap="round"/>`,
  KRAKEN: `<g fill="none" stroke="var(--f)" stroke-width="9" stroke-linecap="round"><path d="M22 96Q4 70 16 46t2-28"/><path d="M78 96q18-26 6-50t-2-28"/><path d="M36 96Q24 78 30 66M64 96q12-18 6-30"/></g><path d="M24 62q0-36 26-36t26 36q0 24-26 24T24 62z" fill="var(--f)"/><path d="M50 26q26 0 26 36 0 24-26 24 18-30 0-60z" fill="#0002"/>${eyes(41, 59, 54, '#ffdf3d', 6)}${eyes(41, 59, 54, INK, 2.5)}<path d="M42 72q8-6 16 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M0 92q12-8 25 0t25 0 25 0 25 0v8H0z" fill="#2f7fb8"/>`,
  WOLF: `<path d="M18 100q0-34 32-34t32 34z" fill="var(--f)"/><path d="M20 10l22 20H22zM80 10 58 30h20z" fill="var(--f)"/><path d="M20 42q0-20 30-20t30 20L62 74q-12 12-24 0z" fill="var(--f)"/><path d="M50 22q30 0 30 20L62 74q-6 6-12 6z" fill="#0002"/><path d="m30 42 14 6-12 4zM70 42l-14 6 12 4z" fill="#ffdf3d"/><path d="M43 64h14l-7 8z" fill="${INK}"/><path d="m40 74 3 8 4-7zM60 74l-3 8-4-7z" fill="#fff"/>`,
  WRAITH: `<path d="M14 100q-2-88 36-90 38 2 36 90l-12-8-12 8-12-8-12 8-12-8z" fill="var(--f)"/><path d="M50 10q38 2 36 90l-12-8-6 4q8-60-18-86z" fill="#0003"/><path d="M30 48q0-22 20-22t20 22-20 26-20-26z" fill="#0b0914"/>${eyes(42, 58, 48, '#8df2ff')}<path d="M88 100V34" stroke="#c8d3e6" stroke-width="5"/><path d="M80 40h16" stroke="#7a6a3a" stroke-width="5" stroke-linecap="round"/>`,
  BEAST: `<path d="M50 60 4 22l8 46 14-4 6 16zM50 60l46-38-8 46-14-4-6 16z" fill="var(--f)"/><path d="M50 60 96 22l-8 46-14-4-6 16z" fill="#0002"/><path d="M34 100q-6-52 16-52t16 52z" fill="var(--f)"/><path d="M34 34q0-20 16-20t16 20l-8 26q-8 6-16 0z" fill="var(--f)"/>${eyes(43, 57, 34)}<path d="m42 54 3 8 3-7zM58 54l-3 8-3-7z" fill="#fff"/>`,
  ELEPHANT: `<path d="M26 16h48l-6-12H32z" fill="#8f1f4b"/><path d="M22 28Q-4 26 4 58q12 14 26 2zM78 28q26-2 18 30-12 14-26 2z" fill="var(--f)"/><path d="M22 36q0-22 28-22t28 22q0 26-16 30v22q0 10-10 10t-10-8h7V68Q22 66 22 36z" fill="var(--f)"/><path d="M50 14q28 0 28 22 0 26-16 30v22q0 10-10 10 8-40-2-84z" fill="#0002"/><path d="M32 60Q18 84 34 98q-4-18 8-32zM68 60q14 24-2 38 4-18-8-32z" fill="#fff3c9"/>${eyes(38, 62, 42, INK, 4)}<path d="M32 26h36" stroke="#f0c419" stroke-width="5" stroke-linecap="round"/>`,
  MAN: `<path d="M14 100q2-30 36-30t36 30z" fill="#7a1f2b"/><circle cx="50" cy="48" r="25" fill="#a86c42"/><path d="M22 46q0-30 28-30t28 30q-28-12-56 0z" fill="var(--f)"/><path d="M27 54q23 10 46 0v16q-23 16-46 0z" fill="var(--f)"/>${eyes(41, 59, 48, INK, 3.5)}<path d="M50 16V6" stroke="#f0c419" stroke-width="5"/><path d="M90 100V22" stroke="#7a4a24" stroke-width="4"/><path d="m90 8 6 18H84z" fill="#c8d3e6"/>`,
  SPIDER: `<g fill="none" stroke="var(--f)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M36 54 14 34 6 54M34 62 10 56 4 78M36 70 16 74l-4 20"/><path d="m64 54 22-20 8 20M66 62l24-6 6 22M64 70l20 4 4 20"/></g><ellipse cx="50" cy="38" rx="25" ry="26" fill="var(--f)"/><path d="M50 12q25 0 25 26T50 64q16-24 0-52z" fill="#0002"/><circle cx="50" cy="68" r="19" fill="var(--f)"/>${eyes(43, 57, 64, '#ff5d73')}${eyes(37, 63, 58, '#ff5d73', 2.5)}<path d="m44 80 2 12 4-9 4 9 2-12z" fill="#fff"/>`,
  DRAGON: `<path d="M10 100q0-44 40-44t40 44z" fill="var(--f)"/><path d="M26 100q2-28 24-28t24 28z" fill="#f0c419"/><path d="m24 6 14 24-16 2zM76 6 62 30l16 2z" fill="#fff3c9"/><path d="M22 40q0-20 28-20t28 20L64 66q-14 10-28 0z" fill="var(--f)"/><path d="M50 20q28 0 28 20L64 66q-7 5-14 5z" fill="#0002"/><path d="m32 38 14 6-12 5zM68 38l-14 6 12 5z" fill="#ffdf3d"/><circle cx="45" cy="58" r="2.5"/><circle cx="55" cy="58" r="2.5"/><path d="M38 66q12 8 24 0" stroke="${INK}" stroke-width="3" fill="none"/>`,
  BALROG: `<path d="M50 66 2 14l6 60 16-6 8 22zM50 66l48-52-6 60-16-6-8 22z" fill="#2a1020"/><path d="M18 100q0-40 32-40t32 40z" fill="#3a1420"/><path d="m44 100 6-28 6 28zM30 100l4-18 5 18zM61 100l5-18 4 18z" fill="#ff7a1f"/><path d="M30 34Q8 30 14 6q8 16 24 14zM70 34Q92 30 86 6q-8 16-24 14z" fill="#d9c7a3"/><path d="M27 42q0-24 23-24t23 24-23 28-23-28z" fill="var(--f)"/><path d="m33 40 13 6-11 5zM67 40l-13 6 11 5z" fill="#ffdf3d"/><path d="M38 58h24l-5 9-4-5-3 6-3-6-4 5z" fill="#ffb13d"/><path d="M36 18q4-14 14-16 10 2 14 16-8-6-14-6t-14 6z" fill="#ff7a1f"/>`,
  WITCH_KING: `<path d="M8 100Q8 30 50 30t42 70z" fill="var(--f)"/><path d="M50 30q42 0 42 70H66q8-44-16-70z" fill="#0003"/><path d="M28 34 20 4l12 14L38 0l6 16L50-2l6 18L62 0l6 18L80 4l-8 30z" fill="#aab4c8"/><path d="M28 34h44v14q-4 26-22 28-18-2-22-28z" fill="#8c97ad"/><path d="M50 34h22v14q-4 26-22 28z" fill="#0002"/><path d="m33 46 13 4-10 6zM67 46l-13 4 10 6z" fill="#ff3d4f"/><path d="M46 62h8l-4 9z" fill="${INK}"/><path d="M86 100V56" stroke="#7a4a24" stroke-width="5"/><circle cx="86" cy="50" r="11" fill="#5d5670"/><path d="m86 34 3 8h-6zM86 66l3-8h-6zM70 50l8-3v6zM102 50l-8-3v6z" fill="#5d5670"/>`,
  SAURON: `<path d="M6 100q2-42 44-42t44 42z" fill="var(--f)"/><path d="M50 58q42 0 44 42H62z" fill="#0003"/><path d="M26 44 14 10l14 12 4-20 9 17 9-21 9 21 9-17 4 20 14-12-12 34z" fill="#6b6280"/><path d="M26 40h48v14L60 78H40L26 54z" fill="#7d7492"/><path d="M50 40h24v14L60 78H50z" fill="#0002"/><path d="M30 50q20-14 40 0-20 14-40 0z" fill="#ff7a1f"/><path d="M50 43q5 7 0 14-5-7 0-14z" fill="${INK}"/><path d="M42 78v-9m8 9V67m8 11v-9" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="90" r="6" fill="none" stroke="#f0c419" stroke-width="4"/>`,
  MORGOTH: `<path d="M2 100q0-48 48-48t48 48z" fill="var(--f)"/><path d="M50 52q48 0 48 48H62q8-28-12-48z" fill="#0004"/><path d="M24 38 18 8l12 12L40 4l10 14L60 4l10 16L82 8l-6 30z" fill="#6b6478"/><circle cx="35" cy="26" r="5" fill="#e4fdff"/><circle cx="50" cy="24" r="6" fill="#fff"/><circle cx="65" cy="26" r="5" fill="#e4fdff"/><path d="M26 36h48q2 36-24 44Q24 72 26 36z" fill="#cbb7b0"/><path d="M50 36h24q2 36-24 44z" fill="#0002"/><path d="m32 46 14 5-11 4zM68 46l-14 5 11 4z" fill="#ff3d4f"/><path d="M30 34q20 12 40 0" stroke="${INK}" stroke-width="4" fill="none"/><path d="M41 65q9-6 18 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="m62 54 6 14" stroke="#8f1f4b" stroke-width="3"/>`,
};

export const FOE_COLORS: Record<FoeKey, string> = {
  GOBLIN: '#a3c457',
  MORIA_ORC: '#7f9a5a',
  WARG: '#8a6f5c',
  CAVE_TROLL: '#93a0a8',
  WATCHER: '#5aa08a',
  WIGHT: '#7f8fb8',
  MORGUL_ORC: '#76a88c',
  WHITE_WOLF: '#dfe7f2',
  NAZGUL: '#544b74',
  FELL_BEAST: '#6f6a86',
  URUK_HAI: '#9a5f45',
  HARADRIM: '#d14a3d',
  SPIDERLING: '#9a7ab0',
  SHELOB: '#5c4468',
  MUMAK: '#a39a92',
  ANGBAND_ORC: '#b0564c',
  WEREWOLF: '#5f5a72',
  DARK_SPIDER: '#4a5a78',
  CARCHAROTH: '#8f2f38',
  GLAURUNG: '#c98a1c',
  BALROG: '#a3261d',
  WITCH_KING: '#2f3a5c',
  SAURON: '#57496e',
  MORGOTH: '#54426e',
  UNGOLIANT: '#6a4f8c',
};

const sword = (blade: string, hilt: string) =>
  `<path d="M19 3l2 2L10 17l-3-3z" fill="${blade}"/><path d="m5 12 7 7M8 16l-4 4" stroke="${hilt}" stroke-width="2.6" stroke-linecap="round"/>`;
const ring = (band: string, gem: string) =>
  `<circle cx="12" cy="14" r="7" fill="none" stroke="${band}" stroke-width="3"/><path d="m12 2 4 4-4 4-4-4z" fill="${gem}"/>`;
const leaf = (color: string) =>
  `<path d="M4 20Q2 6 20 4q0 16-16 16z" fill="${color}"/><path d="M4 20 15 9" stroke="${INK}" stroke-width="1.6"/>`;

/** SVG contents for a 24 by 24 view box. */
export const RELIC_ART: Record<RelicKey, string> = {
  STING: sword('#8be6f7', '#7a4a24'),
  GLAMDRING: sword('#dfe7f2', '#2340d9'),
  ANDURIL: sword('#ffdf3d', '#8f1f4b'),
  LEMBAS: leaf('#8fcf6a'),
  ATHELAS: leaf('#3fa36a'),
  GALADRIEL_PHIAL:
    '<path d="M9 2h6v5l4 9q0 6-7 6t-7-6l4-9z" fill="#c9f4ff"/><path d="m12 10 1.5 3.500L17 15l-3.5 1.500L12 20l-1.5-3.500L7 15l3.5-1.500z" fill="#fff"/><path d="M9 2h6v3H9z" fill="#7a4a24"/>',
  HORN_OF_GONDOR:
    '<path d="M3 6q1 14 17 14l1-6q-9 0-12-10z" fill="#f3ead2"/><path d="m3 6 6-2 1 3-6 3z" fill="#f0c419"/>',
  LORIEN_CLOAK:
    '<path d="M12 2q5 0 5 6l4 14H3L7 8q0-6 5-6z" fill="#6f9a78"/><path d="M12 9v13" stroke="#1b1730" stroke-width="1.5"/><circle cx="12" cy="9" r="2" fill="#dfe7f2"/>',
  GALADHRIM_BOW:
    '<path d="M6 2q14 10 0 20" fill="none" stroke="#b97a50" stroke-width="2.6"/><path d="M6 2v20" stroke="#c8d3e6"/><path d="M3 12h17m-4-3 4 3-4 3" stroke="#f0c419" stroke-width="2" fill="none"/>',
  GIMLI_AXE:
    '<path d="M12 3v19" stroke="#7a4a24" stroke-width="2.6"/><path d="M12 4Q3 2 3 12q5-3 9-1zM12 4q9-2 9 8-5-3-9-1z" fill="#aab4c8"/>',
  BOROMIR_SHIELD:
    '<circle cx="12" cy="12" r="10" fill="#8f1f4b"/><circle cx="12" cy="12" r="10" fill="none" stroke="#f0c419" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="#f0c419"/>',
  SHIRE_PIPE:
    '<path d="M3 12h7v5q0 4-3.5 4T3 17z" fill="#7a4a24"/><path d="M9 18Q19 18 21 7" fill="none" stroke="#7a4a24" stroke-width="2.2"/><path d="M6 9q-2-3 0-6" fill="none" stroke="#aab4c8" stroke-width="1.8"/>',
  NARYA: ring('#f0c419', '#ff3d4f'),
  NENYA: ring('#dfe7f2', '#ffffff'),
  VILYA: ring('#f0c419', '#4a9dff'),
  ONE_RING:
    '<circle cx="12" cy="12" r="8" fill="none" stroke="#f0c419" stroke-width="4"/><circle cx="12" cy="12" r="8" fill="none" stroke="#ff5d1f" stroke-width="1.2" stroke-dasharray="2 1.5"/>',
  MITHRIL:
    '<path d="m7 3 5 3 5-3 5 5-4 3v11H6V11L2 8z" fill="#dfe7f2"/><path d="M6 14h12M6 18h12M10 7v15M14 7v15" stroke="#8c97ad"/>',
  PALANTIR:
    '<circle cx="12" cy="12" r="10" fill="#2b1464"/><path d="M5 12q7-6 14 0-7 6-14 0z" fill="#ff7a1f"/><circle cx="12" cy="12" r="1.8"/>',
  SHADOWFAX:
    '<path d="M5 21Q1 3 12 3t7 18h-4q3-13-3-13T9 21z" fill="#dfe7f2"/><g fill="#1b1730"><circle cx="5.5" cy="13" r="1"/><circle cx="18.5" cy="13" r="1"/><circle cx="12" cy="5.5" r="1"/></g>',
  KINGS_BANNER:
    '<path d="M4 2v20" stroke="#7a4a24" stroke-width="2.4"/><path d="M5 3h16l-4 6 4 6H5z" fill="#3049d6"/><path d="M11 13V8m-3-1 3 2 3-2" stroke="#fff" stroke-width="1.6" fill="none"/>',
};

/** Rooms of the tower; 24 by 24. */
export const ROOM_ART = {
  FIGHT: `${sword('#dfe7f2', '#7a4a24')}<path d="M5 3 3 5l11 12 3-3z" fill="#aab4c8"/><path d="m19 12-7 7m4-3 4 4" stroke="#7a4a24" stroke-width="2.6" stroke-linecap="round"/>`,
  ELITE:
    '<path d="M3 11q0-9 9-9t9 9q0 5-4 6v4H7v-4q-4-1-4-6z" fill="#ff9db3"/><circle cx="8.5" cy="11" r="2.2"/><circle cx="15.5" cy="11" r="2.2"/><path d="M10 21v-3m4 3v-3" stroke="#1b1730" stroke-width="1.5"/>',
  BOSS: '<path d="m2 6 5 5 5-8 5 8 5-5-2 14H4z" fill="#f0c419"/><circle cx="12" cy="15" r="2" fill="#ff3d4f"/>',
  SHOP: '<path d="M8 7 6 3h12l-2 4q6 4 6 9 0 6-10 6T2 16q0-5 6-9z" fill="#b97a50"/><circle cx="12" cy="15" r="4" fill="#f0c419"/>',
  REST: '<path d="M12 2q8 8 5 14-1 4-5 4t-5-4Q5 9 12 2z" fill="#ff7a1f"/><path d="M12 10q4 4 2 8h-4q-2-4 2-8z" fill="#ffdf3d"/><path d="m4 22 16-3M4 19l16 3" stroke="#7a4a24" stroke-width="2.4"/>',
  EVENT:
    '<path d="M4 3h14q3 0 3 3h-3v15H7q-3 0-3-3z" fill="#f3ead2"/><path d="M8 8h6m-6 4h6m-6 4h4" stroke="#7a4a24" stroke-width="1.8"/>',
} as const;
