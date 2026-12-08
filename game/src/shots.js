// Golden Boot Cup: the screenshot scenes behind ?shot=title|match|goal|final.
// Each one plays the real engine forward from kickoff with a fixed seed and a
// simple autopilot (both teams AI — the human input is all zeroes, so the human
// side stands its ground while the AI plays), then freezes a frame that shows
// what a real game looks like. The score and clock of the staged frames are set
// to the values the scene is about, so the cover shows a title screen over a
// live pitch, the match shot shows 2–1 at 67', the goal shot shows the moment
// the net ripples, and the final shot shows the full-time screen.

import { CENTER, GOAL, PITCH, STEP, createMatch, stepMatch } from './engine.js';
import { DIFFICULTIES, TIMES_OF_DAY, WEATHERS, teamById } from './data.js';

const IDLE_INPUT = {
  up: false, down: false, left: false, right: false, sprint: false,
  shoot: false, pass: false, tackle: false, switchPlayer: false, passTo: null,
};

function autopilot(match, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (match.phase === 'fulltime' || match.phase === 'penalties') break;
    stepMatch(match, { ...IDLE_INPUT }, STEP);
  }
}

function baseMatch(app, seed) {
  const home = teamById('mariners');
  const away = teamById('foxes');
  const difficulty = DIFFICULTIES.find((d) => d.id === 'pro');
  const weather = WEATHERS.find((w) => w.id === 'sunny');
  const timeOfDay = TIMES_OF_DAY.find((t) => t.id === 'day');
  const match = createMatch(home, away, {
    mode: 'quick', totalSeconds: 120, difficulty, weather, seed,
  });
  match.timeOfDay = timeOfDay;
  match.weather = weather;
  app.match = match;
  app.homeId = 'mariners';
  app.awayId = 'foxes';
  return match;
}

function stageTitle(app) {
  const match = baseMatch(app, 20261207);
  autopilot(match, 6);
  // A goal already on the board, so the title screen sits over a live match.
  // Clock 32 s of 120 s is 24 game-minutes, matching the commentary line.
  match.score = [1, 0];
  match.clock = 32;
  match.commentaryLine = '24’ — Donovan opens the scoring for the Mariners!';
  app.showScreen('title');
}

function stageMatch(app) {
  const match = baseMatch(app, 77031);
  autopilot(match, 40);
  // 67 minutes, 2–1, ball in play in the attacking third: the cover's rival shot.
  // Clock 89.4 s of 120 s is 67 game-minutes, matching the commentary line.
  match.half = 2;
  match.clock = 89.4;
  match.score = [2, 1];
  match.phase = 'play';
  match.phaseTimer = 0;
  const ball = match.ball;
  ball.owner = null;
  ball.x = 880; ball.y = 380; ball.vx = 260; ball.vy = -60; ball.z = 4; ball.vz = 40;
  match.stats.shots = [9, 6];
  match.stats.onTarget = [5, 3];
  match.stats.passes = [142, 118];
  match.stats.tackles = [11, 14];
  match.stats.fouls = [6, 8];
  match.stats.corners = [4, 2];
  match.stats.possession = [64, 47];
  match.commentaryLine = '67’ — Donovan turns his man on the edge of the box…';
  app.showScreen('play');
}

function stageGoal(app) {
  const match = baseMatch(app, 9911);
  autopilot(match, 18);
  // The net ripples: ball inside the right goal, scorer celebrating, banner up.
  match.half = 2;
  match.clock = 103.2;
  match.score = [2, 1];
  match.phase = 'goal';
  match.phaseTimer = 3;
  const scorer = match.players.find((p) => p.team === 0 && p.def.name === 'Kai Donovan');
  const ball = match.ball;
  ball.owner = null;
  ball.x = PITCH.right - 12; ball.y = CENTER.y + 8; ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  if (scorer) {
    scorer.x = PITCH.right - 130; scorer.y = CENTER.y - 40;
    scorer.celebrateTimer = 2.6;
  }
  for (const p of match.players) {
    if (p.team === 0 && p !== scorer && p.def.pos !== 'GK') p.celebrateTimer = 2.2;
  }
  match.lastEvent = { type: 'goal', team: 0, scorer, goals: 2 };
  match.crowdExcitement = 1;
  app.showBanner('GOAL!', 'Kai Donovan · HAR 2 — 1 EMB');
  app.banner.age = 0.6;
  match.commentaryLine = 'GOAL! Donovan smashes it home for the Mariners! The crowd is on its feet!';
  app.showScreen('play');
}

function stageFinal(app) {
  const match = baseMatch(app, 4242);
  autopilot(match, 30);
  match.half = 2;
  match.clock = 120;
  match.score = [3, 1];
  match.phase = 'fulltime';
  match.winner = 0;
  match.draw = false;
  match.stats.shots = [14, 7];
  match.stats.onTarget = [8, 4];
  match.stats.passes = [211, 167];
  match.stats.tackles = [16, 19];
  match.stats.fouls = [9, 11];
  match.stats.corners = [6, 3];
  match.stats.possession = [96, 71];
  match.commentaryLine = 'Full time! Harbor City Mariners 3 — 1 Ember Town Foxes. What a match!';
  app.newAchievements = [];
  app.unlockAchievement('first-goal');
  app.showFulltime(true);
}

export function stageShot(app, name) {
  if (name === 'match') stageMatch(app);
  else if (name === 'goal') stageGoal(app);
  else if (name === 'final') stageFinal(app);
  else stageTitle(app);
  // Freeze the frame: the staged scene is painted as-is, no loop runs.
  app.time = 12.5;
  app.drawCurrentFrame();
  app.drawCurrentFrame();
  window.__shotReady = true;
}
