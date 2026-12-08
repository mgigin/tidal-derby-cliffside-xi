// TIDAL DERBY: CLIFFSIDE XI — decision match simulation.
// The scene is one whole photographic image per state (players and ball
// painted in); code only draws the UI layer. One mechanic, one sentence:
// a sea gust lands six times a match and bends every shot — shoot before
// it lands, or cut back and keep the move alive.

export const GUSTS_TOTAL = 6;
export const CLIFF = 'CLIFF';
export const GALE = 'GALE';

// Each possession is a priced dilemma. xg is the chance the move scores,
// risk is the chance GALE counter and score at the other end.
export const MOVES = [
  { id: 'shoot', label: 'SHOOT NOW', key: '1', xg: 0.31, risk: 0.12, mins: 4, stamina: -6 },
  { id: 'cutback', label: 'CUTBACK', key: '2', xg: 0.18, risk: 0.04, mins: 6, stamina: -3 },
  { id: 'switch', label: 'SWITCH PLAY', key: '3', xg: 0.22, risk: 0.07, mins: 5, stamina: -9 },
];

export function newMatch(rng = Math.random) {
  return {
    rng,
    scene: 'kickoff', // kickoff | attack | shot | goal | fulltime
    minute: 0,
    score: [0, 0],
    shots: [0, 0],
    xg: [0, 0],
    poss: [50, 50],
    stamina: 100,
    gust: { count: 0, nextAt: 14, kmh: 14, dir: 1, live: false },
    threat: 'GALE #4 VOSS — 6 M AWAY, CLOSING 0.8 S',
    banner: 'KICKOFF — WIND OFF THE SEA, 6 GUSTS COMING',
    log: ['00:00 KICKOFF AT THE CLIFFSIDE'],
    lastReceipt: 'POSSESSION 50–50 · STAMINA 100',
    scorer: '',
    over: false,
    paused: false,
    choice: 0,
  };
}

export function gustDue(s) {
  return s.gust.count < GUSTS_TOTAL && s.minute >= s.gust.nextAt - 3;
}

function landGust(s) {
  const g = s.gust;
  g.count++;
  g.live = true;
  g.dir = g.count % 2 === 1 ? 1 : -1;
  g.kmh = 11 + g.count * 2;
  g.nextAt = 14 + g.count * 14;
  s.log.unshift(`GUST ${g.count}/${GUSTS_TOTAL} LANDED — ${g.dir > 0 ? '→' : '←'} ${g.kmh} KM/H`);
}

function finish(s) {
  s.over = true;
  s.scene = 'fulltime';
  s.minute = 90;
  s.banner = `FULL TIME — CLIFF ${s.score[0]}–${s.score[1]} GALE`;
  s.log.unshift(s.banner);
}

// Play one priced move. Returns the event text for the receipt bar.
export function playMove(s, move) {
  if (s.over || s.paused) return '';
  const wasDue = gustDue(s);
  if (wasDue && !s.gust.live) landGust(s);
  const gustBoost = s.gust.live && move.id === 'shoot' ? 0.14 : 0;
  const tired = s.stamina < 35 ? -0.07 : 0;
  const pGoal = Math.max(0.02, (move.xg + gustBoost + tired) * 0.55);
  s.minute += move.mins;
  s.stamina = Math.max(5, Math.min(100, s.stamina + move.stamina + 2));
  s.shots[0]++;
  s.xg[0] += pGoal;
  s.poss[0] = Math.max(32, Math.min(68, s.poss[0] + (move.id === 'cutback' ? 3 : -1)));
  s.poss[1] = 100 - s.poss[0];
  const roll = s.rng();
  let event;
  if (roll < pGoal) {
    s.score[0]++;
    s.scorer = `MARA #9 ${Math.min(90, s.minute)}'`;
    s.scene = 'goal';
    event = `GOAL! CLIFF ${s.score[0]}–${s.score[1]} GALE — ${s.scorer}` +
      (gustBoost ? ` · GUST BENT IT IN +${Math.round(gustBoost * 100)}%` : '');
    s.banner = event;
  } else if (roll < pGoal + move.risk) {
    s.score[1]++;
    s.shots[1]++;
    s.xg[1] += 0.34;
    s.scene = 'kickoff';
    event = `COUNTER! GALE SCORE — CLIFF ${s.score[0]}–${s.score[1]} GALE`;
    s.banner = event;
  } else {
    s.scene = move.id === 'shoot' ? 'shot' : 'attack';
    event = move.id === 'shoot'
      ? `SAVED — RUE #1 TURNS THE ${88 + Math.round(s.rng() * 14)} KM/H SHOT AWAY`
      : `${move.label} — MOVE KEPT ALIVE, GALE RESET`;
    s.banner = event;
    // GALE build their own threat between CLIFF moves.
    if (s.rng() < 0.30) {
      s.shots[1]++;
      s.xg[1] += 0.24;
      if (s.rng() < 0.24) {
        s.score[1]++;
        event = `GALE STRIKE — CLIFF ${s.score[0]}–${s.score[1]} GALE`;
        s.banner = event;
        s.scene = 'kickoff';
      }
    }
  }
  s.gust.live = false;
  s.threat = s.minute >= 75
    ? 'GALE #4 VOSS — 6 M AWAY, CLOSING 0.8 S'
    : 'GALE PRESS — 2 PLAYERS WITHIN 12 M';
  s.lastReceipt =
    `${move.label} xG ${pGoal.toFixed(2)} · RISK ${Math.round(move.risk * 100)}% · ` +
    `STAMINA ${Math.round(s.stamina)} · GUSTS ${s.gust.count}/${GUSTS_TOTAL}`;
  s.log.unshift(`${clockText(s)} ${event}`);
  if (s.minute >= 90) finish(s);
  return event;
}

