import type { Character, Item } from './types';

// Exactly the drawings of the approved prototype. Variants never change them:
// they only add a tint and a background (see tycoon.css).

/** SVG contents for a 100 by 100 view box. */
export const FACES: Record<Character, string> = {
  ECL: '<circle cx="50" cy="46" r="38" fill="#ffdf3d"/><circle cx="53" cy="44" r="33" fill="#1b1730"/><path d="M16 100q2-26 34-26t34 26z" fill="#1b1730"/><path d="M50 74q30 0 34 26H60z" fill="#0002"/><circle cx="50" cy="50" r="25" fill="#d99a6c"/><path d="M58 26a25 25 0 0 1-6 49q18-20 6-49z" fill="#0001"/><path d="M26 44q2-22 26-21 22 2 22 21-20-9-48 0z" fill="#33264d"/><circle cx="41" cy="50" r="4"/><circle cx="59" cy="50" r="4"/><path d="M41 62q9 9 18 0" fill="none" stroke="#1b1730" stroke-width="3.5" stroke-linecap="round"/>',
  XX: '<path d="M16 100q2-26 34-26t34 26z" fill="#c4326a"/><path d="M50 74q30 0 34 26H60z" fill="#0002"/><circle cx="50" cy="50" r="25" fill="#f0c09a"/><path d="M58 26a25 25 0 0 1-6 49q18-20 6-49z" fill="#0001"/><path d="M24 42q0-24 26-24t26 24z" fill="#c4326a"/><rect x="22" y="37" width="56" height="9" rx="4" fill="#8f1f4b"/><path d="m36 50 9 9m0-9-9 9m19-9 9 9m0-9-9 9" stroke="#1b1730" stroke-width="4" stroke-linecap="round"/><path d="M43 67h14" stroke="#1b1730" stroke-width="3.5" stroke-linecap="round"/>',
  BRYESTER:
    '<path d="M16 100q2-26 34-26t34 26z" fill="#ff7a3d"/><path d="M50 74q30 0 34 26H60z" fill="#0002"/><circle cx="50" cy="50" r="25" fill="#b97a50"/><path d="M58 26a25 25 0 0 1-6 49q18-20 6-49z" fill="#0001"/><path d="M25 44q0-24 25-24t25 24z" fill="#13808f"/><path d="M73 36h17q4 8-5 8H70z" fill="#0d606c"/><circle cx="41" cy="50" r="4"/><circle cx="59" cy="50" r="4"/><path d="M39 59h22q-2 12-11 12t-11-12z" fill="#fff" stroke="#1b1730" stroke-width="3"/>',
  GHOST:
    '<path d="M20 96V48a30 32 0 0 1 60 0v48l-10-9-10 9-10-9-10 9-10-9z" fill="#fff"/><path d="M62 19q18 9 18 30v47l-10-9-4 4q6-40-4-72z" fill="#d6cdf0"/><ellipse cx="40" cy="47" rx="5" ry="7"/><ellipse cx="59" cy="47" rx="5" ry="7"/><ellipse cx="50" cy="63" rx="6" ry="5"/>',
  EMAFAKE:
    '<path d="M16 100q2-26 34-26t34 26z" fill="#6b3fa0"/><path d="M50 74q30 0 34 26H60z" fill="#0002"/><circle cx="50" cy="50" r="25" fill="#f0c09a"/><path d="M58 26a25 25 0 0 1-6 49q18-20 6-49z" fill="#0001"/><path d="M24 50q-2-30 26-30t26 30q-6-16-26-16T24 50z" fill="#8b3a1e"/><circle cx="41" cy="50" r="4"/><circle cx="59" cy="50" r="4"/><g fill="none" stroke="#1b1730" stroke-width="4"><circle cx="40" cy="50" r="10"/><circle cx="60" cy="50" r="10"/></g><ellipse cx="50" cy="58" rx="6" ry="8" fill="#ff8a8a"/><path d="M50 65q-14-3-19 6 11 4 19-2 8 6 19 2-5-9-19-6z" fill="#1b1730"/>',
  LEINIUS:
    '<g fill="#d9701e"><circle cx="50" cy="48" r="35"/><circle cx="22" cy="36" r="12"/><circle cx="78" cy="36" r="12"/><circle cx="18" cy="58" r="12"/><circle cx="82" cy="58" r="12"/><circle cx="36" cy="17" r="12"/><circle cx="64" cy="17" r="12"/></g><path d="M16 100q2-26 34-26t34 26z" fill="#13808f"/><path d="M50 74q30 0 34 26H60z" fill="#0002"/><circle cx="50" cy="50" r="25" fill="#f2c48d"/><path d="M58 26a25 25 0 0 1-6 49q18-20 6-49z" fill="#0001"/><circle cx="41" cy="50" r="4"/><circle cx="59" cy="50" r="4"/><path d="M45 57h10l-5 5z" fill="#1b1730"/><path d="M41 62q9 9 18 0" fill="none" stroke="#1b1730" stroke-width="3.5" stroke-linecap="round"/>',
  PACMIN:
    '<path d="M74 34A33 33 0 1 0 74 72L48 53z" fill="#ff6b5e"/><path d="M74 72A33 33 0 0 1 24 72q26 8 40-7z" fill="#d6463f"/><circle cx="50" cy="36" r="5"/><circle cx="80" cy="53" r="6" fill="#ffdf3d"/><path d="M27 88h16v8H25zM52 88h16l2 8H52z" fill="#1b1730"/>',
  GOYO: '<path d="M20 48 18 12l24 14h16l24-14-2 36z" fill="#f28a2e"/><path d="m24 34-1-13 12 8zm52 0 1-13-12 8z" fill="#ffb8d4"/><ellipse cx="50" cy="57" rx="36" ry="32" fill="#f28a2e"/><path d="M50 26v13M39 27l3 11M61 27l-3 11" stroke="#b9551a" stroke-width="5" stroke-linecap="round"/><ellipse cx="50" cy="70" rx="17" ry="13" fill="#fff0dc"/><ellipse cx="35" cy="54" rx="7" ry="8" fill="#d8f060"/><ellipse cx="65" cy="54" rx="7" ry="8" fill="#d8f060"/><ellipse cx="35" cy="54" rx="2.6" ry="7"/><ellipse cx="65" cy="54" rx="2.6" ry="7"/><path d="M45 63h10l-5 6z" fill="#c4326a"/><path d="M42 72q4 4 8-1 4 5 8 1" fill="none" stroke="#1b1730" stroke-width="2.5"/>',
};

