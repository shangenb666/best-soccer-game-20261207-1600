// Golden Boot Cup: the match engine. Pure logic, no drawing and no DOM: it steps a
// top-down soccer match in fixed 1/60 s ticks and reports events (goal, save, foul,
// half-time, full-time) for the UI to announce. The same engine drives Quick Match,
// Tournament games and the penalty shootout, and the screenshot presets run it in
// autopilot so the staged frames are real play, not a painting.
//
// Pitch coordinates are the canvas pixels (1280 x 800). The pitch itself sits inside
// the stands: x from 90 to 1190, y from 90 to 710. Home attacks right in the first
// half and left in the second; the engine flips the sign, the renderer never has to.

import { formationSlots, teamRating } from './data.js';

export const STEP = 1 / 60;
export const PITCH = { left: 90, right: 1190, top: 90, bottom: 710 };
export const GOAL = { halfWidth: 62, depth: 26 };
export const CENTER = { x: (PITCH.left + PITCH.right) / 2, y: (PITCH.top + PITCH.bottom) / 2 };

export const EVENTS = {
  NONE: 0, GOAL: 1, SAVE: 2, FOUL: 4, HALFTIME: 8, FULLTIME: 16,
  POST: 32, KICKOFF: 64, SHOOTOUT_END: 128, CORNER: 256,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

function makePlayer(team, def, slot, attackDir) {
  const x = PITCH.left + slot[0] * (PITCH.right - PITCH.left);
  const y = PITCH.top + slot[1] * (PITCH.bottom - PITCH.top);
  return {
    team, def, x, y, vx: 0, vy: 0,
    homeX: x, homeY: y, stamina: 100, speed: 0,
    slideTimer: 0, celebrateTimer: 0, isKeeper: def.pos === 'GK',
    // AI decision pacing: a player only reconsiders shoot/pass every half
    // second or so, so the AI shoots like a player, not a machine gun.
    decideTimer: Math.random() * 0.5, holdTimer: 0,
    // Tackle recovery: a failed tackle attempt costs 1.2 s, so a dribbler
    // who beats one challenge gets away instead of being stripped by the
    // next frame's coin flip.
    tackleCooldown: 0,
    // Kickoff slots are written for a team attacking right; flip for the away side.
    flipX: attackDir < 0 ? PITCH.left + PITCH.right - x : x,
  };
}

export function createMatch(home, away, options = {}) {
  const seed = options.seed ?? Math.floor(Math.random() * 4294967296);
  const random = mulberry32(seed);
  const totalSeconds = options.totalSeconds ?? 120;
  const difficulty = options.difficulty ?? { aiSpeed: 1, aiError: 0.2, gkSkill: 0.75 };
  const weather = options.weather ?? { ballGrip: 1 };
  const match = {
    home, away, random, totalSeconds, difficulty, weather,
    mode: options.mode ?? 'quick',
    teams: [home, away],
    players: [],
    ball: { x: CENTER.x, y: CENTER.y, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0 },
    clock: 0, half: 1, score: [0, 0],
    phase: 'kickoff', phaseTimer: 1.2,
    kickoffTeam: 0,
    stats: {
      possession: [0, 0], shots: [0, 0], onTarget: [0, 0], fouls: [0, 0],
      corners: [0, 0], passes: [0, 0], tackles: [0, 0],
    },
    scorerGoals: new Map(),
    trailingByTwo: [false, false],
    lastEvent: null, lastScorer: null, lastShotOnTarget: false,
    commentary: [],
    shootout: null,
    winner: null, draw: false,
    crowdExcitement: 0.4,
  };
  buildSquads(match);
  resetPositions(match, true);
  return match;
}

function buildSquads(match) {
  match.players = [];
  for (let t = 0; t < 2; t += 1) {
    const team = match.teams[t];
    const attackDir = t === 0 ? 1 : -1;
    const slots = formationSlots(team.formation);
    const defs = team.players;
    // Index 0 is the keeper; the other ten take the formation slots in order.
    match.players.push(makePlayer(t, defs[0], [0.03, 0.5], attackDir));
    for (let i = 1; i < 11; i += 1) {
      match.players.push(makePlayer(t, defs[i], slots[i - 1], attackDir));
    }
  }
}

function resetPositions(match, kickoff) {
  for (const p of match.players) {
    p.x = p.flipX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.slideTimer = 0; p.celebrateTimer = 0;
    if (!kickoff) p.stamina = Math.min(100, p.stamina + 4);
  }
  match.ball.x = CENTER.x; match.ball.y = CENTER.y;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
  match.ball.owner = null;
  match.ball.lastTouch = match.kickoffTeam;
  if (kickoff) {
    // The kickoff taker stands on the ball; the other striker waits just behind.
    const taker = match.players.find((p) => p.team === match.kickoffTeam && p.def.pos === 'ST');
    if (taker) { taker.x = CENTER.x - 14; taker.y = CENTER.y; match.ball.owner = taker; }
  }
  match.phase = 'kickoff';
  match.phaseTimer = 1.0;
}

export function matchMinute(match) {
  const halfLength = match.totalSeconds / 2;
  const inHalf = match.half === 1 ? match.clock : match.clock - halfLength;
  const minute = Math.floor((inHalf / halfLength) * 45) + (match.half === 2 ? 45 : 0);
  return clamp(minute, match.half === 1 ? 0 : 45, match.half === 1 ? 45 : 90);
}

export function controlledPlayer(match) {
  // The human controls the home player nearest the ball (or the ball carrier).
  const ball = match.ball;
  if (ball.owner && ball.owner.team === 0) return ball.owner;
  let best = null; let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== 0 || p.isKeeper) continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ?? match.players[1];
}

