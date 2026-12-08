// Golden Boot Cup: everything the eye sees on the pitch, drawn on one canvas.
// The pitch, the stands and the crowd, the goals, the players and the ball, the
// scoreboard and clock, the stamina bar, the commentary ticker, the goal banner,
// rain and snow, and the penalty shootout scene. Menus and end screens are DOM
// overlays (ui.js); this file only ever paints the match itself, so a screenshot
// of a live match is one canvas, drawn by the game's own code.

import { CENTER, GOAL, PITCH } from './engine.js';
import { matchMinute } from './engine.js';

const W = 1280; const H = 800;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);
  const rain = Array.from({ length: 90 }, (_, i) => ({ x: (i * 137) % W, y: (i * 89) % H, s: 6 + (i % 5) }));
  const snow = Array.from({ length: 70 }, (_, i) => ({ x: (i * 173) % W, y: (i * 113) % H, s: 2 + (i % 3), w: i % 7 }));
  const crowd = buildCrowd();
  return { draw(state) { drawFrame(ctx, state, rain, snow, crowd); } };
}

function buildCrowd() {
  // The stands are a fixed crowd of dots; each has a colour, a seat and a phase,
  // so the renderer can make them bounce when the excitement rises.
  const dots = [];
  const palette = ['#e63946', '#f4d35e', '#2a9d8f', '#e07a5f', '#f8f9fa', '#4361ee', '#ff8fa3'];
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let side = 0; side < 4; side += 1) {
    const count = side < 2 ? 260 : 180;
    for (let i = 0; i < count; i += 1) {
      const t = rnd();
      let x; let y;
      if (side === 0) { x = PITCH.left + t * (PITCH.right - PITCH.left); y = 18 + rnd() * 52; }
      else if (side === 1) { x = PITCH.left + t * (PITCH.right - PITCH.left); y = H - 70 + rnd() * 52; }
      else if (side === 2) { x = 14 + rnd() * 52; y = PITCH.top + t * (PITCH.bottom - PITCH.top); }
      else { x = W - 66 + rnd() * 52; y = PITCH.top + t * (PITCH.bottom - PITCH.top); }
      dots.push({ x, y, color: palette[Math.floor(rnd() * palette.length)], phase: rnd() * Math.PI * 2 });
    }
  }
  return dots;
}

function drawFrame(ctx, state, rain, snow, crowd) {
  const { match, time, banner, controlled, aim } = state;
  const weather = match.weather ?? { sky: '#7ec8f7', light: 1 };
  const tod = match.timeOfDay ?? { tint: 'rgba(255,244,200,0.05)' };
  // Sky and stands.
  ctx.fillStyle = weather.sky;
  ctx.fillRect(0, 0, W, H);
  drawStands(ctx, crowd, match.crowdExcitement, time);
  drawPitch(ctx, weather);
  drawGoals(ctx);
  drawPlayers(ctx, match, controlled, time);
  drawBall(ctx, match, time);
  drawScoreboard(ctx, match);
  drawStaminaBar(ctx, match, controlled);
  drawCommentary(ctx, match);
  drawControlsHint(ctx, match);
  if (match.weather?.rain === 1) drawRain(ctx, rain, time);
  if (match.weather?.rain === 2) drawSnow(ctx, snow, time);
  if (aim) drawAimArrow(ctx, match, aim);
  if (banner) drawBanner(ctx, banner, time);
  // Time-of-day tint last, so dusk and night fall over the whole scene.
  ctx.fillStyle = tod.tint;
  ctx.fillRect(0, 0, W, H);
}