/** SVG contents for a 100 by 100 view box. */
export const ITEM_ART: Record<Item, string> = {
  DOUBLE:
    '<circle cx="50" cy="50" r="40" fill="#2340d9"/><path d="M50 10a40 40 0 0 1 0 80z" fill="#1a2fa8"/><text x="50" y="65" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="42" fill="#fff">x2</text>',
  HOURS:
    '<circle cx="50" cy="52" r="38" fill="#ffdf3d"/><path d="M50 14a38 38 0 0 1 0 76z" fill="#e3b400"/><circle cx="50" cy="52" r="28" fill="#fff"/><path d="M50 34v18l13 8" fill="none" stroke="#1b1730" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  LUCKY_BOX:
    '<path d="M50 6 62 37l33 2-26 21 9 33-28-19-28 19 9-33L5 39l33-2z" fill="#c4326a"/><path d="M50 6 62 37l33 2-26 21 9 33-28-19z" fill="#a02354"/>',
};

/** SVG contents for a 120 by 110 view box. */
export const CRATE =
  '<path d="M12 46h96v58H12z" fill="#c4326a"/><path d="M76 46h32v58H76z" fill="#a02354"/><path d="M6 26h108v24H6z" fill="#e04a83"/><path d="M76 26h38v24H76z" fill="#c4326a"/><path d="M50 26h20v78H50z" fill="#ffdf3d"/><path d="M60 26Q28 22 34 9q10-10 26 17 16-27 26-17 6 13-26 17z" fill="#ffdf3d"/><path d="M60 26q16-27 26-17 6 13-26 17z" fill="#e3b400"/><path d="m46 66 3-9 6 5h10l6-5 3 9q0 14-14 14T46 66z" fill="#1b1730"/>';