function attackDirection(match, team) {
  // Home attacks right in half 1, left in half 2; away the opposite.
  const homeRight = match.half === 1;
  if (team === 0) return homeRight ? 1 : -1;
  return homeRight ? -1 : 1;
}

function goalX(match, team) {
  // The x of the goal `team` is attacking.
  const dir = attackDirection(match, team);
  return dir > 0 ? PITCH.right : PITCH.left;
}

function ownGoalX(match, team) {
  return team === 0 ? PITCH.left : PITCH.right;
}

function movePlayer(match, p, tx, ty, sprint, dt, speedMul = 1) {
  const base = 150 + p.def.pace * 1.15;
  const tired = 0.55 + (p.stamina / 100) * 0.45;
  const speed = base * tired * (sprint && p.stamina > 5 ? 1.35 : 1) * speedMul;
  const dx = tx - p.x; const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx *= 0.8; p.vy *= 0.8; p.speed = 0; return; }
  const ax = (dx / d) * speed * 6 * dt;
  const ay = (dy / d) * speed * 6 * dt;
  p.vx += ax; p.vy += ay;
  const v = Math.hypot(p.vx, p.vy);
  const max = speed;
  if (v > max) { p.vx = (p.vx / v) * max; p.vy = (p.vy / v) * max; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.speed = v;
  p.x = clamp(p.x, PITCH.left - 26, PITCH.right + 26);
  p.y = clamp(p.y, PITCH.top - 26, PITCH.bottom + 26);
  if (sprint && v > 120) p.stamina = Math.max(0, p.stamina - 9 * dt);
  else p.stamina = Math.min(100, p.stamina + 4 * dt);
  if (p.slideTimer > 0) p.slideTimer -= dt;
}

function ballFriction(match, dt) {
  const b = match.ball;
  const grip = match.weather.ballGrip * 0.985;
  b.vx *= Math.pow(grip, dt * 60);
  b.vy *= Math.pow(grip, dt * 60);
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= 900 * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; if (Math.hypot(b.vx, b.vy) > 60) match.lastEvent = { type: 'bounce' }; }
  }
}

