// Golden Boot Cup: the app around the match — screens, menus, the tournament,
// the commentary ticker, achievements, and the keyboard/mouse input. The engine
// (engine.js) owns the match; the renderer (render.js) owns the canvas; this file
// owns everything the player clicks on and every screen that is not the pitch.
// Screens are DOM overlays in index.html, filled in here, so the roster, the
// bracket and the stats tables are real text, not painted pixels.

import {
  ACHIEVEMENTS, COMMENTARY, CROWD_CHANTS, DIFFICULTIES, MATCH_LENGTHS,
  TEAMS, TIMES_OF_DAY, WEATHERS, teamById, teamRating,
} from './data.js';
import {
  EVENTS, PITCH, STEP, createMatch, controlledPlayer, startShootout, stepMatch, stepShootout,
} from './engine.js';
import { createRenderer, drawShootout } from './render.js';
import { SFX, setSoundEnabled, unlockAudio } from './audio.js';

const $ = (s) => document.querySelector(s);
const ACH_KEY = 'golden-boot-cup-achievements';
const BEST_KEY = 'golden-boot-cup-best';

function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

function pick(arr, rnd) {
  return arr[Math.floor(rnd() * arr.length)];
}

export class SoccerApp {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = createRenderer(canvas);
    this.screen = 'title';
    this.mode = 'quick';
    this.homeId = 'mariners';
    this.awayId = 'foxes';
    this.difficultyId = 'pro';
    this.weatherId = 'sunny';
    this.timeId = 'day';
    this.lengthId = 'classic';
    this.match = null;
    this.tournament = null;
    this.banner = null;
    this.controlOverride = null;
    this.input = {
      up: false, down: false, left: false, right: false, sprint: false,
      shoot: false, pass: false, tackle: false, switchPlayer: false, passTo: null, aimY: null,
    };
    this.time = 0;
    this.last = 0;
    this.accumulator = 0;
    this.commentaryTimer = 0;
    this.achievements = this.loadAchievements();
    this.newAchievements = [];
    this.soundOn = true;
    this.paused = false;
    this.shotMode = null;
    this.bindInput();
    this.bindPause();
    this.buildTitle();
    this.buildSelect();
    this.buildHelp();
    this.buildAchievements();
    this.showScreen('title');
  }

  loadAchievements() {
    try {
      return JSON.parse(window.localStorage.getItem(ACH_KEY) ?? '[]');
    } catch { return []; }
  }

  saveAchievements() {
    try { window.localStorage.setItem(ACH_KEY, JSON.stringify(this.achievements)); } catch { /* private mode */ }
  }

  unlockAchievement(id) {
    if (this.achievements.includes(id)) return;
    this.achievements.push(id);
    this.saveAchievements();
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) this.newAchievements.push(def);
  }

  bindPause() {
    const resume = $('#btn-resume');
    const quit = $('#btn-quit');
    if (resume) resume.addEventListener('click', () => { SFX.click(); this.togglePause(); });
    if (quit) quit.addEventListener('click', () => {
      SFX.click();
      this.tournament = null;
      this.match = null;
      this.buildTitle();
      this.showScreen('title');
    });
  }

  // ---- Input: keyboard and mouse -------------------------------------------
  bindInput() {
    const keymap = {
      ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
      ShiftLeft: 'sprint', ShiftRight: 'sprint',
    };
    window.addEventListener('keydown', (e) => {
      unlockAudio();
      if (e.repeat) return;
      const mapped = keymap[e.code];
      if (mapped) { this.input[mapped] = true; e.preventDefault(); return; }
      if (e.code === 'Space') {
        this.input.shoot = true;
        if (this.screen === 'title') this.goSelect('quick');
        else if (this.screen === 'halftime') this.resumeFromHalftime();
        else if (this.screen === 'fulltime') this.rematch();
        e.preventDefault();
      }
      if (e.code === 'KeyX') this.input.pass = true;
      if (e.code === 'KeyZ') this.input.tackle = true;
      if (e.code === 'KeyC') this.cycleControlled();
      if (e.code === 'KeyM') this.toggleSound();
      if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
      if (e.code === 'Enter') {
        if (this.screen === 'title') this.goSelect('quick');
        else if (this.screen === 'halftime') this.resumeFromHalftime();
      }
    });
    window.addEventListener('keyup', (e) => {
      const mapped = keymap[e.code];
      if (mapped) this.input[mapped] = false;
    });
    // Mouse: click the pitch to pass toward that spot (or shoot if you click the
    // goal while you have the ball in range). Menus are DOM buttons, not canvas.
    this.canvas.addEventListener('click', (e) => {
      unlockAudio();
      if (this.screen !== 'play' || !this.match) return;
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 1280;
      const y = ((e.clientY - rect.top) / rect.height) * 800;
      const ball = this.match.ball;
      if (ball.owner && ball.owner.team === 0) this.input.passTo = { x, y };
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.screen === 'play') this.togglePause(true);
    });
  }

  cycleControlled() {
    if (!this.match || this.screen !== 'play') return;
    const home = this.match.players.filter((p) => p.team === 0 && !p.isKeeper);
    home.sort((a, b) => {
      const da = Math.hypot(a.x - this.match.ball.x, a.y - this.match.ball.y);
      const db = Math.hypot(b.x - this.match.ball.x, b.y - this.match.ball.y);
      return da - db;
    });
    const current = this.getControlled();
    const idx = home.indexOf(current);
    this.controlOverride = home[(idx + 1) % home.length];
    SFX.click();
  }

  getControlled() {
    if (!this.match) return null;
    if (this.controlOverride && this.controlOverride.team === 0 && !this.controlOverride.isKeeper) {
      return this.controlOverride;
    }
    return controlledPlayer(this.match);
  }

  toggleSound() {
    this.soundOn = !this.soundOn;
    setSoundEnabled(this.soundOn);
    this.say(this.soundOn ? 'Sound on.' : 'Sound off.');
  }

  togglePause(force) {
    if (this.screen !== 'play' && this.screen !== 'pause') return;
    const toPause = force === true ? true : this.screen === 'play';
    this.screen = toPause ? 'pause' : 'play';
    this.paused = toPause;
    this.showScreen(this.screen);
    SFX.click();
  }

  // ---- Screens --------------------------------------------------------------
  showScreen(name) {
    this.screen = name;
    for (const el of document.querySelectorAll('.screen')) el.classList.remove('active');
    const el = document.getElementById(`screen-${name}`);
    if (el) el.classList.add('active');
    const status = $('#status');
    if (status) status.textContent = this.screenAnnouncement(name);
  }

  screenAnnouncement(name) {
    const map = {
      title: 'Golden Boot Cup. Press Enter or click Quick Match to play.',
      select: 'Choose your teams and match settings.',
      play: 'Match in progress.',
      pause: 'Paused.',
      halftime: 'Half time.',
      fulltime: 'Full time.',
      trophy: 'Tournament champions.',
      help: 'How to play.',
      achievements: 'Achievements.',
    };
    return map[name] ?? '';
  }

  buildTitle() {
    const el = $('#screen-title');
    el.innerHTML = `
      <div class="title-wrap">
        <div class="kicker">MAKE.FUN · BEST SOCCER GAME</div>
        <h1>GOLDEN BOOT<br><span>CUP</span></h1>
        <p class="tagline">8 clubs · 88 named players · 3 modes · weather, stamina, crowd &amp; commentary</p>
        <div class="team-strip">${TEAMS.map((t) => `
          <span class="team-chip" style="--c:${t.primary};--t:${t.trim}" title="${t.name} — ${t.formation}">${t.short}</span>`).join('')}
        </div>
        <div class="menu-buttons">
          <button data-mode="quick">⚽ Quick Match</button>
          <button data-mode="tournament">🏆 Tournament · 8 teams</button>
          <button data-mode="shootout">🥅 Penalty Shootout</button>
        </div>
        <div class="menu-buttons small">
          <button id="btn-help">How to play</button>
          <button id="btn-ach">Trophies · ${this.achievements.length}/${ACHIEVEMENTS.length}</button>
          <button id="btn-sound">Sound: on</button>
        </div>
        <p class="foot">Keyboard + mouse · no network · all art drawn in code</p>
      </div>`;
    el.querySelectorAll('[data-mode]').forEach((b) => {
      b.addEventListener('click', () => { unlockAudio(); SFX.click(); this.goSelect(b.dataset.mode); });
    });
    $('#btn-help').addEventListener('click', () => { SFX.click(); this.showScreen('help'); });
    $('#btn-ach').addEventListener('click', () => { SFX.click(); this.buildAchievements(); this.showScreen('achievements'); });
    $('#btn-sound').addEventListener('click', (e) => {
      this.toggleSound();
      e.target.textContent = `Sound: ${this.soundOn ? 'on' : 'off'}`;
    });
  }

  buildSelect() {
    const el = $('#screen-select');
    const teamCard = (t, side) => `
      <button class="team-card ${this[side === 'home' ? 'homeId' : 'awayId'] === t.id ? 'picked' : ''}"
        data-side="${side}" data-team="${t.id}" style="--c:${t.primary};--s:${t.secondary};--t:${t.trim}">
        <span class="tc-name">${t.name}</span>
        <span class="tc-meta">${t.formation} · ★ ${teamRating(t)} · ${t.ground}</span>
        <span class="tc-style">${t.style}</span>
        <span class="tc-stars">${t.players.filter((p) => p.star).map((p) => `${p.name} (${p.pos} ${p.shoot})`).join(' · ')}</span>
      </button>`;
    el.innerHTML = `
      <div class="select-wrap">
        <h2 id="select-title">Quick Match</h2>
        <div class="pick-cols">
          <div class="pick-col"><h3>YOUR TEAM</h3>${TEAMS.map((t) => teamCard(t, 'home')).join('')}</div>
          <div class="pick-vs">VS</div>
          <div class="pick-col"><h3>OPPONENT</h3>${TEAMS.map((t) => teamCard(t, 'away')).join('')}</div>
        </div>
        <div class="options">
          <label>Difficulty
            <select id="opt-diff">${DIFFICULTIES.map((d) => `<option value="${d.id}" ${d.id === this.difficultyId ? 'selected' : ''}>${d.label}</option>`).join('')}</select>
          </label>
          <label>Weather
            <select id="opt-weather">${WEATHERS.map((w) => `<option value="${w.id}" ${w.id === this.weatherId ? 'selected' : ''}>${w.label}</option>`).join('')}</select>
          </label>
          <label>Time of day
            <select id="opt-time">${TIMES_OF_DAY.map((t) => `<option value="${t.id}" ${t.id === this.timeId ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
          </label>
          <label>Match length
            <select id="opt-length">${MATCH_LENGTHS.map((m) => `<option value="${m.id}" ${m.id === this.lengthId ? 'selected' : ''}>${m.label}</option>`).join('')}</select>
          </label>
        </div>
        <div class="menu-buttons">
          <button id="btn-start" class="primary">▶ Kick off</button>
          <button id="btn-back">← Back</button>
        </div>
      </div>`;
    el.querySelectorAll('.team-card').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.side === 'home') this.homeId = b.dataset.team;
        else this.awayId = b.dataset.team;
        SFX.click();
        this.buildSelect();
      });
    });
    $('#opt-diff').addEventListener('change', (e) => { this.difficultyId = e.target.value; });
    $('#opt-weather').addEventListener('change', (e) => { this.weatherId = e.target.value; });
    $('#opt-time').addEventListener('change', (e) => { this.timeId = e.target.value; });
    $('#opt-length').addEventListener('change', (e) => { this.lengthId = e.target.value; });
    $('#btn-start').addEventListener('click', () => { unlockAudio(); SFX.whistle(1); this.startMatch(); });
    $('#btn-back').addEventListener('click', () => { SFX.click(); this.buildTitle(); this.showScreen('title'); });
  }

  goSelect(mode) {
    this.mode = mode;
    const titles = { quick: 'Quick Match', tournament: 'Tournament · Quarter-final', shootout: 'Penalty Shootout' };
    this.buildSelect();
    $('#select-title').textContent = titles[mode];
    this.showScreen('select');
  }

  buildHelp() {
    $('#screen-help').innerHTML = `
      <div class="panel">
        <h2>How to play</h2>
        <table class="help-table">
          <tr><td>Move</td><td>Arrow keys or WASD</td></tr>
          <tr><td>Sprint (drains stamina)</td><td>Shift</td></tr>
          <tr><td>Shoot (aim up/down with ↑ ↓)</td><td>Space</td></tr>
          <tr><td>Pass to the best teammate</td><td>X</td></tr>
          <tr><td>Pass toward a spot</td><td>Click the pitch</td></tr>
          <tr><td>Slide tackle</td><td>Z</td></tr>
          <tr><td>Switch player</td><td>C (auto-switches to the ball otherwise)</td></tr>
          <tr><td>Pause / sound</td><td>P or Esc / M</td></tr>
        </table>
        <p>Win the ball, work it up the pitch, shoot inside the box. Your stamina
        bar is bottom-left: sprinting drains it, walking restores it. A tired player
        is a slow player. In the shootout, ← → pick a corner and Space takes the
        kick; when they shoot, ← → dives your keeper.</p>
        <p><b>Modes:</b> Quick Match (one game), Tournament (8-team bracket — win three
        games to lift the cup), Penalty Shootout (best of five from the spot).</p>
        <div class="menu-buttons"><button id="btn-help-back" class="primary">← Back to title</button></div>
      </div>`;
    $('#btn-help-back').addEventListener('click', () => { SFX.click(); this.showScreen('title'); });
  }

  buildAchievements() {
    $('#screen-achievements').innerHTML = `
      <div class="panel">
        <h2>Trophies · ${this.achievements.length}/${ACHIEVEMENTS.length} unlocked</h2>
        <div class="ach-list">${ACHIEVEMENTS.map((a) => `
          <div class="ach ${this.achievements.includes(a.id) ? 'got' : ''}">
            <span class="ach-icon">${a.icon}</span>
            <span class="ach-name">${a.name}</span>
            <span class="ach-desc">${a.desc}</span>
          </div>`).join('')}
        </div>
        <div class="menu-buttons"><button id="btn-ach-back" class="primary">← Back to title</button></div>
      </div>`;
    $('#btn-ach-back').addEventListener('click', () => { SFX.click(); this.showScreen('title'); });
  }

  // ---- Starting and running a match -----------------------------------------
  startMatch() {
    const home = teamById(this.homeId);
    const away = teamById(this.awayId);
    const difficulty = DIFFICULTIES.find((d) => d.id === this.difficultyId);
    const weather = WEATHERS.find((w) => w.id === this.weatherId);
    const timeOfDay = TIMES_OF_DAY.find((t) => t.id === this.timeId);
    const length = MATCH_LENGTHS.find((m) => m.id === this.lengthId);
    if (this.mode === 'shootout') {
      // A shootout is a match whose only phase is penalties: no clock, no halves.
      this.match = createMatch(home, away, { mode: 'shootout', totalSeconds: 1, difficulty, weather, seed: Date.now() % 4294967296 });
      this.match.timeOfDay = timeOfDay;
      this.match.weather = weather;
      startShootout(this.match);
      this.say(`Penalty shootout at ${home.ground}. Five kicks each — pick a corner and shoot.`);
    } else {
      this.match = createMatch(home, away, {
        mode: this.mode, totalSeconds: length.seconds, difficulty, weather,
        seed: Date.now() % 4294967296,
      });
      this.match.timeOfDay = timeOfDay;
      this.match.weather = weather;
      if (this.mode === 'tournament' && !this.tournament) this.startTournament();
      this.say(pick(COMMENTARY.kickoff, Math.random), { ground: home.ground });
    }
    this.newAchievements = [];
    this.controlOverride = null;
    this.banner = null;
    this.showScreen('play');
    this.paused = false;
  }

  startTournament() {
    // Eight teams, seeded by rating: the human's team is drawn into quarter-final 1.
    const others = TEAMS.filter((t) => t.id !== this.homeId);
    const shuffled = [...others].sort(() => Math.random() - 0.5);
    const bracket = [
      { home: teamById(this.homeId), away: shuffled[0], played: false, score: null },
      { home: shuffled[1], away: shuffled[2], played: false, score: null },
      { home: shuffled[3], away: shuffled[4], played: false, score: null },
      { home: shuffled[5], away: shuffled[6], played: false, score: null },
    ];
    this.tournament = { round: 'Quarter-final', bracket, semifinalists: [], finalists: [], champion: null, results: [] };
    this.simulateOtherGames(bracket.slice(1));
  }

  simulateOtherGames(games) {
    for (const g of games) {
      const r = this.simulateGame(g.home, g.away);
      g.played = true;
      g.score = r.score;
      g.winner = r.winner;
      this.tournament.semifinalists.push(r.winner);
    }
  }

  simulateGame(home, away) {
    // A rating-based simulation for games the player does not play: expected
    // goals from the rating gap, then a Poisson-ish draw, penalties on a draw.
    const gap = teamRating(home) - teamRating(away);
    const lamH = Math.max(0.4, 1.5 + gap * 0.09);
    const lamA = Math.max(0.4, 1.5 - gap * 0.09);
    const poisson = (lam) => {
      let l = Math.exp(-lam); let k = 0; let p = 1;
      do { k += 1; p *= Math.random(); } while (p > l);
      return k - 1;
    };
    let hs = poisson(lamH); let as = poisson(lamA);
    if (hs === as) {
      // Penalties: the better team wins the shootout two times in three.
      const homeWins = Math.random() < 0.5 + gap * 0.02;
      if (homeWins) hs += 1; else as += 1;
    }
    return { score: [hs, as], winner: hs > as ? home : away };
  }

  advanceTournament() {
    const t = this.tournament;
    if (!t) return;
    // The human always plays bracket[0]; the other games of the round are
    // simulated when the round needs them, never before.
    const game = t.bracket[0];
    const humanWon = this.match.winner === 0;
    game.played = true;
    game.score = [...this.match.score];
    game.winner = humanWon ? game.home : game.away;
    t.results.push({ label: t.round, home: game.home, away: game.away, score: game.score });
    if (!humanWon) {
      this.say(`Your cup run ends here — ${game.winner.name} go through.`);
      this.tournament = null;
      this.showFulltime(false);
      return;
    }
    if (t.round === 'Quarter-final') {
      // The other three quarter-finals were simulated at the draw; their winners
      // wait in semifinalists. The human's winner joins them at the front.
      t.semifinalists.unshift(game.winner);
      t.round = 'Semi-final';
      t.bracket = [
        { home: t.semifinalists[0], away: t.semifinalists[1], played: false, score: null },
        { home: t.semifinalists[2], away: t.semifinalists[3], played: false, score: null },
      ];
      this.say('Through to the semi-final!');
      this.nextTournamentGame();
    } else if (t.round === 'Semi-final') {
      // The other semi-final is played now, off-screen, so the final is set.
      const other = this.simulateGame(t.bracket[1].home, t.bracket[1].away);
      t.bracket[1].played = true;
      t.bracket[1].score = other.score;
      t.bracket[1].winner = other.winner;
      t.results.push({ label: 'Semi-final', home: t.bracket[1].home, away: t.bracket[1].away, score: other.score });
      t.finalists = [game.winner, other.winner];
      t.round = 'Final';
      t.bracket = [{ home: t.finalists[0], away: t.finalists[1], played: false, score: null }];
      this.say('Through to the final!');
      this.nextTournamentGame();
    } else {
      t.champion = game.winner;
      this.unlockAchievement('champion');
      this.showTrophy();
    }
  }

  nextTournamentGame() {
    const t = this.tournament;
    const game = t.bracket[0];
    this.homeId = game.home.id;
    this.awayId = game.away.id;
    this.match = null;
    this.goSelect('tournament');
    $('#select-title').textContent = `${t.round} · ${game.home.name} v ${game.away.name}`;
  }

  // ---- Commentary, banners, achievements ------------------------------------
  say(template, vars = {}) {
    if (!this.match) return;
    const m = this.match;
    const all = {
      ...vars,
      home: m.teams[0].name, away: m.teams[1].name,
      hs: m.score[0], as: m.score[1],
      ground: m.teams[0].ground,
      minute: m.phase === 'penalties' ? 'penalties' : `${this.matchMinute()}’`,
    };
    this.match.commentaryLine = fill(template, all);
    this.commentaryTimer = 5;
  }

  matchMinute() {
    if (!this.match) return 0;
    const halfLength = this.match.totalSeconds / 2;
    const inHalf = this.match.half === 1 ? this.match.clock : this.match.clock - halfLength;
    return Math.min(90, Math.floor((inHalf / halfLength) * 45) + (this.match.half === 2 ? 45 : 0));
  }

  showBanner(title, sub) {
    this.banner = { title, sub: sub ?? '', age: 0 };
  }

  checkAchievements() {
    const m = this.match;
    if (!m) return;
    const myGoals = m.score[0];
    const theirGoals = m.score[1];
    if (myGoals >= 1) this.unlockAchievement('first-goal');
    if (myGoals >= 5) this.unlockAchievement('five-goals');
    if (myGoals > 0 && theirGoals === 0) this.unlockAchievement('clean-sheet');
    if (m.trailingByTwo[0] && myGoals > theirGoals) this.unlockAchievement('comeback');
    for (const [name, goals] of m.scorerGoals) {
      if (goals >= 3) this.unlockAchievement('hat-trick');
      void name;
    }
    if (m.phase === 'penalties' && m.winner === 0) this.unlockAchievement('shootout-win');
    if (m.lastEvent?.type === 'longshot' && m.lastEvent?.player?.team === 0) this.unlockAchievement('screamer');
  }

  handleEvent(event) {
    const m = this.match;
    if (!m) return;
    if (event & EVENTS.GOAL) {
      const ev = m.lastEvent;
      const scorer = ev.scorer?.def.name ?? 'The striker';
      this.say(pick(COMMENTARY.goal, Math.random), { player: scorer, team: m.teams[ev.team].name });
      this.showBanner('GOAL!', `${scorer} · ${m.teams[0].short} ${m.score[0]} — ${m.score[1]} ${m.teams[1].short}`);
      SFX.goalHorn();
      if (ev.team === 1 && m.score[1] - m.score[0] >= 2) m.trailingByTwo[0] = true;
    }
    if (event & EVENTS.SAVE) { this.say(pick(COMMENTARY.save, Math.random)); SFX.save(); }
    if (event & EVENTS.POST) { this.say(pick(COMMENTARY.nearMiss, Math.random)); SFX.post(); }
    if (event & EVENTS.FOUL) { this.say(pick(COMMENTARY.foul, Math.random), { player: m.lastEvent?.player?.def.name ?? 'the attacker' }); SFX.whistle(1); }
    if (event & EVENTS.CORNER) { this.say('Corner! The crowd rises as the taker jogs over.'); }
    if (event & EVENTS.HALFTIME) {
      this.say(pick(COMMENTARY.halftime, Math.random));
      SFX.whistle(2);
      this.showHalftime();
    }
    if (event & EVENTS.FULLTIME) {
      if (m.phase === 'penalties') {
        this.say('Full time — all square. It goes to penalties!');
        SFX.whistle(3);
      } else {
        this.say(pick(COMMENTARY.fulltime, Math.random));
        SFX.whistle(3);
        this.checkAchievements();
        this.onFulltime();
      }
    }
    if (event & EVENTS.SHOOTOUT_END) {
      this.checkAchievements();
      SFX.trophy();
      this.onFulltime();
    }
  }

  statsTable() {
    const m = this.match;
    const s = m.stats;
    const possTotal = s.possession[0] + s.possession[1];
    const poss = possTotal > 0 ? Math.round((s.possession[0] / possTotal) * 100) : 50;
    const row = (label, a, b) => `<tr><td>${a}</td><td>${label}</td><td>${b}</td></tr>`;
    return `<table class="stats">
      <tr><th>${m.teams[0].short}</th><th></th><th>${m.teams[1].short}</th></tr>
      ${row('Possession', `${poss}%`, `${100 - poss}%`)}
      ${row('Shots', s.shots[0], s.shots[1])}
      ${row('On target', s.onTarget[0], s.onTarget[1])}
      ${row('Passes', s.passes[0], s.passes[1])}
      ${row('Tackles', s.tackles[0], s.tackles[1])}
      ${row('Fouls', s.fouls[0], s.fouls[1])}
      ${row('Corners', s.corners[0], s.corners[1])}
    </table>`;
  }

  showHalftime() {
    const m = this.match;
    $('#screen-halftime').innerHTML = `
      <div class="panel">
        <h2>Half-time</h2>
        <p class="scoreline">${m.teams[0].name} ${m.score[0]} — ${m.score[1]} ${m.teams[1].name}</p>
        ${this.statsTable()}
        <p class="tip">Tip: sprinting drains stamina — a tired winger cannot beat anyone. Walk it back, then burst.</p>
        <div class="menu-buttons"><button id="btn-ht" class="primary">▶ Second half</button></div>
      </div>`;
    $('#btn-ht').addEventListener('click', () => { SFX.whistle(1); this.resumeFromHalftime(); });
    this.showScreen('halftime');
  }

  resumeFromHalftime() {
    this.showScreen('play');
    this.say('And we are back underway for the second half.');
  }

  onFulltime() {
    if (this.mode === 'tournament' && this.tournament) {
      this.advanceTournament();
      return;
    }
    this.showFulltime(true);
  }

  showFulltime(wonOrDrew) {
    const m = this.match;
    const result = m.score[0] > m.score[1] ? 'YOU WIN!' : m.score[0] < m.score[1] ? 'DEFEAT' : 'DRAW';
    const newAchs = this.newAchievements.map((a) => `<div class="ach got"><span class="ach-icon">${a.icon}</span><span class="ach-name">${a.name}</span><span class="ach-desc">${a.desc}</span></div>`).join('');
    $('#screen-fulltime').innerHTML = `
      <div class="panel">
        <h2>${result}</h2>
        <p class="scoreline">${m.teams[0].name} ${m.score[0]} — ${m.score[1]} ${m.teams[1].name}</p>
        ${m.shootout ? `<p class="scoreline small">Penalties ${m.shootout.score[0]} — ${m.shootout.score[1]}</p>` : ''}
        ${this.statsTable()}
        ${newAchs ? `<h3>Trophies unlocked</h3>${newAchs}` : ''}
        <div class="menu-buttons">
          <button id="btn-rematch" class="primary">↻ Rematch</button>
          <button id="btn-menu">Main menu</button>
        </div>
      </div>`;
    $('#btn-rematch').addEventListener('click', () => { SFX.click(); this.rematch(); });
    $('#btn-menu').addEventListener('click', () => { SFX.click(); this.tournament = null; this.buildTitle(); this.showScreen('title'); });
    this.showScreen('fulltime');
    void wonOrDrew;
  }

  rematch() {
    this.startMatch();
  }

  showTrophy() {
    const t = this.tournament;
    const champ = t.champion;
    const bracketHtml = t.results.map((g) => `
      <div class="bracket-game">${g.label}: ${g.home.short} ${g.score[0]} — ${g.score[1]} ${g.away.short}</div>`).join('');
    $('#screen-trophy').innerHTML = `
      <div class="panel trophy">
        <div class="trophy-cup">🏆</div>
        <h2>${champ.name.toUpperCase()}<br>ARE CHAMPIONS!</h2>
        <p>The Golden Boot Cup is theirs. ${champ.players.filter((p) => p.star).map((p) => p.name).join(' and ')} lift the trophy as the crowd sings.</p>
        ${bracketHtml}
        <div class="menu-buttons">
          <button id="btn-trophy-menu" class="primary">Main menu</button>
        </div>
      </div>`;
    $('#btn-trophy-menu').addEventListener('click', () => { SFX.click(); this.tournament = null; this.buildTitle(); this.showScreen('title'); });
    SFX.trophy();
    this.showScreen('trophy');
  }

  // ---- Main loop -------------------------------------------------------------
  start() {
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.25, (now - this.last) / 1000 || 0);
      this.last = now;
      this.time += dt;
      if (this.banner) {
        this.banner.age += dt;
        if (this.banner.age > 3) this.banner = null;
      }
      if (this.commentaryTimer > 0) {
        this.commentaryTimer -= dt;
        if (this.commentaryTimer <= 0 && this.match) this.match.commentaryLine = '';
      }
      if (this.screen === 'play' && this.match && !this.paused) {
        this.accumulator += dt;
        while (this.accumulator >= STEP) {
          this.accumulator -= STEP;
          let event;
          if (this.match.phase === 'penalties') {
            event = stepShootout(this.match, this.input, STEP);
          } else {
            // Aim the shot with up/down while the ball is yours.
            const human = this.getControlled();
            if (this.match.ball.owner === human) {
              this.input.aimY = this.input.up ? -40 : this.input.down ? 40 : 0;
            }
            event = stepMatch(this.match, this.input, STEP);
          }
          if (event) this.handleEvent(event);
          if (this.match.phase === 'penalties') break;
        }
      }
      if (this.match) this.drawCurrentFrame();
    };
    requestAnimationFrame(loop);
  }

  // One paint of the current state: the loop calls it every frame, and the
  // screenshot presets call it after staging a fixed scene.
  drawCurrentFrame() {
    if (!this.match) return;
    const ctx = this.canvas.getContext('2d');
    const human = this.screen === 'play' ? this.getControlled() : null;
    const hasBall = human && this.match.ball.owner === human;
    const goalX = this.match.half === 1 ? PITCH.right : PITCH.left;
    const state = {
      match: this.match, time: this.time, banner: this.banner,
      controlled: human,
      aim: hasBall ? { player: human, goalX, offsetY: this.input.aimY ?? 0 } : null,
    };
    this.renderer.draw(state);
    if (this.match.phase === 'penalties') {
      drawShootout(ctx, this.match, this.time);
    }
  }

  // ---- Screenshot staging (used by ?shot=, see shots.js) --------------------
  stageForShot(name) {
    this.shotMode = name;
    return name;
  }
}
