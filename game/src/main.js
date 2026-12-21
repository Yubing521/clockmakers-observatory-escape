// The Clockmaker's Observatory — game state, input and the main loop.
// A single-frame escape room: explore the observatory study, open the
// keypad, the constellation dial and the brass keyhole, then leave.

import { W, H, HOTSPOTS, HINTS, INTRO } from './config.js';
import {
  freshState, allLocksOpen, locksOpen,
  keypadPress, keypadBackspace, keypadSubmit,
  dialRotate, dialCheck, dialNames,
  toggleLamp, openDrawer, useKeyOnKeyhole, formatTime,
} from './puzzles.js';
import { draw, hudButtons, inventorySlots, keypadButtons, dialButtons, playAgainButton } from './art.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

let s = freshState();
s.message = INTRO;
let hover = null;
let panelShell = null; // geometry returned by the last panel draw (close button)

function say(msg) { s.message = msg; }
function move() { s.moves += 1; }

function reset() {
  s = freshState();
  s.message = INTRO;
  hover = null;
}

function afterUnlock(which) {
  const n = locksOpen(s);
  if (allLocksOpen(s)) {
    say(`${which} That was the last lock — all three are open. Click the door and step into the dawn.`);
  } else {
    say(`${which} One lock down — ${3 - n} to go.`);
  }
}

// ---------------------------------------------------------------- actions
function pressKeypadButton(id) {
  if (s.keypadOpen) { say('The keypad light is green. This lock is already open.'); return; }
  if (id === 'C') { s.keypadEntry = ''; sfx.click(); return; }
  if (id === '⌫') { keypadBackspace(s); sfx.click(); return; }
  if (id === 'enter') { submitKeypad(); return; }
  move();
  const result = keypadPress(s, id);
  if (result !== 'ignored') sfx.key();
  if (result === 'full') submitKeypad();
}

function submitKeypad() {
  if (s.keypadEntry.length < 4) {
    say('The keypad wants four digits before it will judge you.');
    sfx.wrong();
    return;
  }
  if (keypadSubmit(s)) {
    sfx.unlock();
    s.panel = null;
    afterUnlock('Click — the keypad flashes green. Eleven forty-seven, the hour she left.');
  } else {
    sfx.wrong();
    s.shake = performance.now() + 420;
    say('A dull buzz. Wrong code. The room is keeping the right time somewhere…');
  }
}

function pressDialButton(b) {
  if (s.dialOpen) { say('The rings settle with a soft chime. This lock is already open.'); return; }
  if (b.id === 'confirm') {
    move();
    if (dialCheck(s)) {
      sfx.unlock();
      s.panel = null;
      afterUnlock('Lyra, Cygnus, Orion — the rings align and the dial lock springs open.');
    } else {
      sfx.wrong();
      s.shake = performance.now() + 420;
      say(`The rings read ${dialNames(s).join(', ')}. Nothing happens. The chart knows the true order.`);
    }
    return;
  }
  move();
  s.dialSelected = b.ring;
  dialRotate(s, b.ring, b.id.startsWith('prev') ? -1 : 1);
  sfx.dialTick();
  say(`Ring ${b.ring + 1} now shows ${dialNames(s)[b.ring]}. The chart order is Lyra, Cygnus, Orion — if you trust the wall.`);
}

function useHint() {
  const idx = Math.min(s.hintsUsed, HINTS.length - 1);
  s.hintsUsed += 1;
  say(`Hint: ${HINTS[idx]}`);
  sfx.click();
}