function nearestOpponent(match, p, maxDist = 260) {
  let best = null; let bestD = maxDist;
  for (const q of match.players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

function passBall(match, from, targetX, targetY, power = 1) {
  const b = match.ball;
  const d = dist(from.x, from.y, targetX, targetY);
  // Passes are capped so a teammate can always trap them: a pass too hot to
  // trap could fly straight past the receiver and into the goal behind them.
  const speed = clamp(280 + d * 1.1, 300, 560) * power;
  const a = angleTo(from.x, from.y, targetX, targetY);
  b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed;
  b.owner = null; b.lastTouch = from.team;
  match.stats.passes[from.team] += 1;
}

export function doPass(match, from) {
  // Find the teammate most in the direction the carrier faces (or is moving), and
  // weight by how open they are: a marked man is a bad pass.
  const dir = attackDirection(match, from.team);
  let best = null; let bestScore = -Infinity;
  for (const q of match.players) {
    if (q.team !== from.team || q === from || q.isKeeper) continue;
    const ahead = (q.x - from.x) * dir;
    if (ahead < -40) continue;
    const d = dist(from.x, from.y, q.x, q.y);
    const marker = nearestOpponent(match, q, 90);
    const score = ahead * 0.7 - d * 0.25 - (marker ? 60 : 0) + q.def.pass * 0.4;
    if (score > bestScore) { bestScore = score; best = q; }
  }
  if (!best) return false;
  passBall(match, from, best.x, best.y);
  return true;
}

export function doShoot(match, from, aimY = null) {
  const b = match.ball;
  const gx = goalX(match, from.team);
  const gy = aimY ?? CENTER.y + (match.random() - 0.5) * GOAL.halfWidth * 1.4;
  const d = dist(from.x, from.y, gx, gy);
  const power = clamp(520 + (340 - d) * 0.9 + from.def.shoot * 2.2, 480, 850);
  const a = angleTo(from.x, from.y, gx, gy);
  const err = (match.random() - 0.5) * (1.6 - from.def.shoot / 70);
  b.vx = Math.cos(a + err) * power; b.vy = Math.sin(a + err) * power;
  b.vz = 60 + match.random() * 90; b.z = 2;
  b.owner = null; b.lastTouch = from.team;
  match.stats.shots[from.team] += 1;
  const onTarget = Math.abs(gy - CENTER.y) < GOAL.halfWidth;
  if (onTarget) match.stats.onTarget[from.team] += 1;
  match.lastShotOnTarget = onTarget;
  if (d > 300) match.lastEvent = { type: 'longshot', player: from };
  return onTarget;
}

function doSlideTackle(match, from) {
  const b = match.ball;
  if (b.owner && b.owner.team !== from.team && dist(from.x, from.y, b.x, b.y) < 46) {
    // A clean tackle wins the ball; a late one is a foul (and the crowd knows it).
    const clean = match.random() > 0.3;
    if (clean) {
      b.owner = from; b.vx = 0; b.vy = 0;
      match.stats.tackles[from.team] += 1;
      match.lastEvent = { type: 'tackle', player: from };
    } else {
      match.stats.fouls[from.team] += 1;
      match.lastEvent = { type: 'foul', player: b.owner };
      awardFreeKick(match, b.owner.team, b.x, b.y);
    }
    from.slideTimer = 0.9;
    return true;
  }
  from.slideTimer = 0.9;
  return false;
}

function awardFreeKick(match, team, x, y) {
  // Ball to the fouled team's nearest outfield player, play resumes after a beat.
  const b = match.ball;
  b.vx = 0; b.vy = 0;
  let best = null; let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== team || p.isKeeper) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) { best.x = clamp(x, PITCH.left + 20, PITCH.right - 20); best.y = clamp(y, PITCH.top + 20, PITCH.bottom - 20); b.owner = best; }
  match.phase = 'freekick'; match.phaseTimer = 0.9;
}