function drawStands(ctx, crowd, excitement, time) {
  ctx.fillStyle = '#24344d';
  ctx.fillRect(0, 0, W, 86);
  ctx.fillRect(0, H - 86, W, 86);
  ctx.fillRect(0, 0, 86, H);
  ctx.fillRect(W - 86, 0, 86, H);
  // Advertising boards between the stands and the pitch.
  const boards = ['GOLDEN BOOT CUP', 'PIXEL PITCH COLA', 'MAKE.FUN', 'BOOTS & CO', 'THE DOCKYARD', 'GOAL!'];
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 6; i += 1) {
    const x = 140 + i * 170;
    ctx.fillStyle = i % 2 ? '#f8f9fa' : '#ffd23f';
    ctx.fillRect(x, 74, 150, 14);
    ctx.fillStyle = '#14213d';
    ctx.fillText(boards[i], x + 75, 85);
    ctx.fillStyle = i % 2 ? '#ffd23f' : '#f8f9fa';
    ctx.fillRect(x, H - 88, 150, 14);
    ctx.fillStyle = '#14213d';
    ctx.fillText(boards[i], x + 75, H - 77);
  }
  const bounce = excitement * 5;
  for (const dot of crowd) {
    const y = dot.y + Math.sin(time * 6 + dot.phase) * bounce * 0.4;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx, weather) {
  // Mown stripes, lighter and darker green, then the white lines.
  const stripeW = (PITCH.right - PITCH.left) / 12;
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i % 2 ? '#2f9e44' : '#37b24d';
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.top);
  ctx.lineTo(CENTER.x, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x, x + dir * 150), CENTER.y - 165, 150, 330);
    ctx.strokeRect(Math.min(x, x + dir * 62), CENTER.y - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(x + dir * 108, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [[PITCH.left, PITCH.top], [PITCH.right, PITCH.top], [PITCH.left, PITCH.bottom], [PITCH.right, PITCH.bottom]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (weather.light < 1) {
    ctx.fillStyle = `rgba(10,20,50,${(1 - weather.light) * 0.35})`;
    ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? -1 : 1;
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(x + (dir < 0 ? -GOAL.depth : 0), CENTER.y - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + (dir < 0 ? -GOAL.depth : 0), CENTER.y - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    // Netting: a light cross-hatch so the goal reads as a goal, not a white box.
    ctx.strokeStyle = 'rgba(120,130,150,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      const gy = CENTER.y - GOAL.halfWidth + (i * GOAL.halfWidth * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + dir * GOAL.depth, gy);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i += 1) {
      const gx = x + dir * (i * GOAL.depth) / 3;
      ctx.beginPath();
      ctx.moveTo(gx, CENTER.y - GOAL.halfWidth);
      ctx.lineTo(gx, CENTER.y + GOAL.halfWidth);
      ctx.stroke();
    }
  }
}

function drawPlayers(ctx, match, controlled, time) {
  for (const p of match.players) {
    const team = match.teams[p.team];
    const celebrating = p.celebrateTimer > 0;
    const bob = celebrating ? Math.abs(Math.sin(time * 9 + p.def.no)) * 8 : Math.sin(time * 8 + p.x * 0.05) * (p.speed > 60 ? 2 : 0);
    const x = p.x; const y = p.y - bob;
    // Shadow on the grass.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 12, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sliding tackle: the player lies flat and stretches.
    if (p.slideTimer > 0) {
      ctx.fillStyle = team.primary;
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = team.primary;
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = team.trim;
      ctx.stroke();
    }
    // Head: skin tone, hair in the team's secondary colour.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x, y - 9, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.secondary;
    ctx.beginPath();
    ctx.arc(x, y - 12, 6.5, Math.PI, 0);
    ctx.fill();
    // Shirt number, so the roster on the title screen matches the pitch.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(p.def.no), x, y + 4);
    // Star players get a gold ring; the controlled player gets a bright marker.
    if (p.def.star) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p === controlled) {
      ctx.strokeStyle = '#ffe66d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffe66d';
      ctx.beginPath();
      ctx.moveTo(x, y - 30);
      ctx.lineTo(x - 7, y - 40);
      ctx.lineTo(x + 7, y - 40);
      ctx.closePath();
      ctx.fill();
    }
    // A tired player shows a small stamina puff above their head.
    if (p.stamina < 30 && p.speed > 40) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('…', x, y - 34);
    }
  }
}