function clickHotspot(id) {
  move();
  switch (id) {
    case 'window':
      sfx.click();
      say('A crescent moon, a sea of stars, and hills far below. Beautiful — and far too high to climb out.');
      break;
    case 'telescope':
      sfx.click();
      say('The telescope is aimed at Orion, the hunter. Someone was watching the winter sky very carefully.');
      break;
    case 'clock':
      sfx.click();
      s.panel = 'clock';
      say('The grandfather clock is stopped, its pendulum still. The brass plaque reads 11 · 47.');
      break;
    case 'chart':
      sfx.click();
      s.panel = 'chart';
      say(s.selected === 'lens'
        ? 'Through the brass lens the chart is crisp: 1 Lyra, 2 Cygnus, 3 Orion.'
        : 'The star chart names three constellations in order: Lyra, Cygnus, Orion.');
      break;
    case 'shelf':
      if (!s.inventory.includes('lens')) {
        s.inventory.push('lens');
        sfx.pickup();
        say('Between astronomy atlases you find a brass lens. Taken — it may make small writing easier to read.');
      } else {
        sfx.click();
        say('Star atlases, clockwork manuals, and one very smug book about comets. Nothing else hides here.');
      }
      break;
    case 'lamp': {
      const on = toggleLamp(s);
      sfx.lamp();
      say(on
        ? 'The desk lamp blooms warm and green-gold. Now the desk drawer is worth searching.'
        : 'You switch the lamp off. The room returns to moonlight and guesswork.');
      break;
    }
    case 'desk':
      sfx.click();
      say(s.lampOn
        ? 'Lamplight pools over star charts and a half-finished letter. The drawer on the right catches your eye.'
        : 'A broad desk in the gloom. Papers, an inkwell… and a drawer you cannot search in the dark.');
      break;
    case 'drawer': {
      const result = openDrawer(s);
      if (result === 'dark') {
        sfx.wrong();
        say('The drawer slides open into darkness — you cannot see a thing inside. Some light would help. The lamp, perhaps.');
      } else if (result === 'opened') {
        sfx.drawer();
        setTimeout(() => sfx.pickup(), 180);
        say('In the lamplight: a small brass key and a folded note. Both taken. The note looks worth reading.');
      } else {
        sfx.click();
        say('The drawer is empty now, except for the smell of cedar and old paper.');
      }
      break;
    }
    case 'rug':
      sfx.click();
      say('A round rug stitched with twelve brass stars. Underneath: floorboards, dust, and no trapdoor. Checked twice.');
      break;
    case 'keypad':
      sfx.click();
      if (s.keypadOpen) say('The keypad glows green. One lock down, remembered fondly.');
      else { s.panel = 'keypad'; say('A brass keypad. Four digits. The room remembers the time — look for where it stopped.'); }
      break;
    case 'dial':
      sfx.click();
      if (s.dialOpen) say('The constellation rings rest in their true order: Lyra, Cygnus, Orion.');
      else { s.panel = 'dial'; say('Three rotating rings of constellations. The star chart on the wall knows the order.'); }
      break;
    case 'keyhole': {
      const result = useKeyOnKeyhole(s);
      if (result === 'opened') {
        sfx.unlock();
        s.selected = null;
        afterUnlock('The brass key turns with a deep, satisfying clunk.');
      } else if (result === 'already') {
        sfx.click();
        say('The keyhole is open; the key turned long ago in game time.');
      } else if (result === 'not-selected') {
        sfx.click();
        say('A brass keyhole. You are carrying a brass key — select it in your inventory, then click here.');
      } else {
        sfx.click();
        say('A heavy brass keyhole, and no key in your pocket. Small brass things sleep where lamplight falls…');
      }
      break;
    }
    case 'door':
      if (allLocksOpen(s)) {
        s.escaped = true;
        s.elapsed = (performance.now() - s.startedAt) / 1000;
        sfx.door();
        setTimeout(() => sfx.win(), 350);
        say(`Dawn air, cold and sweet. You escaped in ${formatTime(s.elapsed)} with ${s.moves} moves.`);
      } else {
        sfx.wrong();
        s.shake = performance.now() + 300;
        const n = locksOpen(s);
        say(n === 0
          ? 'Locked three times over: keypad, constellation dial, brass keyhole. The room holds every answer.'
          : `Still locked — ${3 - n} of the three locks ${3 - n === 1 ? 'holds' : 'hold'} fast.`);
      }
      break;
    default:
      break;
  }
}

// ---------------------------------------------------------------- input
function toStage(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function hotspotAt(p) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) {
    if (inside(p, HOTSPOTS[i])) return HOTSPOTS[i];
  }
  return null;
}