function goalScored(match, team) {
  match.score[team] += 1;
  const scorer = match.ball.lastTouch === team ? match.lastScorerPlayer : null;
  const goals = (match.scorerGoals.get(scorer?.def.name) ?? 0) + 1;
  if (scorer) match.scorerGoals.set(scorer.def.name, goals);
  match.lastEvent = { type: 'goal', team, scorer, goals };
  match.crowdExcitement = 1;
  match.phase = 'goal'; match.phaseTimer = 3.0;
  for (const p of match.players) {
    if (p.team === team && p.def.pos !== 'GK') p.celebrateTimer = 2.6;
  }
  if (match.mode === 'tournament') match.tournamentGoal = team;
}

function checkGoalAndOut(match) {
  const b = match.ball;
  const inMouth = Math.abs(b.y - CENTER.y) < GOAL.halfWidth;
  // Which team is attacking each goal depends on the half: home attacks right
  // in the first half and left in the second, away the opposite. A ball over
  // the line credits the team attacking that goal — hard-coding it would hand
  // every second-half goal to the wrong side.
  const leftAttacker = attackDirection(match, 0) === -1 ? 0 : 1;
  const rightAttacker = 1 - leftAttacker;
  if (b.x < PITCH.left - 6) {
    if (inMouth && b.z < 40) { goalScored(match, leftAttacker); return EVENTS.GOAL; }
    return ballOutOfPlay(match, 'left');
  }
  if (b.x > PITCH.right + 6) {
    if (inMouth && b.z < 40) { goalScored(match, rightAttacker); return EVENTS.GOAL; }
    return ballOutOfPlay(match, 'right');
  }
  if (b.y < PITCH.top - 4 || b.y > PITCH.bottom + 4) return ballOutOfPlay(match, 'side');
  return EVENTS.NONE;
}

function ballOutOfPlay(match, side) {
  const b = match.ball;
  // The attacker of the goal line the ball crossed depends on the half, as in
  // checkGoalAndOut: home attacks right first, left second.
  const leftAttacker = attackDirection(match, 0) === -1 ? 0 : 1;
  const attacking = side === 'left' ? leftAttacker : side === 'right' ? 1 - leftAttacker : null;
  // Over the goal line, last touched by the attacker: a corner. Otherwise a goal
  // kick to the keeper. Over the touchline: a throw to the other team.
  if (attacking !== null && b.lastTouch === attacking) {
    match.stats.corners[attacking] += 1;
    match.lastEvent = { type: 'corner', team: attacking };
    const cx = side === 'left' ? PITCH.left + 10 : PITCH.right - 10;
    const cy = b.y < CENTER.y ? PITCH.top + 10 : PITCH.bottom - 10;
    placeBallWith(match, attacking, cx, cy);
    return EVENTS.CORNER;
  }
  if (attacking !== null) {
    const defending = 1 - b.lastTouch;
    const keeper = match.players.find((p) => p.team === defending && p.isKeeper);
    b.x = keeper.x + (defending === 0 ? 30 : -30); b.y = CENTER.y;
    b.vx = 0; b.vy = 0; b.owner = keeper;
    return EVENTS.NONE;
  }
  const other = 1 - b.lastTouch;
  const y = clamp(b.y, PITCH.top + 16, PITCH.bottom - 16);
  placeBallWith(match, other, clamp(b.x, PITCH.left + 16, PITCH.right - 16), y);
  return EVENTS.NONE;
}

function placeBallWith(match, team, x, y) {
  const b = match.ball;
  let best = null; let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== team || p.isKeeper) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  b.x = x; b.y = y; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
  if (best) { best.x = clamp(x + (team === 0 ? -24 : 24), PITCH.left, PITCH.right); best.y = y; b.owner = best; }
}