function drawBall(ctx, match, time) {
  const b = match.ball;
  const shadowScale = Math.max(0.4, 1 - b.z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 6, 9 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const y = b.y - b.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(b.x, y, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Motion trail on a hard shot, so a fast ball reads as fast.
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x, y);
    ctx.lineTo(b.x - (b.vx / speed) * 34, y - (b.vy / speed) * 34);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, match) {
  const home = match.teams[0]; const away = match.teams[1];
  const minute = matchMinute(match);
  const halfLabel = match.half === 1 ? '1st HALF' : match.phase === 'penalties' ? 'PENALTIES' : '2nd HALF';
  const w = 420; const x = CENTER.x - w / 2; const y = 8;
  ctx.fillStyle = 'rgba(10,18,36,0.88)';
  roundRect(ctx, x, y, w, 46, 9);
  ctx.fill();
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${home.short}  ${match.score[0]}`, x + 92, y + 31);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('—', x + 170, y + 31);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${match.score[1]}  ${away.short}`, x + 248, y + 31);
  ctx.fillStyle = '#9fb3d1';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${minute}'`, x + 330, y + 30);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(halfLabel, x + 382, y + 30);
  // Possession bar under the score: the split of the ball's time so far. The
  // bar alone shows it; no text, so nothing collides with the pill below.
  const poss = match.stats.possession;
  const total = poss[0] + poss[1];
  const share = total > 0 ? poss[0] / total : 0.5;
  ctx.fillStyle = home.primary;
  ctx.fillRect(x + 20, y + 50, (w - 40) * share, 5);
  ctx.fillStyle = away.primary;
  ctx.fillRect(x + 20 + (w - 40) * share, y + 50, (w - 40) * (1 - share), 5);
  // Mode and ground, small, under the possession bar.
  ctx.fillStyle = 'rgba(10,18,36,0.7)';
  roundRect(ctx, x + 60, y + 60, w - 120, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#dbe7ff';
  ctx.font = '12px system-ui, sans-serif';
  const modeLabel = match.mode === 'tournament' ? 'Tournament' : match.mode === 'shootout' ? 'Penalty Shootout' : 'Quick Match';
  ctx.fillText(`${modeLabel} · ${home.ground} · ${match.weather?.label ?? ''}`, CENTER.x, y + 74);
}

function drawStaminaBar(ctx, match, controlled) {
  if (!controlled || match.phase === 'penalties') return;
  const x = 24; const y = H - 78;
  ctx.fillStyle = 'rgba(10,18,36,0.8)';
  roundRect(ctx, x, y, 220, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${controlled.def.name}  #${controlled.def.no} · ${controlled.def.pos}`, x + 12, y + 17);
  ctx.fillStyle = '#24344d';
  ctx.fillRect(x + 12, y + 26, 150, 8);
  ctx.fillStyle = controlled.stamina > 50 ? '#51cf66' : controlled.stamina > 25 ? '#ffd43b' : '#ff6b6b';
  ctx.fillRect(x + 12, y + 26, 150 * (controlled.stamina / 100), 8);
  ctx.fillStyle = '#9fb3d1';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('STAMINA', x + 168, y + 34);
}

function drawCommentary(ctx, match) {
  const line = match.commentaryLine || '';
  if (!line) return;
  // The ticker ends at x=880 so it never runs under the controls hint at 900.
  ctx.fillStyle = 'rgba(10,18,36,0.82)';
  roundRect(ctx, 280, H - 40, 600, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'italic 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line, 580, H - 19);
}

function drawControlsHint(ctx, match) {
  if (match.phase === 'penalties') return;
  ctx.fillStyle = 'rgba(10,18,36,0.6)';
  roundRect(ctx, W - 380, H - 40, 356, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#dbe7ff';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Arrows/WASD move · Shift sprint · Space shoot · X pass · Z tackle', W - 202, H - 20);
}

function drawAimArrow(ctx, match, aim) {
  // While the human holds Space, a short arrow shows where the shot is going.
  const human = aim.player;
  const gx = aim.goalX;
  const a = Math.atan2(CENTER.y + aim.offsetY - human.y, gx - human.x);
  ctx.strokeStyle = 'rgba(255,230,109,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(human.x, human.y);
  ctx.lineTo(human.x + Math.cos(a) * 70, human.y + Math.sin(a) * 70);
  ctx.stroke();
}

function drawBanner(ctx, banner, time) {
  const pop = banner.age < 0.25 ? banner.age / 0.25 : 1;
  const alpha = banner.age > 2.4 ? Math.max(0, 1 - (banner.age - 2.4) / 0.6) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(CENTER.x, 300);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(10,18,36,0.85)';
  roundRect(ctx, -260, -52, 520, 104, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -52, 520, 104, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, 0, 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(banner.sub || '', 0, 38);
  ctx.restore();
}

function drawRain(ctx, rain, time) {
  ctx.strokeStyle = 'rgba(200,220,255,0.5)';
  ctx.lineWidth = 1.5;
  for (const drop of rain) {
    const y = (drop.y + time * drop.s * 60) % H;
    ctx.beginPath();
    ctx.moveTo(drop.x, y);
    ctx.lineTo(drop.x - 4, y + 14);
    ctx.stroke();
  }
}

function drawSnow(ctx, snow, time) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const flake of snow) {
    const y = (flake.y + time * flake.s * 22) % H;
    const x = flake.x + Math.sin(time + flake.w) * 12;
    ctx.beginPath();
    ctx.arc(x, y, flake.s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The shootout close-up: a big goal, the shooter on the spot, the keeper on the
// line, and the three corners the player picks between. Drawn over the pitch.
export function drawShootout(ctx, match, time) {
  const s = match.shootout;
  const gx = PITCH.right;
  const spotX = PITCH.right - 190;
  ctx.fillStyle = 'rgba(10,18,36,0.55)';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // The goal, bigger than life for the shootout.
  ctx.fillStyle = '#e9ecef';
  ctx.fillRect(gx - 8, CENTER.y - 130, 16, 260);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(gx - 8, CENTER.y - 130, 16, 260);
  // The three corners, labelled so the player knows what the arrows pick.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const corners = [[-1, '◀ LEFT'], [0, '▲ CENTRE'], [1, 'RIGHT ▶']];
  for (const [aim, label] of corners) {
    const cy = CENTER.y + aim * 95;
    const active = s && s.aim === aim && s.state === 'aim';
    ctx.fillStyle = active ? '#ffd23f' : 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(gx - 40, cy, active ? 26 : 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14213d';
    ctx.fillText(label, gx - 40, cy + 44);
  }
  // The shooter on the spot and the keeper on the line.
  const shooterTeam = s ? s.turn : 0;
  const shooterColor = match.teams[shooterTeam].primary;
  ctx.fillStyle = shooterColor;
  ctx.beginPath();
  ctx.arc(spotX, CENTER.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('9', spotX, CENTER.y + 4);
  const keeperColor = match.teams[1 - shooterTeam].primary;
  const dive = s && s.state === 'ball' ? s.keeperDive : 0;
  const kx = gx - 30 - (s && s.state === 'ball' ? 40 : 0);
  const ky = CENTER.y + dive * 70;
  ctx.fillStyle = keeperColor;
  ctx.beginPath();
  ctx.arc(kx, ky, 15, 0, Math.PI * 2);
  ctx.fill();
  // The ball: on the spot while aiming, flying at the corner once kicked.
  let bx = spotX + 22; let by = CENTER.y;
  if (s && s.state === 'ball') {
    const t = Math.min(1, 1 - s.timer / 1.4);
    bx = spotX + 22 + (gx - 50 - spotX - 22) * t;
    by = CENTER.y + s.aim * 95 * t;
    if (s.result === 'save') { bx = gx - 60 - 30 * t; by = CENTER.y + s.keeperDive * 70; }
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(bx, by, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // The shootout score, big, above the goal.
  if (s) {
    ctx.fillStyle = 'rgba(10,18,36,0.88)';
    roundRect(ctx, CENTER.x - 200, 90, 400, 74, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`${match.teams[0].short} ${s.score[0]} — ${s.score[1]} ${match.teams[1].short}`, CENTER.x, 128);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 14px system-ui, sans-serif';
    const turnLabel = s.over ? 'SHOOTOUT OVER' : s.turn === 0 ? `ROUND ${s.round} · YOUR KICK` : `ROUND ${s.round} · THEIR KICK`;
    ctx.fillText(turnLabel, CENTER.x, 152);
    if (s.result) {
      ctx.fillStyle = s.result === 'goal' ? '#51cf66' : s.result === 'save' ? '#ff6b6b' : '#ffd43b';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(s.result === 'goal' ? 'GOAL!' : s.result === 'save' ? 'SAVED!' : 'WIDE!', CENTER.x, 200);
    }
  }
}
