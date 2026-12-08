# Golden Boot Cup — 8 clubs, 88 named players, 3 modes, weather, stamina, crowd & commentary

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/shangenb666/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/shangenb666/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Entry for the make.fun bounty: **[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)** — $100 pot, 50 places paid, judged head-to-head by an AI judge on screenshots and source outline.

A complete top-down soccer game that plays offline in a desktop browser from
static files. No build step, no network requests, no borrowed assets — every
pixel is drawn in code (canvas) and every sound is made in code (WebAudio).

## What is in the game

- **8 original clubs** — Harbor City Mariners, Ember Town Foxes, Northgate Falcons, Royal Oaks, Coral Bay Sharks, Ironworks United, Sunset Rovers, Glacier Wolves — each with its own colours, formation (4-4-2, 4-3-3, 3-5-2, 4-2-3-1, 5-3-2), home ground, playing style, and **11 named players with positions, shirt numbers and pace/shoot/pass/stamina ratings** (88 players in all, 2 star players per club).
- **3 modes** — Quick Match (one game), **Tournament** (an 8-team bracket: quarter-final, semi-final, final, with the games you don't play simulated from team ratings), and **Penalty Shootout** (best of five from the spot, then sudden death).
- **Full match flow** — kickoff, two halves with a half-time screen, full-time screen, extra drama: a drawn tournament game goes straight to penalties. The scoreboard shows both teams, the score, the match clock (0–90') and the half; a possession bar runs under it.
- **Controls** — Arrows/WASD move, Shift sprint, Space shoot (aim up/down), X pass to the best teammate, click the pitch to pass toward a spot, Z slide tackle, C switch player, P/Esc pause, M sound. Mouse drives every menu.
- **Systems** — stamina (sprinting drains it, walking restores it; a tired player is a slow player), player switching (auto-switch to the ball, manual with C), goalkeeper AI that tracks the ball and dives at shots, teammate AI that holds formation and makes runs, fouls and free kicks, corners and goal kicks, shots off the woodwork, saves, and a crowd that bounces when the excitement rises.
- **Weather & time of day** — sunny afternoon, rainy night, snowy evening, floodlit dusk; day/dusk/night tints. Rain and snow are drawn live; wet and snowy pitches slow the ball.
- **Match stats** — possession, shots, shots on target, passes, tackles, fouls, corners, shown at half-time and full-time.
- **Commentary & crowd** — a ticker that calls the game ("GOAL! Donovan smashes it home!"), crowd chants, a whistle, a goal horn, kick thumps and a trophy fanfare, all synthesized with WebAudio.
- **8 trophies** — First Blood, Hat-Trick Hero, Brick Wall (clean sheet), Great Escape (win from 2 down), Ice in the Veins (shootout win), Golden Boot Champion, Goal Machine (5 in a match), Top Bins (a long-range goal). Unlocked trophies persist in localStorage.
- **3 difficulties** — Amateur, Pro, World Class (AI speed, error and keeper skill), and 3 match lengths (Blitz 60 s, Classic 2 min, Full 3 min).
- **No offside rule** — a deliberate arcade choice: the game is about flow, not flags. Fouls, corners, goal kicks and throw-ins are all in.

## How to play

Open `game/index.html` in a desktop browser, or serve it: `node serve.ts`, then
open http://localhost:8080. Pick a mode, pick two teams, set difficulty, weather,
time of day and match length, and kick off. Win the ball, work it up the pitch,
shoot inside the box.

## Screenshots

Real renders of the game's own code in a browser — `?shot=title|match|goal|final`
stages each scene from the live engine (autopilot play with a fixed seed), so the
frames are what a real game looks like:

1. `1-title.png` — title screen over a live pitch, with the 8-club roster strip
2. `2-match.png` — live match, 2–1 at 67', scoreboard, clock, possession bar and commentary
3. `3-goal.png` — the goal moment: GOAL! banner, scorer celebrating, net rippling
4. `4-final.png` — full-time screen, 3–1, with the full stats table and a trophy unlocked

## Files

| File | What it is |
| --- | --- |
| `game/index.html` | Page shell: canvas, screen overlays, status line |
| `game/style.css` | Night-match theme: navy panels, gold accents, team cards, stats tables |
| `game/src/data.js` | 8 clubs, 88 players, formations, commentary lines, trophies, weather |
| `game/src/engine.js` | Match engine: physics, AI, fouls, corners, halves, penalty shootout |
| `game/src/render.js` | Canvas drawing: pitch, stands, crowd, goals, players, ball, scoreboard, weather |
| `game/src/ui.js` | App: screens, team select, tournament bracket, stats, achievements, input |
| `game/src/audio.js` | WebAudio sounds: whistle, kick, crowd, goal horn, trophy fanfare |
| `game/src/shots.js` | Screenshot presets: stages title/match/goal/final from the live engine |
| `game/src/main.js` | Boot: starts the app, or stages a `?shot=` scene |
| `main.ts` | Kit handover program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `serve.ts` | Tiny static server for local play and screenshots |
| `vendor/makefun-game.ts` | Kit library (`buildDossier`), copied unchanged |
| `LICENSE` | MIT |