function keeperAI(match, keeper, dt) {
  const b = match.ball;
  // With the ball, the keeper holds it a beat, then distributes upfield —
  // a keeper who stands on the ball forever would stall the whole match.
  if (b.owner === keeper) {
    keeper.holdTimer -= dt;
    if (keeper.holdTimer <= 0) {
      if (!doPass(match, keeper)) {
        passBall(match, keeper, CENTER.x + (keeper.team === 0 ? 260 : -260), CENTER.y, 1);
      }
      keeper.holdTimer = 0.8;
    }
    return EVENTS.NONE;
  }
  const gx = ownGoalX(match, keeper.team);
  const dir = keeper.team === 0 ? 1 : -1;
  // Hold the line a few steps out, shading toward the ball but staying near
  // the middle: a keeper glued to the carrier's height leaves the far post open.
  const homeX = gx + dir * 26;
  const targetY = clamp(CENTER.y + (b.y - CENTER.y) * 0.5, CENTER.y - GOAL.halfWidth - 8, CENTER.y + GOAL.halfWidth + 8);
  // A shot flying at the goal: dive across to cut it off. The ball must be
  // moving toward this goal (left goal: vx < 0; right goal: vx > 0).
  const towardGoal = (gx === PITCH.left && b.vx < 0) || (gx === PITCH.right && b.vx > 0);
  const shotComing = b.owner === null && Math.hypot(b.vx, b.vy) > 420
    && towardGoal && Math.abs(b.x - gx) < 260;
  if (shotComing) {
    // Dive at where the ball will cross the line, not where it is now: the
    // ball moves four times faster than the keeper, so chasing its tail
    // never gets there. A dive is explosive (1.5x), so a well-placed shot
    // still beats them — but a central one does not.
    const t = (gx - b.x) / b.vx;
    const yCross = clamp(b.y + b.vy * t, CENTER.y - GOAL.halfWidth, CENTER.y + GOAL.halfWidth);
    movePlayer(match, keeper, gx + dir * 8, yCross, true, dt, 1.5);
    // A save is the keeper being at the crossing point as the ball arrives,
    // not being within arm's reach of the ball mid-flight: judge it at the
    // line, in the last 70 px, where the dive has had its whole flight to
    // get there. A close ball the keeper is already on top of is a save too.
    const atLine = Math.abs(b.x - gx) < 70 && dist(keeper.x, keeper.y, gx, yCross) < 48;
    const smothered = dist(keeper.x, keeper.y, b.x, b.y) < 34;
    if ((atLine || smothered) && match.random() < match.difficulty.gkSkill) {
      b.vx = -b.vx * 0.35; b.vy = (match.random() - 0.5) * 320; b.vz = 120;
      match.lastEvent = { type: 'save', keeper };
      match.crowdExcitement = Math.max(match.crowdExcitement, 0.7);
      return EVENTS.SAVE;
    }
    return EVENTS.NONE;
  }
  movePlayer(match, keeper, homeX, targetY, false, dt);
  // A loose ball near the keeper is collected, not watched.
  if (b.owner === null && dist(keeper.x, keeper.y, b.x, b.y) < 30) {
    b.owner = keeper; b.vx = 0; b.vy = 0;
    keeper.holdTimer = 0.8;
  }
  return EVENTS.NONE;
}

