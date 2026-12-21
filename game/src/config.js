// The Clockmaker's Observatory — shared constants.
// One room, three locks, every clue in plain sight:
//   1. Keypad: the grandfather clock stopped at 11:47, and its brass
//      plaque repeats those digits. Code = 1147.
//   2. Constellation dial: the star chart on the wall lists the order
//      Lyra, Cygnus, Orion.
//   3. Brass key: hidden in the desk drawer, which only opens once
//      the desk lamp is lit.

export const W = 1280;
export const H = 720;

export const KEYPAD_CODE = '1147';
export const DIAL_SYMBOLS = ['Lyra', 'Cygnus', 'Orion', 'Ursa', 'Aquila', 'Perseus'];
export const DIAL_SOLUTION = [0, 1, 2]; // indices into DIAL_SYMBOLS

export const COLORS = {
  ink: '#0d1026',
  wall: '#232a4a',
  wallDark: '#171d38',
  wood: '#5a3d26',
  woodDark: '#3d2817',
  woodLight: '#7a5636',
  brass: '#d9a84e',
  brassDark: '#9a7228',
  cream: '#f3e9d2',
  paper: '#e8dcbc',
  teal: '#3fa7a0',
  red: '#c4554d',
  green: '#6fbf73',
};

// Clickable regions in stage coordinates. Order matters: later entries
// win when regions overlap (door locks sit on top of the door).
export const HOTSPOTS = [
  { id: 'window', label: 'Arched window', x: 64, y: 78, w: 330, h: 372 },
  { id: 'telescope', label: 'Telescope', x: 120, y: 420, w: 250, h: 190 },
  { id: 'clock', label: 'Grandfather clock — stopped', x: 428, y: 84, w: 142, h: 520 },
  { id: 'chart', label: 'Star chart', x: 606, y: 92, w: 252, h: 208 },
  { id: 'shelf', label: 'Bookshelf', x: 884, y: 96, w: 150, h: 330 },
  { id: 'lamp', label: 'Desk lamp', x: 596, y: 386, w: 92, h: 120 },
  { id: 'desk', label: 'Desk', x: 590, y: 486, w: 330, h: 130 },
  { id: 'drawer', label: 'Desk drawer', x: 742, y: 500, w: 160, h: 62 },
  { id: 'rug', label: 'Worn rug', x: 330, y: 574, w: 420, h: 42 },
  { id: 'door', label: 'Observatory door', x: 1062, y: 84, w: 186, h: 532 },
  { id: 'keypad', label: 'Keypad lock', x: 1092, y: 150, w: 126, h: 92 },
  { id: 'dial', label: 'Constellation dial', x: 1104, y: 282, w: 102, h: 102 },
  { id: 'keyhole', label: 'Brass keyhole', x: 1122, y: 438, w: 66, h: 92 },
];

export const HINTS = [
  'Three locks guard the door: a keypad, a constellation dial, and a brass keyhole. Every clue is already in this room.',
  'The grandfather clock stopped at a particular time, and the plaque beneath its face repeats it. Four digits, no colon.',
  'Read the star chart on the wall: it names three constellations in order. Set the three dial rings to match, then confirm.',
  'It is too dark inside the desk drawer to search. Light the desk lamp first, then open the drawer.',
  'Select the brass key in your inventory, then click the brass keyhole on the door.',
];

export const INTRO =
  'The observatory door clicked shut behind you. Three locks. One quiet room full of stars, brass and stopped time. Find your way out.';
