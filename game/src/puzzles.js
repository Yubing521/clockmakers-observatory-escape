// Pure puzzle logic for The Clockmaker's Observatory.
// Kept free of DOM/canvas so the rules are easy to reason about and test.

import { KEYPAD_CODE, DIAL_SYMBOLS, DIAL_SOLUTION } from './config.js';

export function freshState() {
  return {
    startedAt: performance.now(),
    elapsed: 0,          // seconds, frozen on escape
    moves: 0,
    message: '',
    panel: null,         // null | 'keypad' | 'dial' | 'note' | 'chart' | 'clock'
    lampOn: false,
    drawerOpen: false,
    keypadEntry: '',
    keypadOpen: false,
    dial: [3, 4, 5],     // start deliberately wrong: Ursa, Aquila, Perseus
    dialSelected: 0,
    dialOpen: false,
    keyholeOpen: false,
    inventory: [],       // 'key' | 'note' | 'lens'
    selected: null,
    hintsUsed: 0,
    escaped: false,
    shake: 0,            // timestamp until which the panel shakes
    flash: null,         // { id, until } lock flash feedback
  };
}

export function locksOpen(s) {
  return [s.keypadOpen, s.dialOpen, s.keyholeOpen].filter(Boolean).length;
}

export function allLocksOpen(s) {
  return s.keypadOpen && s.dialOpen && s.keyholeOpen;
}

// --- Keypad -------------------------------------------------------------
// Returns 'digit' | 'full' | 'ignored'.
export function keypadPress(s, digit) {
  if (s.keypadOpen || s.keypadEntry.length >= 4) return 'ignored';
  s.keypadEntry += digit;
  return s.keypadEntry.length === 4 ? 'full' : 'digit';
}

export function keypadBackspace(s) {
  s.keypadEntry = s.keypadEntry.slice(0, -1);
}

// Returns true when the entered code is correct.
export function keypadSubmit(s) {
  if (s.keypadEntry === KEYPAD_CODE) {
    s.keypadOpen = true;
    return true;
  }
  s.keypadEntry = '';
  return false;
}

// --- Constellation dial ---------------------------------------------------
export function dialRotate(s, ring, dir = 1) {
  const n = DIAL_SYMBOLS.length;
  s.dial[ring] = ((s.dial[ring] + dir) % n + n) % n;
  return s.dial[ring];
}

export function dialCheck(s) {
  const ok = s.dial.every((v, i) => v === DIAL_SOLUTION[i]);
  if (ok) s.dialOpen = true;
  return ok;
}

export function dialNames(s) {
  return s.dial.map((i) => DIAL_SYMBOLS[i]);
}

// --- Desk chain: lamp -> drawer -> key ------------------------------------
export function toggleLamp(s) {
  s.lampOn = !s.lampOn;
  return s.lampOn;
}

// Returns 'dark' | 'opened' | 'already'.
export function openDrawer(s) {
  if (s.drawerOpen) return 'already';
  if (!s.lampOn) return 'dark';
  s.drawerOpen = true;
  if (!s.inventory.includes('key')) s.inventory.push('key');
  if (!s.inventory.includes('note')) s.inventory.push('note');
  return 'opened';
}

// --- Brass key --------------------------------------------------------------
export function useKeyOnKeyhole(s) {
  if (s.keyholeOpen) return 'already';
  if (!s.inventory.includes('key')) return 'no-key';
  if (s.selected !== 'key') return 'not-selected';
  s.keyholeOpen = true;
  return 'opened';
}

export function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const sec = Math.floor(totalSeconds % 60);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