function aiDecide(match, p, dt) {
  const b = match.ball;
  const myGoal = goalX(match, p.team);
  const dir = attackDirection(match, p.team);
  const diff = match.difficulty;
  if (b.owner === p) {
    // With the ball: drive at goal, shoot in range, pass when closed down.
    // Decisions are paced by decideTimer, so the AI weighs a shot about twice
    // a second instead of re-rolling sixty times a second.
    p.decideTimer -= dt;
    const dGoal = dist(p.x, p.y, myGoal, CENTER.y);
    const presser = nearestOpponent(match, p, 60);
    if (p.decideTimer <= 0) {
      p.decideTimer = 0.4 + match.random() * 0.4;
      // Shoot only from inside 210 px and only sometimes: a striker who
      // shoots the instant they are in range scores far too often, and a
      // pressed striker passes instead of forcing it.
      if (dGoal < 210 && Math.abs(p.y - CENTER.y) < 190 && match.random() < 0.3) {
        doShoot(match, p);
        match.lastScorerPlayer = p;
        return;
      }
      if (presser && match.random() < 0.75) { doPass(match, p); return; }
      if (dGoal > 420 && match.random() < 0.25) { doPass(match, p); return; }
    }
    const targetX = p.x + dir * 120;
    const targetY = clamp(p.y + (CENTER.y - p.y) * 0.12 + (match.random() - 0.5) * 30, PITCH.top + 30, PITCH.bottom - 30);
    // Dribbling with the ball is slower than running without it, so a pressing
    // defender can actually catch the carrier.
    movePlayer(match, p, targetX, targetY, match.random() < 0.3, dt, 0.92);
    return;
  }
  if (b.owner && b.owner.team === p.team) {
    // Teammate has it: hold the shape, pushed up the pitch, and make a run.
    const shift = (b.x - CENTER.x) * 0.28 * dir;
    const runX = clamp(p.homeX + shift + (p.def.pos === 'ST' ? 60 * dir : 0), PITCH.left + 20, PITCH.right - 20);
    movePlayer(match, p, runX, p.homeY, false, dt);
    return;
  }
  // Defending: the closest outfield player presses, the rest drop into shape.
  // The presser runs a touch faster than the carrier, so a chase can end.
  // In the defensive third a second man presses too — one chaser alone
  // watches the carrier dribble past them and shoot.
  const chase = nearestChaser(match, p.team);
  const inDefThird = Math.abs(b.x - ownGoalX(match, p.team)) < 380;
  const second = inDefThird ? secondChaser(match, p.team) : null;
  if ((chase === p || second === p) && b.owner) {
    movePlayer(match, p, b.x, b.y, true, dt, 1.12);
    // One tackle attempt per 1.2 s: a challenge is a lunge, not a lottery
    // re-rolled sixty times a second. A clean tackle wins the ball; a
    // mistimed one lets the carrier go and costs the tackler their run.
    if (dist(p.x, p.y, b.x, b.y) < 26 && p.tackleCooldown <= 0) {
      p.tackleCooldown = 1.2;
      if (match.random() < 0.55) {
        b.owner = p; b.vx = 0; b.vy = 0; b.lastTouch = p.team;
        match.stats.tackles[p.team] += 1;
        match.lastEvent = { type: 'tackle', player: p };
      }
    }
  } else if (b.owner === null) {
    // Loose ball: the nearest player from each side goes for it.
    movePlayer(match, p, b.x, b.y, false, dt);
  } else {
    const shift = (b.x - CENTER.x) * 0.22 * dir;
    movePlayer(match, p, clamp(p.homeX + shift, PITCH.left + 20, PITCH.right - 20), p.homeY, false, dt);
  }
}

function nearestChaser(match, team) {
  let best = null; let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== team || p.isKeeper) continue;
    const d = dist(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function secondChaser(match, team) {
  let best = null; let second = null; let bestD = Infinity; let secondD = Infinity;
  for (const p of match.players) {
    if (p.team !== team || p.isKeeper) continue;
    const d = dist(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bestD) { second = best; secondD = bestD; best = p; bestD = d; }
    else if (d < secondD) { second = p; secondD = d; }
  }
  return second;
}

function tryCollectBall(match) {
  const b = match.ball;
  if (b.owner || b.z > 26) return;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 620) return; // Too hot to trap.
  let best = null; let bestD = 30;
  for (const p of match.players) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) { b.owner = best; b.vx = 0; b.vy = 0; b.lastTouch = best.team; }
}

