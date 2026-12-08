# Dossier — Golden Boot Cup

Source outline for the make.fun judge: what the entry is made of and how each
system works. The playable game is the static files under `game/`; the handover
program is `main.ts` at the root with the kit library in `vendor/makefun-game.ts`.
Entry for [best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600).

## File list

| File | What it is | Size |
| --- | --- | --- |
| `game/index.html` | Page shell: canvas, screen overlays, status line | ~1 KB |
| `game/style.css` | Night-match theme: navy panels, gold accents, team cards, stats tables | ~6 KB |
| `game/src/data.js` | 8 clubs, 88 players, formations, commentary, trophies, weather | ~17 KB |
| `game/src/engine.js` | Match engine: physics, AI, fouls, corners, halves, shootout | ~30 KB |
| `game/src/render.js` | Canvas: pitch, stands, crowd, goals, players, ball, scoreboard, weather | ~19 KB |
| `game/src/ui.js` | App: screens, team select, tournament, stats, achievements, input | ~30 KB |
| `game/src/audio.js` | WebAudio: whistle, kick, crowd bed, goal horn, trophy fanfare | ~5 KB |
| `game/src/shots.js` | Screenshot presets: title/match/goal/final from the live engine | ~5 KB |
| `game/src/main.js` | Boot: starts the app, or stages a `?shot=` scene | ~1 KB |
| `shots.json` | Maps screenshot names to their `?shot=` staging scenes | — |
| `screenshots/1-title.png` | Title screen over a live pitch, 8-club roster strip | 1280×800 |
| `screenshots/2-match.png` | Live match, 2–1 at 67', scoreboard + clock + possession bar | 1280×800 |
| `screenshots/3-goal.png` | GOAL! banner, scorer celebrating, ball in the net | 1280×800 |
| `screenshots/4-final.png` | Full-time screen, 3–1, stats table, trophy unlocked | 1280×800 |
| `main.ts` | Kit handover program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` | kit starter, adapted |
| `serve.ts` | Tiny static server for local play and screenshots | ~2 KB |
| `vendor/makefun-game.ts` | Kit library (`buildDossier`), copied unchanged | kit |
| `README.md` | Spec list: clubs, modes, systems, controls | — |
| `LICENSE` | MIT | — |

## How the game is built

**No library, no engine, no network.** `game/index.html` loads only `./style.css`
and `./src/main.js`, which imports the other modules, all under `game/`. Every
image is drawn on canvas in code; every sound is a WebAudio oscillator or
filtered noise made in code. Nothing is fetched, so the game plays from
`file://` or any static server.

## Systems

### Data (`data.js`)
Eight clubs, each with colours, a formation, a home ground, a playing style,
and eleven named players (number, position, pace/shoot/pass/stamina out of 99,
two stars per club). Formations are slot tables (`FORMATION_SLOTS`) so any
formation places itself on the pitch. Commentary is templates with `{player}`,
`{team}`, `{minute}` filled in by the app, so the same moment never reads
twice. Eight trophies with plain-English unlock rules.

### Engine (`engine.js`)
A fixed 1/60 s step. Players accelerate toward targets with pace- and
stamina-based top speed; the ball has friction, height (`z`) and gravity, so
shots rise and drop. The ball carrier dribbles, passes to the best open
teammate, or shoots in range; defenders press, hold shape, or slide-tackle
(a mistimed tackle is a foul and a free kick); keepers hold the line, track
the ball, and dive at shots over a speed threshold. Goals, corners, goal
kicks and throw-ins are all resolved from where the ball leaves the pitch.
The clock runs 0–90' across two halves; half-time swaps ends; full-time in a
tournament draw starts the shootout. The shootout is its own state machine:
five rounds, alternating kicks, corner picks, keeper dives, sudden death.

### Renderer (`render.js`)
One canvas, 1280×800 logical pixels. Mown pitch stripes, white lines,
penalty boxes, corner arcs, goals with netting, stands with a 880-dot crowd
that bounces with the excitement level, advertising boards, players as
numbered shirts with hair, star rings and a gold control marker, the ball
with a shadow and a motion trail on hard shots, a scoreboard with the score,
the clock, the half and a possession bar, a stamina bar for the controlled
player, the commentary ticker, and rain/snow drawn live. The shootout gets
its own close-up scene with three labelled corners.

### App (`ui.js`)
DOM overlays for the title screen (with the 8-club roster strip), team
select (two columns of team cards with formation, rating, ground, style and
star players, plus difficulty/weather/time/match-length options), help,
trophies, half-time and full-time screens with the stats table, and the
trophy screen with the tournament results. The tournament is an 8-team
bracket: the human plays quarter-final 1, the other quarter-finals are
simulated from team ratings (Poisson goals, penalties on a draw), and the
other semi-final is simulated when the human reaches the final. Achievements
persist in localStorage; the status line announces screen changes for screen
readers; leaving the tab pauses a live match.

### Screenshots (`shots.js`)
`?shot=title|match|goal|final` plays the real engine forward from kickoff
with a fixed seed and an autopilot (both teams AI), then freezes the frame:
the title over a live pitch, 2–1 at 67' with the ball in play, the goal
moment with the banner and the scorer celebrating, and the full-time screen
at 3–1 with a trophy unlocked. Nothing is painted by hand for the camera.
