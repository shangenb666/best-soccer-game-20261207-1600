// Golden Boot Cup: the data behind the game. Eight original clubs, each with its own
// colours, formation, home ground, weather it likes, and eleven named players with real
// ratings. No real club, player or league is used anywhere: every name here is invented
// for this game. The commentary lines, achievements and weather/time-of-day variants
// live here too, so the rest of the game only ever reads tables, never hard-coded text.

export const PITCH = { width: 1280, height: 800 };
export const MATCH_LENGTHS = [
  { id: 'blitz', label: 'Blitz · 60 sec', seconds: 60 },
  { id: 'classic', label: 'Classic · 2 min', seconds: 120 },
  { id: 'full', label: 'Full · 3 min', seconds: 180 },
];
export const DIFFICULTIES = [
  { id: 'amateur', label: 'Amateur', aiSpeed: 0.82, aiError: 0.34, gkSkill: 0.55 },
  { id: 'pro', label: 'Pro', aiSpeed: 1.0, aiError: 0.2, gkSkill: 0.75 },
  { id: 'world', label: 'World Class', aiSpeed: 1.14, aiError: 0.1, gkSkill: 0.9 },
];
export const WEATHERS = [
  { id: 'sunny', label: 'Sunny afternoon', sky: '#7ec8f7', light: 1.0, ballGrip: 1.0, rain: 0 },
  { id: 'rain', label: 'Rainy night', sky: '#2c3e57', light: 0.82, ballGrip: 0.92, rain: 1 },
  { id: 'snow', label: 'Snowy evening', sky: '#aebfd4', light: 0.9, ballGrip: 0.88, rain: 2 },
  { id: 'dusk', label: 'Floodlit dusk', sky: '#3a2f5e', light: 0.95, ballGrip: 1.0, rain: 0 },
];
export const TIMES_OF_DAY = [
  { id: 'day', label: 'Day', tint: 'rgba(255,244,200,0.05)' },
  { id: 'dusk', label: 'Dusk', tint: 'rgba(120,80,180,0.10)' },
  { id: 'night', label: 'Night', tint: 'rgba(20,30,90,0.16)' },
];

