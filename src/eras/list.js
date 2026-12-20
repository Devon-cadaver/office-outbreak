// The eras: one line each. No 3D code in here, so the main menu (through progress.js) can use it too.
// id: never changes once shipped (it is in the save keys). name: shown to the player. icon, colour: the menu and the
// PLAYER card. saveTag: added to the save keys ('' keeps the Present's original keys, so old saves carry over; a new
// era uses its own id). base: the era whose kit fills any slot this one leaves out (eras/kits.js). town: the look family
// the town builder and every era check use until the era has its own art ('past' | 'now' | 'future'). hidden: kept out
// of the menu dial while it is being built; in dev it can still be played with ?era=<id>.
// A new era: add a line here (hidden: true while it is built), then give it its art. See eras/kits.js.
export const ERA_LIST = [
  { id: 'stone', name: 'Stone Age', icon: '🦴', colour: '#c89a5a', saveTag: 'stone', year: '10,000 BC', base: 'past', town: 'past', hidden: false },
  { id: 'past', name: 'Wild West', icon: '🤠', colour: '#d8a04a', saveTag: 'past', year: '1880', base: 'present', town: 'past', hidden: false },
  { id: 'present', name: 'Present', icon: '🏙️', colour: '#7ad0ff', saveTag: '', year: null, base: null, town: 'now', hidden: false },
  { id: 'future', name: 'Future', icon: '🚀', colour: '#3af0ff', saveTag: 'future', year: '2150', base: 'present', town: 'future', hidden: false },
  { id: 'mars', name: 'Mars Colony', icon: '🪐', colour: '#e0603a', saveTag: 'mars', year: '2300', base: 'future', town: 'future', hidden: false },
];
const BY_ID = new Map(ERA_LIST.map((m) => [m.id, m]));
export const isEraId = (id) => BY_ID.has(id);
export const eraMeta = (id) => BY_ID.get(id) || BY_ID.get('present'); /* (an unknown or removed era is the Present) */
export const visibleEras = () => ERA_LIST.filter((m) => !m.hidden);
export const eraYear = (id) => eraMeta(id).year || String(new Date().getFullYear()); /* (the Present is always this year) */
export const eraNum = (id) => visibleEras().findIndex((m) => m.id === id) + 1; /* ERA 1 is the Stone Age, the last is Mars; 0: hidden or unknown */
export const eraTagOf = (id) => eraMeta(id).saveTag; /* '' for the Present, so its keys stay ta_level, ta_best_3, ta_last */
// the three eras the game shipped with: the Legend badges count these only, so a new era never re-locks one already earned
export const CLASSIC_ERAS = ['past', 'present', 'future'];
