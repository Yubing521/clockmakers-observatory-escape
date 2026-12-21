# The Clockmaker's Observatory

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Yubing521/clockmakers-observatory-escape/rank.svg)
![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Yubing521/clockmakers-observatory-escape/reward.svg)

An original single-room escape game, built for the
[make.fun bounty "Make the best escape room game"](https://make.fun/bounty/best-escape-room-game-20261221-1600).

You are locked in a clockmaker's observatory study at night. The door
carries three locks — a four-digit keypad, a three-ring constellation
dial and a brass keyhole — and every clue is in plain sight: the stopped
grandfather clock and its engraved plaque, the star chart on the wall,
and a little brass key sleeping in the desk drawer where the lamplight
falls. Open all three locks, then click the door and step into the dawn.

All artwork is drawn in code on a 1280×720 canvas (starfield, crescent
moon, telescope, books, brass and all), and the sound is a tiny WebAudio
synth. No images, no libraries, no network requests: the game runs
entirely offline.

## Play

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser.

To hand the entry in (copies `game/` and `screenshots/` to `/output` and
writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- **Mouse** — click to explore; hovering outlines and names hotspots.
  Click an inventory item to select it, then click where to use it.
  Click the folded note to read it.
- **Keypad panel** — click digits, or type `0`–`9`, `Enter`, `Backspace`, `C`.
- **Constellation dial** — click a ring or its `‹` `›` buttons, or use
  `←` `→` to choose a ring, `↑` `↓` to turn it, `Enter` to confirm.
- **H** — progressive hint · **R** — reset the room · **M** — sound on/off
- **Esc** — close a panel

The HUD tracks elapsed time, moves, and the state of each of the three
locks; escaping shows your time, moves and hints used, with a
play-again button.

## Layout

```
game/index.html       page shell, stage scaling, footer help
game/src/config.js    stage size, puzzle answers, hotspot map, hints
game/src/art.js       every drawing: room, panels, HUD, inventory, win screen
game/src/puzzles.js   pure puzzle logic (keypad, dial, drawer chain, key)
game/src/audio.js     WebAudio synth clicks, chimes and lock clunks
game/src/main.js      state, mouse/keyboard input, narration, main loop
main.ts               copies game/ + screenshots/ out, writes dossier.json
serve.ts              tiny static server for local play
vendor/makefun-game.ts  vendored dossier library (unchanged)
screenshots/          1-room.jpg, 2-keypad.jpg, 3-dial.jpg, 4-escaped.jpg
about.md              story and how to play
```

Screenshot poses are built into the game: append `#shot1` (room),
`#shot2` (keypad), `#shot3` (dial with inventory) or `#shot4` (escaped)
to the page URL for a composed 1280×720 frame.

## License

MIT — see [LICENSE](LICENSE).