// A player: name, shirt number, position, and four ratings out of 99. Formations are
// given as rows of x positions (0 = own goal line, 1 = opponent goal line) so the engine
// can place any formation on the pitch without a per-team special case.
export const TEAMS = [
  {
    id: 'mariners', name: 'Harbor City Mariners', short: 'HAR', city: 'Harbor City',
    primary: '#1e5fd6', secondary: '#ffffff', trim: '#ffd23f', ground: 'The Dockyard',
    formation: '4-4-2', style: 'Patient build-up, crosses from the wings',
    players: [
      { name: 'Tomas Rook', no: 1, pos: 'GK', pace: 62, shoot: 30, pass: 55, stamina: 78 },
      { name: 'Finn Calloway', no: 2, pos: 'RB', pace: 84, shoot: 58, pass: 76, stamina: 88 },
      { name: 'Dario Venn', no: 4, pos: 'CB', pace: 71, shoot: 52, pass: 68, stamina: 84 },
      { name: 'Milo Ashford', no: 5, pos: 'CB', pace: 69, shoot: 49, pass: 64, stamina: 86 },
      { name: 'Jude Parrish', no: 3, pos: 'LB', pace: 83, shoot: 55, pass: 74, stamina: 87 },
      { name: 'Rory Hale', no: 7, pos: 'RM', pace: 89, shoot: 74, pass: 78, stamina: 82 },
      { name: 'Silas Marsh', no: 8, pos: 'CM', pace: 76, shoot: 70, pass: 86, stamina: 90 },
      { name: 'Owen Kett', no: 6, pos: 'CM', pace: 74, shoot: 66, pass: 84, stamina: 91 },
      { name: 'Theo Lindqvist', no: 11, pos: 'LM', pace: 88, shoot: 72, pass: 79, stamina: 83 },
      { name: 'Kai Donovan', no: 9, pos: 'ST', pace: 91, shoot: 93, pass: 68, stamina: 80, star: true },
      { name: 'Ezra Boone', no: 10, pos: 'ST', pace: 86, shoot: 88, pass: 72, stamina: 79, star: true },
    ],
  },
  {
    id: 'foxes', name: 'Ember Town Foxes', short: 'EMB', city: 'Ember Town',
    primary: '#d63a1e', secondary: '#ff8c42', trim: '#ffffff', ground: 'The Burrow',
    formation: '4-3-3', style: 'High press, fast counters down the middle',
    players: [
      { name: 'Wren Talbot', no: 1, pos: 'GK', pace: 60, shoot: 28, pass: 58, stamina: 80 },
      { name: 'Cole Brant', no: 2, pos: 'RB', pace: 85, shoot: 60, pass: 72, stamina: 86 },
      { name: 'Hugo Slade', no: 4, pos: 'CB', pace: 73, shoot: 55, pass: 66, stamina: 85 },
      { name: 'Amos Greer', no: 5, pos: 'CB', pace: 70, shoot: 50, pass: 62, stamina: 87 },
      { name: 'Kit Marlowe', no: 3, pos: 'LB', pace: 86, shoot: 57, pass: 75, stamina: 88 },
      { name: 'Nash Vickers', no: 6, pos: 'CDM', pace: 78, shoot: 64, pass: 82, stamina: 92 },
      { name: 'Pip Okafor', no: 8, pos: 'CM', pace: 82, shoot: 71, pass: 85, stamina: 89 },
      { name: 'Jasper Quinn', no: 10, pos: 'CAM', pace: 84, shoot: 82, pass: 88, stamina: 84, star: true },
      { name: 'Rex Faraday', no: 7, pos: 'RW', pace: 93, shoot: 85, pass: 74, stamina: 81, star: true },
      { name: 'Leo Ashby', no: 9, pos: 'ST', pace: 90, shoot: 91, pass: 66, stamina: 78, star: true },
      { name: 'Sam Whitlock', no: 11, pos: 'LW', pace: 92, shoot: 83, pass: 76, stamina: 82 },
    ],
  },
  {
    id: 'falcons', name: 'Northgate Falcons', short: 'NOR', city: 'Northgate',
    primary: '#1f7a3a', secondary: '#d8f3dc', trim: '#ffd23f', ground: 'The Eyrie',
    formation: '3-5-2', style: 'Wing-backs flying, midfield overload',
    players: [
      { name: 'Bram Haldane', no: 1, pos: 'GK', pace: 61, shoot: 31, pass: 57, stamina: 79 },
      { name: 'Tor Sten', no: 3, pos: 'CB', pace: 72, shoot: 54, pass: 67, stamina: 86 },
      { name: 'Ivo Kessler', no: 4, pos: 'CB', pace: 74, shoot: 56, pass: 65, stamina: 88 },
      { name: 'Noor Haddad', no: 5, pos: 'CB', pace: 71, shoot: 51, pass: 69, stamina: 85 },
      { name: 'Felix Arroyo', no: 2, pos: 'RWB', pace: 90, shoot: 68, pass: 80, stamina: 90 },
      { name: 'Casper Lund', no: 7, pos: 'LWB', pace: 89, shoot: 66, pass: 79, stamina: 90 },
      { name: 'Mads Eriksen', no: 6, pos: 'CM', pace: 77, shoot: 68, pass: 87, stamina: 91 },
      { name: 'Otto Brandt', no: 8, pos: 'CM', pace: 75, shoot: 70, pass: 85, stamina: 90 },
      { name: 'Sana Iqbal', no: 10, pos: 'CAM', pace: 85, shoot: 84, pass: 89, stamina: 83, star: true },
      { name: 'Viktor Hale', no: 9, pos: 'ST', pace: 88, shoot: 90, pass: 67, stamina: 79, star: true },
      { name: 'Dante Moretti', no: 11, pos: 'ST', pace: 87, shoot: 87, pass: 70, stamina: 80 },
    ],
  },
  {
    id: 'oaks', name: 'Royal Oaks', short: 'RYL', city: 'Oakhaven',
    primary: '#5b2d8e', secondary: '#f4c542', trim: '#ffffff', ground: 'The Grove',
    formation: '4-2-3-1', style: 'Possession football, patient and precise',
    players: [
      { name: 'Aldous Crane', no: 1, pos: 'GK', pace: 59, shoot: 29, pass: 60, stamina: 81 },
      { name: 'Percy Wren', no: 2, pos: 'RB', pace: 82, shoot: 57, pass: 77, stamina: 87 },
      { name: 'Edmund Vale', no: 4, pos: 'CB', pace: 70, shoot: 53, pass: 70, stamina: 86 },
      { name: 'Rowan Beck', no: 5, pos: 'CB', pace: 72, shoot: 52, pass: 68, stamina: 85 },
      { name: 'Hugh Pemberton', no: 3, pos: 'LB', pace: 81, shoot: 56, pass: 76, stamina: 88 },
      { name: 'Cyril Moss', no: 6, pos: 'CDM', pace: 73, shoot: 62, pass: 86, stamina: 93 },
      { name: 'Felix Hartley', no: 8, pos: 'CDM', pace: 75, shoot: 65, pass: 84, stamina: 92 },
      { name: 'Ambrose Pike', no: 7, pos: 'RW', pace: 88, shoot: 80, pass: 78, stamina: 82 },
      { name: 'Julian Frost', no: 10, pos: 'CAM', pace: 83, shoot: 86, pass: 92, stamina: 84, star: true },
      { name: 'Sebastian Lowe', no: 11, pos: 'LW', pace: 89, shoot: 82, pass: 79, stamina: 83 },
      { name: 'Nathaniel Cross', no: 9, pos: 'ST', pace: 87, shoot: 92, pass: 70, stamina: 79, star: true },
    ],
  },
  {
    id: 'sharks', name: 'Coral Bay Sharks', short: 'COR', city: 'Coral Bay',
    primary: '#0e7c7b', secondary: '#a8e6cf', trim: '#ff6b6b', ground: 'The Reef',
    formation: '4-4-2', style: 'Direct football, long balls to the big men',
    players: [
      { name: 'Marlin Voss', no: 1, pos: 'GK', pace: 63, shoot: 32, pass: 56, stamina: 80 },
      { name: 'Dylan Shore', no: 2, pos: 'RB', pace: 84, shoot: 59, pass: 73, stamina: 87 },
      { name: 'Reef Callum', no: 4, pos: 'CB', pace: 75, shoot: 58, pass: 64, stamina: 87 },
      { name: 'Tide Lawson', no: 5, pos: 'CB', pace: 72, shoot: 54, pass: 63, stamina: 88 },
      { name: 'Kai Merriweather', no: 3, pos: 'LB', pace: 85, shoot: 58, pass: 74, stamina: 86 },
      { name: 'Coral Finch', no: 7, pos: 'RM', pace: 90, shoot: 73, pass: 77, stamina: 83 },
      { name: 'Bay Archer', no: 8, pos: 'CM', pace: 77, shoot: 69, pass: 85, stamina: 90 },
      { name: 'Sandy Cole', no: 6, pos: 'CM', pace: 76, shoot: 67, pass: 83, stamina: 91 },
      { name: 'Pearl Anand', no: 11, pos: 'LM', pace: 89, shoot: 75, pass: 78, stamina: 84 },
      { name: 'Finn Barracuda', no: 9, pos: 'ST', pace: 89, shoot: 90, pass: 68, stamina: 80, star: true },
      { name: 'Maxwell Tide', no: 10, pos: 'ST', pace: 86, shoot: 89, pass: 71, stamina: 79, star: true },
    ],
  },
  {
    id: 'ironworks', name: 'Ironworks United', short: 'IRN', city: 'Ironworks',
    primary: '#3a3f44', secondary: '#ff5a1f', trim: '#ffffff', ground: 'The Foundry',
    formation: '5-3-2', style: 'Five at the back, hit them on the break',
    players: [
      { name: 'Anvil Petrov', no: 1, pos: 'GK', pace: 60, shoot: 30, pass: 55, stamina: 82 },
      { name: 'Gus Hammer', no: 2, pos: 'RWB', pace: 86, shoot: 62, pass: 74, stamina: 89 },
      { name: 'Brick Mallory', no: 3, pos: 'CB', pace: 68, shoot: 50, pass: 62, stamina: 88 },
      { name: 'Steel Kowalski', no: 4, pos: 'CB', pace: 70, shoot: 53, pass: 63, stamina: 89 },
      { name: 'Forge Novak', no: 5, pos: 'CB', pace: 69, shoot: 51, pass: 64, stamina: 88 },
      { name: 'Rusty Doyle', no: 6, pos: 'LWB', pace: 85, shoot: 60, pass: 73, stamina: 90 },
      { name: 'Coal Baxter', no: 7, pos: 'CM', pace: 76, shoot: 68, pass: 83, stamina: 92 },
      { name: 'Ember Stone', no: 8, pos: 'CM', pace: 78, shoot: 70, pass: 84, stamina: 91 },
      { name: 'Slag Moreno', no: 10, pos: 'CAM', pace: 82, shoot: 81, pass: 86, stamina: 83, star: true },
      { name: 'Hammer Osei', no: 9, pos: 'ST', pace: 88, shoot: 89, pass: 67, stamina: 80, star: true },
      { name: 'Iron Iversen', no: 11, pos: 'ST', pace: 87, shoot: 86, pass: 69, stamina: 81 },
    ],
  },
  {
    id: 'rovers', name: 'Sunset Rovers', short: 'SUN', city: 'Sunset Bay',
    primary: '#e8590c', secondary: '#ffd8a8', trim: '#7b2fbe', ground: 'The Boardwalk',
    formation: '4-3-3', style: 'Samba flair, dribble first, ask later',
    players: [
      { name: 'Sol Marino', no: 1, pos: 'GK', pace: 62, shoot: 33, pass: 59, stamina: 79 },
      { name: 'Rio Delgado', no: 2, pos: 'RB', pace: 87, shoot: 63, pass: 76, stamina: 87 },
      { name: 'Marco Silva', no: 4, pos: 'CB', pace: 73, shoot: 56, pass: 69, stamina: 85 },
      { name: 'Paulo Reyes', no: 5, pos: 'CB', pace: 71, shoot: 54, pass: 66, stamina: 86 },
      { name: 'Luz Ferreira', no: 3, pos: 'LB', pace: 88, shoot: 61, pass: 77, stamina: 88 },
      { name: 'Diego Costa', no: 6, pos: 'CDM', pace: 79, shoot: 66, pass: 85, stamina: 91 },
      { name: 'Nico Almeida', no: 8, pos: 'CM', pace: 83, shoot: 72, pass: 87, stamina: 89 },
      { name: 'Rafael Duarte', no: 10, pos: 'CAM', pace: 86, shoot: 85, pass: 90, stamina: 84, star: true },
      { name: 'Caio Santos', no: 7, pos: 'RW', pace: 94, shoot: 86, pass: 75, stamina: 82, star: true },
      { name: 'Gabriel Rocha', no: 9, pos: 'ST', pace: 91, shoot: 92, pass: 68, stamina: 79, star: true },
      { name: 'Lucas Prado', no: 11, pos: 'LW', pace: 93, shoot: 84, pass: 77, stamina: 83 },
    ],
  },
  {
    id: 'wolves', name: 'Glacier Wolves', short: 'GLA', city: 'Glacier Falls',
    primary: '#5a7d9a', secondary: '#eef6fb', trim: '#1b3a4b', ground: 'The Den',
    formation: '4-4-2', style: 'Relentless running, press all ninety minutes',
    players: [
      { name: 'Frost Aalto', no: 1, pos: 'GK', pace: 61, shoot: 30, pass: 57, stamina: 81 },
      { name: 'Bjorn Halvorsen', no: 2, pos: 'RB', pace: 85, shoot: 59, pass: 75, stamina: 89 },
      { name: 'Erik Sorensen', no: 4, pos: 'CB', pace: 72, shoot: 54, pass: 66, stamina: 87 },
      { name: 'Lars Nygaard', no: 5, pos: 'CB', pace: 71, shoot: 52, pass: 65, stamina: 88 },
      { name: 'Sven Lindgren', no: 3, pos: 'LB', pace: 86, shoot: 58, pass: 76, stamina: 89 },
      { name: 'Anya Volkov', no: 7, pos: 'RM', pace: 90, shoot: 74, pass: 78, stamina: 88 },
      { name: 'Ivan Petrov', no: 8, pos: 'CM', pace: 77, shoot: 69, pass: 85, stamina: 93 },
      { name: 'Oleg Sokolov', no: 6, pos: 'CM', pace: 76, shoot: 67, pass: 84, stamina: 94 },
      { name: 'Mila Novak', no: 11, pos: 'LM', pace: 89, shoot: 73, pass: 79, stamina: 88 },
      { name: 'Anders Falk', no: 9, pos: 'ST', pace: 90, shoot: 91, pass: 69, stamina: 81, star: true },
      { name: 'Nikolai Berg', no: 10, pos: 'ST', pace: 88, shoot: 88, pass: 71, stamina: 80, star: true },
    ],
  },
];