export function stepMatch(match, input, dt) {
  let events = EVENTS.NONE;
  if (match.phase === 'goal' || match.phase === 'halftime' || match.phase === 'fulltime'
    || match.phase === 'kickoff' || match.phase === 'freekick') {
    match.phaseTimer -= dt;
    if (match.phase === 'goal' && match.phaseTimer <= 0) {
      match.kickoffTeam = 1 - match.lastEvent.team;
      resetPositions(match, true);
      events |= EVENTS.KICKOFF;
    } else if (match.phase === 'halftime' && match.phaseTimer <= 0) {
      match.half = 2; match.kickoffTeam = 1 - match.kickoffTeam;
      resetPositions(match, true);
    } else if (match.phase === 'kickoff' && match.phaseTimer <= 0) {
      match.phase = 'play';
    } else if (match.phase === 'freekick' && match.phaseTimer <= 0) {
      match.phase = 'play';
    }
    if (match.phase !== 'play') return events;
  }
  if (match.phase === 'fulltime' || match.phase === 'penalties') return events;

  match.clock += dt;
  for (const p of match.players) {
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  }
  const b = match.ball;
  if (b.owner !== null) match.stats.possession[b.owner.team] += dt;

  // Human input drives the controlled player; everyone else is AI.
  const human = controlledPlayer(match);
  if (input && human) {
    const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      movePlayer(match, human, human.x + (ix / len) * 120, human.y + (iy / len) * 120, input.sprint, dt);
    } else {
      human.vx *= 0.85; human.vy *= 0.85; human.speed = 0;
      human.stamina = Math.min(100, human.stamina + 5 * dt);
    }
    if (b.owner === human) {
      if (input.shoot) { doShoot(match, human, input.aimY); match.lastScorerPlayer = human; input.shoot = false; }
      else if (input.pass) { doPass(match, human); input.pass = false; }
      else if (input.passTo) { passBall(match, human, input.passTo.x, input.passTo.y, 0.9); input.passTo = null; }
    } else if (input.tackle && human.slideTimer <= 0) {
      // A slide takes 0.9 s to recover from: mashing Z cannot chain tackles.
      doSlideTackle(match, human);
      input.tackle = false;
    }
    if (input.switchPlayer) { input.switchPlayer = false; }
  }

  for (const p of match.players) {
    if (p === human) continue;
    if (p.isKeeper) { events |= keeperAI(match, p, dt); continue; }
    aiDecide(match, p, dt);
  }

  // The ball rides with its owner, a step ahead of their feet.
  if (b.owner) {
    const o = b.owner;
    const moving = Math.hypot(o.vx, o.vy) > 40;
    const a = moving ? Math.atan2(o.vy, o.vx) : angleTo(o.x, o.y, goalX(match, o.team), CENTER.y);
    b.x = o.x + Math.cos(a) * 16;
    b.y = o.y + Math.sin(a) * 16;
    b.z = 0;
  } else {
    ballFriction(match, dt);
    events |= checkGoalAndOut(match);
    if (match.phase === 'goal') return events;
    tryCollectBall(match);
  }

  // A shot that rattles the woodwork: close, but no cigar.
  if (!b.owner && Math.hypot(b.vx, b.vy) > 400) {
    const gx = b.vx > 0 ? PITCH.right : PITCH.left;
    if (Math.abs(b.x - gx) < 14 && Math.abs(Math.abs(b.y - CENTER.y) - GOAL.halfWidth) < 10) {
      b.vx = -b.vx * 0.5; b.vy += (match.random() - 0.5) * 200;
      match.lastEvent = { type: 'post' };
      events |= EVENTS.POST;
    }
  }

  match.crowdExcitement = Math.max(0.3, match.crowdExcitement - dt * 0.05);

  // Half-time and full-time, by the clock.
  const halfLength = match.totalSeconds / 2;
  if (match.half === 1 && match.clock >= halfLength) {
    match.phase = 'halftime'; match.phaseTimer = 4;
    match.lastEvent = { type: 'halftime' };
    events |= EVENTS.HALFTIME;
  } else if (match.half === 2 && match.clock >= match.totalSeconds) {
    return endMatch(match);
  }
  return events;
}

function endMatch(match) {
  match.phase = 'fulltime'; match.phaseTimer = 0;
  match.lastEvent = { type: 'fulltime' };
  if (match.score[0] === match.score[1]) {
    match.draw = true;
    // A drawn knockout game is settled from the spot, there and then.
    if (match.mode === 'tournament') {
      startShootout(match);
      return EVENTS.FULLTIME;
    }
  } else {
    match.winner = match.score[0] > match.score[1] ? 0 : 1;
  }
  return EVENTS.FULLTIME;
}