export function clockText(s) {
  const m = Math.min(90, Math.floor(s.minute));
  const sec = Math.floor((s.minute - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// Staged states for the four dossier frames. Numbers are internally
// consistent: every ledger line adds up.
export function stagedScene(n) {
  const s = newMatch(() => 0.5);
  if (n === 1) { // cover: peak jeopardy, 89:12, protecting 3-2, gust computing
    s.scene = 'attack'; s.minute = 89.2; s.score = [3, 2];
    s.shots = [11, 8]; s.xg = [2.41, 1.87]; s.poss = [54, 46];
    s.stamina = 41; s.gust = { count: 5, nextAt: 92, kmh: 21, dir: 1, live: false };
    s.banner = 'SEA GUST COMPUTING — WIND → 21 KM/H IN 2s';
    s.threat = 'PROTECT 3–2 OR KILL IT? GALE #4 VOSS — 6 M, CLOSING 0.8 S';
    s.lastReceipt = 'PROTECT 3–2 OR KILL IT · SHOOT xG 0.45 · COUNTER RISK 12%';
    s.log = ['89:12 MARA #9 THROUGH ON THE RIGHT', '84:00 GUST 5/6 LANDED — 19 KM/H'];
  } else if (n === 2) { // the shot, gust bending it
    s.scene = 'shot'; s.minute = 63.67; s.score = [1, 1];
    s.shots = [7, 5]; s.xg = [1.42, 1.05]; s.poss = [52, 48];
    s.stamina = 63; s.gust = { count: 4, nextAt: 70, kmh: 19, dir: 1, live: true };
    s.banner = 'SHOT 94 KM/H — GUST → 19 KM/H BENDING IT IN';
    s.threat = 'RUE #1 AT FULL STRETCH — BALL 4 M FROM LINE';
    s.shootLine = [0.38, 0.09];
    s.lastReceipt = 'SHOOT NOW xG 0.38 · RISK 9% · STAMINA 63';
    s.log = ['63:40 MARA #9 SHOOTS ACROSS GOAL'];
  } else if (n === 3) { // goal, scorer and minute
    s.scene = 'goal'; s.minute = 78.08; s.score = [3, 2];
    s.shots = [11, 8]; s.xg = [2.41, 1.87]; s.poss = [54, 46];
    s.stamina = 48; s.gust = { count: 5, nextAt: 84, kmh: 21, dir: 1, live: false };
    s.scorer = "MARA #9 78'";
    s.banner = "GOAL! CLIFF 3–2 GALE — MARA #9 78'";
    s.threat = 'CROWD ROARS — 12,400 ON THEIR FEET · BALL IN THE NET';
    s.lastReceipt = '2 + 1 GUST GOAL = 3 · xG 2.41–1.87 · SHOTS 11–8';
    s.log = ["78:05 GOAL — MARA #9, GUST-ASSISTED"];
  } else { // full-time receipt ledger
    s.scene = 'kickoff'; s.minute = 90; s.score = [3, 2]; s.over = true;
    s.shots = [11, 8]; s.xg = [2.41, 1.87]; s.poss = [54, 46];
    s.stamina = 38; s.gust = { count: 6, nextAt: 98, kmh: 23, dir: -1, live: false };
    s.banner = 'FULL TIME — CLIFF 3–2 GALE';
    s.threat = 'CLIFFSIDE XI WIN THE TIDAL DERBY';
    s.lastReceipt = 'SHOTS 11–8 · xG 2.41–1.87 · POSSESSION 54–46 · GUSTS 6/6';
    s.log = ['90:00 FULL TIME — CLIFF 3–2 GALE'];
  }
  return s;
}