export function teamById(id) {
  return TEAMS.find((t) => t.id === id) ?? TEAMS[0];
}
export function teamRating(team) {
  const stars = team.players.filter((p) => p.star);
  const sum = team.players.reduce((a, p) => a + p.pace + p.shoot + p.pass, 0);
  return Math.round(sum / team.players.length / 3) + stars.length;
}
export function starPlayers(team) {
  return team.players.filter((p) => p.star);
}

// Formation slots: where each outfield position stands at kickoff, as fractions of
// the pitch (x: 0 = own goal, 1 = opponent goal; y: 0 = top touchline, 1 = bottom).
// The keeper is always at (0.03, 0.5). A formation the table does not know falls back
// to 4-4-2, so a typo in a team row can never break kickoff.
export const FORMATION_SLOTS = {
  '4-4-2': [[0.16, 0.14], [0.13, 0.36], [0.13, 0.64], [0.16, 0.86], [0.34, 0.12], [0.30, 0.37], [0.30, 0.63], [0.34, 0.88], [0.55, 0.30], [0.55, 0.70]],
  '4-3-3': [[0.16, 0.14], [0.13, 0.36], [0.13, 0.64], [0.16, 0.86], [0.32, 0.30], [0.28, 0.50], [0.32, 0.70], [0.58, 0.14], [0.62, 0.50], [0.58, 0.86]],
  '3-5-2': [[0.14, 0.30], [0.12, 0.50], [0.14, 0.70], [0.30, 0.08], [0.30, 0.92], [0.32, 0.35], [0.28, 0.50], [0.32, 0.65], [0.56, 0.32], [0.56, 0.68]],
  '4-2-3-1': [[0.16, 0.14], [0.13, 0.36], [0.13, 0.64], [0.16, 0.86], [0.28, 0.35], [0.28, 0.65], [0.50, 0.14], [0.46, 0.50], [0.50, 0.86], [0.66, 0.50]],
  '5-3-2': [[0.16, 0.08], [0.13, 0.30], [0.12, 0.50], [0.13, 0.70], [0.16, 0.92], [0.34, 0.30], [0.30, 0.50], [0.34, 0.70], [0.56, 0.32], [0.56, 0.68]],
};
export function formationSlots(formation) {
  return FORMATION_SLOTS[formation] ?? FORMATION_SLOTS['4-4-2'];
}