// ---- Penalty shootout ------------------------------------------------------
// A self-contained mini-game: five rounds, alternating kicks. The shooter picks a
// corner with the arrow keys and shoots with Space; the AI picks a corner at
// random; the keeper dives to a corner. A kick is a goal unless the keeper picks
// the same corner (save) or the shooter misses the target (wide).

export function startShootout(match) {
  match.phase = 'penalties';
  match.shootout = {
    round: 1, turn: 0, // turn 0 = home kicks, 1 = away kicks
    score: [0, 0], kicks: [0, 0],
    state: 'aim', // aim -> ball -> done
    aim: 0, // -1 left, 0 centre, 1 right, from the shooter's view
    keeperDive: 0, timer: 0, result: null, over: false, winner: null,
    log: [],
  };
}

function shootoutKick(match, aim, keeperDive) {
  const s = match.shootout;
  const shooterTeam = s.turn;
  const shooter = match.players.find((p) => p.team === shooterTeam && p.def.pos === 'ST');
  const miss = match.random() < 0.08;
  let result;
  if (miss) result = 'miss';
  else if (keeperDive === aim) result = 'save';
  else result = 'goal';
  s.result = result;
  s.kicks[shooterTeam] += 1;
  if (result === 'goal') s.score[shooterTeam] += 1;
  s.log.push({ team: shooterTeam, aim, keeperDive, result, player: shooter?.def.name ?? 'Striker' });
  s.state = 'ball'; s.timer = 1.4;
  match.lastEvent = { type: 'shootout', team: shooterTeam, result, player: shooter?.def.name };
  return result;
}

export function stepShootout(match, input, dt) {
  const s = match.shootout;
  if (!s || s.over) return EVENTS.NONE;
  if (s.state === 'aim') {
    if (s.turn === 0) {
      // The human shoots: arrows pick a corner, Space takes the kick.
      if (input) {
        if (input.left) s.aim = -1;
        else if (input.right) s.aim = 1;
        else if (input.up || input.down) s.aim = 0;
        if (input.shoot) {
          input.shoot = false;
          s.keeperDive = Math.floor(match.random() * 3) - 1;
          shootoutKick(match, s.aim, s.keeperDive);
        }
      }
    } else {
      // The AI shoots after a short pause; the human keeper dives with the arrows.
      s.timer += dt;
      if (s.timer > 1.1) {
        const aim = Math.floor(match.random() * 3) - 1;
        const dive = input && (input.left ? -1 : input.right ? 1 : 0);
        s.keeperDive = dive;
        shootoutKick(match, aim, dive);
        s.timer = 0;
      }
    }
    return EVENTS.NONE;
  }
  s.timer -= dt;
  if (s.timer > 0) return EVENTS.NONE;
  // Next kick. A shootout ends when the five rounds are done and somebody leads,
  // when the trailing side can no longer catch up, or — in sudden death, after
  // round 5 — as soon as a completed round leaves somebody ahead.
  if (s.turn === 0) { s.turn = 1; }
  else { s.turn = 0; s.round += 1; }
  const lead = s.score[0] - s.score[1];
  const kicksLeft = {
    0: (5 - s.round + 1) + (s.turn === 1 ? 1 : 0),
    1: (5 - s.round + 1),
  };
  const trailingCanCatchUp = lead >= 0
    ? -lead <= Math.max(0, kicksLeft[1])
    : lead <= Math.max(0, kicksLeft[0]);
  let decided = false;
  if (s.round > 5 && s.turn === 0 && lead !== 0) decided = true;
  else if (s.round <= 5 && !trailingCanCatchUp) decided = true;
  if (decided) {
    s.over = true; s.winner = lead > 0 ? 0 : 1;
    match.winner = s.winner; match.draw = false;
    return EVENTS.SHOOTOUT_END;
  }
  s.state = 'aim'; s.aim = 0; s.timer = 0; s.result = null;
  return EVENTS.NONE;
}

export function teamRatingFor(match, teamIndex) {
  return teamRating(match.teams[teamIndex]);
}
