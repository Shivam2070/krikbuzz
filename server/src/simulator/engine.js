export const TEAMS = [
  { name: 'Mumbai Mavericks', players: ['Arjun', 'Kabir', 'Rohan', 'Vivaan', 'Ishaan', 'Aditya', 'Sameer', 'Nikhil', 'Farhan', 'Dev', 'Yash'] },
  { name: 'Delhi Dynamos', players: ['Aryan', 'Karan', 'Manav', 'Rudra', 'Zaid', 'Harsh', 'Pranav', 'Tejas', 'Imran', 'Gaurav', 'Neel'] },
];

export const newState = (cycle = 1, innings = 1, target = null) => ({
  cycle, innings, target, runs: 0, wickets: 0, legalBalls: 0,
  striker: 0, nonStriker: 1, nextIn: 2,
});

const OUTCOMES = [
  [0.32, { runs: 0 }], [0.34, { runs: 1 }], [0.08, { runs: 2 }], [0.01, { runs: 3 }],
  [0.11, { runs: 4 }], [0.06, { runs: 6 }], [0.05, { wicket: true }],
  [0.02, { extra: 'wide' }], [0.01, { extra: 'noball' }],
];

export function randomOutcome() {
  let r = Math.random();
  for (const [p, outcome] of OUTCOMES) {
    if ((r -= p) < 0) return outcome;
  }
  return { runs: 0 };
}

export function playBall(prev, { runs = 0, extra = null, wicket = false }) {
  const s = { ...prev };
  const bat = TEAMS[s.innings - 1].players;
  const bowl = TEAMS[2 - s.innings].players;
  const overIndex = Math.floor(s.legalBalls / 6);

  const ball = {
    cycle: s.cycle, innings: s.innings,
    over: overIndex + 1, ball: (s.legalBalls % 6) + 1,
    battingTeam: TEAMS[s.innings - 1].name,
    batter: bat[s.striker], bowler: bowl[6 + (overIndex % 5)],
    runs, extras: extra ? 1 : 0, extraType: extra, wicket,
  };

  s.runs += runs + ball.extras;
  if (!extra) s.legalBalls += 1;
  if (runs % 2 === 1) [s.striker, s.nonStriker] = [s.nonStriker, s.striker];
  if (wicket) {
    s.wickets += 1;
    s.striker = s.nextIn;
    s.nextIn += 1;
  }
  if (!extra && s.legalBalls % 6 === 0) [s.striker, s.nonStriker] = [s.nonStriker, s.striker];

  ball.score = {
    runs: s.runs, wickets: s.wickets, target: s.target,
    overs: `${Math.floor(s.legalBalls / 6)}.${s.legalBalls % 6}`,
    runRate: s.legalBalls ? Number(((s.runs * 6) / s.legalBalls).toFixed(2)) : 0,
  };

  const over = s.wickets === 10 || s.legalBalls === 120 || (s.target && s.runs >= s.target);
  let state = s;
  if (over) state = s.innings === 1 ? newState(s.cycle, 2, s.runs + 1) : newState(s.cycle + 1);

  return { ball, state };
}