// Commentary: the lines the ticker prints. Each entry is a template with {player},
// {team} and {minute} filled in by the engine, so the same moment never reads twice.
export const COMMENTARY = {
  kickoff: [
    'And we are underway at {ground}! {home} against {away}.',
    'The referee blows, and {home} get us started here.',
    'A packed house at {ground} for {home} v {away}.',
  ],
  goal: [
    'GOAL! {player} smashes it home for {team}! The crowd is on its feet!',
    'GOAL! {player} finds the corner — {team} lead the dance!',
    'GOAL! {player} curls it in off the post! {ground} erupts!',
    'GOAL! {player} rises highest and heads it in! What a finish!',
  ],
  save: [
    'What a save! The keeper gets a strong hand to it.',
    'Brilliant stop! That looked in all the way.',
    'The goalkeeper reads it and parries it away!',
  ],
  tackle: [
    '{player} slides in and wins it cleanly!',
    'A crunching tackle from {player} — the crowd loves that.',
  ],
  nearMiss: [
    'Off the woodwork! {player} was inches away!',
    'Just wide! {player} curls it past the post by a whisker.',
    'Over the bar! {player} leans back and skies it.',
  ],
  halftime: [
    'The whistle goes for half-time. The players head for the tunnel.',
    'Half-time here, and the managers will have plenty to say.',
  ],
  fulltime: [
    'Full time! {home} {hs} — {as} {away}. What a match!',
    'The referee blows for full time at {ground}!',
  ],
  foul: [
    'The referee blows for a foul on {player}.',
    'Free kick given — {player} was caught late there.',
  ],
  shootout: [
    '{player} steps up... scores! Cool as you like.',
    '{player} from the spot... saved! The keeper guessed right!',
  ],
};