canvas.addEventListener('pointermove', (ev) => {
  hover = s.panel || s.escaped ? null : hotspotAt(toStage(ev));
  canvas.style.cursor = hover || s.panel || s.escaped ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (ev) => {
  const p = toStage(ev);

  if (s.escaped) {
    if (inside(p, playAgainButton())) { sfx.click(); reset(); }
    return;
  }

  if (s.panel) {
    if (panelShell && inside(p, panelShell.close)) { s.panel = null; sfx.click(); return; }
    if (s.panel === 'keypad') {
      const b = keypadButtons().find((btn) => inside(p, btn));
      if (b) pressKeypadButton(b.id);
      return;
    }
    if (s.panel === 'dial') {
      const b = dialButtons().find((btn) => inside(p, btn));
      if (b) pressDialButton(b);
      return;
    }
    return; // note / chart / clock panels close via ✕ or Esc
  }

  const hud = hudButtons().find((b) => inside(p, b));
  if (hud) {
    if (hud.id === 'hint') useHint();
    if (hud.id === 'reset') { sfx.click(); reset(); say('The door clicks shut again. Three locks, one quiet room. Begin.'); }
    if (hud.id === 'sound') { const m = toggleMute(); say(m ? 'Sound off. The stars keep their own counsel.' : 'Sound on. Clicks, chimes and clockwork.'); }
    return;
  }

  const slots = inventorySlots();
  for (let i = 0; i < slots.length; i++) {
    if (inside(p, slots[i]) && s.inventory[i]) {
      const item = s.inventory[i];
      sfx.click();
      if (item === 'note') {
        s.panel = 'note';
        say('You unfold the note. The clockmaker left instructions, of a sort.');
      } else {
        s.selected = s.selected === item ? null : item;
        say(s.selected
          ? item === 'key'
            ? 'Brass key selected. Now click the brass keyhole on the door.'
            : 'Brass lens selected. Click the star chart or the clock to read them closely.'
          : 'You put it away.');
      }
      return;
    }
  }

  const spot = hotspotAt(p);
  if (spot) clickHotspot(spot.id);
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key;
  if (s.escaped) {
    if (key === 'Enter' || key.toLowerCase() === 'r') reset();
    return;
  }
  if (key === 'Escape' && s.panel) { s.panel = null; sfx.click(); return; }

  if (s.panel === 'keypad') {
    if (/^[0-9]$/.test(key)) pressKeypadButton(key);
    else if (key === 'Backspace') pressKeypadButton('⌫');
    else if (key === 'Enter') pressKeypadButton('enter');
    else if (key.toLowerCase() === 'c') pressKeypadButton('C');
    ev.preventDefault();
    return;
  }
  if (s.panel === 'dial' && !s.dialOpen) {
    if (key === 'ArrowLeft') { s.dialSelected = (s.dialSelected + 2) % 3; sfx.click(); }
    else if (key === 'ArrowRight') { s.dialSelected = (s.dialSelected + 1) % 3; sfx.click(); }
    else if (key === 'ArrowUp') { move(); dialRotate(s, s.dialSelected, 1); sfx.dialTick(); }
    else if (key === 'ArrowDown') { move(); dialRotate(s, s.dialSelected, -1); sfx.dialTick(); }
    else if (key === 'Enter') pressDialButton({ id: 'confirm' });
    else return;
    say(`Ring ${s.dialSelected + 1} shows ${dialNames(s)[s.dialSelected]}. Chart order: Lyra, Cygnus, Orion. Enter confirms.`);
    ev.preventDefault();
    return;
  }
  if (s.panel) return;

  const lower = key.toLowerCase();
  if (lower === 'h') useHint();
  else if (lower === 'r') { reset(); say('The door clicks shut again. Three locks, one quiet room. Begin.'); }
  else if (lower === 'm') { const m = toggleMute(); say(m ? 'Sound off.' : 'Sound on.'); }
});

// ---------------------------------------------------------------- shots
// Composed poses for screenshots: #shot1 room, #shot2 keypad,
// #shot3 dial with a full inventory, #shot4 escaped.
function applyShotPose() {
  const hash = window.location.hash;
  if (hash === '#shot1') {
    s.lampOn = true;
    s.moves = 0;
    say(INTRO);
  } else if (hash === '#shot2') {
    s.lampOn = true;
    s.moves = 6;
    s.elapsed = 96;
    s.panel = 'keypad';
    s.keypadEntry = '11';
    say('A brass keypad. Four digits. The room remembers the time — look for where it stopped.');
  } else if (hash === '#shot3') {
    s.lampOn = true;
    s.drawerOpen = true;
    s.keypadOpen = true;
    s.inventory = ['key', 'note', 'lens'];
    s.selected = 'key';
    s.dial = [0, 4, 2];
    s.dialSelected = 1;
    s.moves = 14;
    s.elapsed = 243;
    s.panel = 'dial';
    say('Three rotating rings of constellations. The star chart on the wall knows the order.');
  } else if (hash === '#shot4') {
    s.lampOn = true;
    s.drawerOpen = true;
    s.keypadOpen = true;
    s.dialOpen = true;
    s.keyholeOpen = true;
    s.dial = [0, 1, 2];
    s.inventory = ['key', 'note', 'lens'];
    s.moves = 23;
    s.hintsUsed = 1;
    s.elapsed = 754;
    s.escaped = true;
    say('Dawn air, cold and sweet. You escaped in 12:34 with 23 moves.');
  } else {
    return;
  }
  document.body.classList.add('shot');
  // Freeze the clock for composed poses.
  s.startedAt = performance.now() - s.elapsed * 1000;
}
applyShotPose();

// Small handle for automated playability probes.
window.__observatory = {
  get state() { return s; },
  reset,
  clickHotspot,
};

// ---------------------------------------------------------------- loop
function frame(now) {
  if (!s.escaped && !window.location.hash.startsWith('#shot')) {
    s.elapsed = (now - s.startedAt) / 1000;
  }
  panelShell = draw(ctx, s, hover, now, isMuted());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