// Eight trophies: the achievements list the title screen shows, each with a plain
// English rule the engine can check without any extra state.
export const ACHIEVEMENTS = [
  { id: 'first-goal', name: 'First Blood', desc: 'Score your first goal', icon: '⚽' },
  { id: 'hat-trick', name: 'Hat-Trick Hero', desc: 'One player scores 3 in a match', icon: '🎩' },
  { id: 'clean-sheet', name: 'Brick Wall', desc: 'Win a match without conceding', icon: '🧱' },
  { id: 'comeback', name: 'Great Escape', desc: 'Win after trailing by 2 goals', icon: '🔥' },
  { id: 'shootout-win', name: 'Ice in the Veins', desc: 'Win a penalty shootout', icon: '❄️' },
  { id: 'champion', name: 'Golden Boot Champion', desc: 'Win the tournament', icon: '🏆' },
  { id: 'five-goals', name: 'Goal Machine', desc: 'Score 5 goals in one match', icon: '💥' },
  { id: 'screamer', name: 'Top Bins', desc: 'Score from outside the box', icon: '🎯' },
];

export const CROWD_CHANTS = [
  'OLE OLE OLE!', 'DEFENCE! DEFENCE!', 'WE WANT A GOAL!', 'COME ON YOU BLUES!',
  'SHOOT! SHOOT! SHOOT!', 'OLE, OLE, OLE, OLE!',
];
