// UI layer only: HUD zones, tags, dilemma panel and receipt ledger drawn
// over one whole photographic scene. No entity is drawn by code.
import { MOVES, GUSTS_TOTAL, clockText, gustDue } from './world.js';

const INK = '#f4fbff';
const PANEL = 'rgba(4,26,36,0.82)';
const TEAL = '#19d3c5';
const CORAL = '#ff6b57';
const GOLD = '#ffd166';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, s, images) {
  const img = images[s.scene === 'fulltime' ? 'kickoff' : s.scene] || images.kickoff;
  // Photo fills the frame; crop the 1280x853 still to 1280x800.
  ctx.drawImage(img, 0, -26, 1280, 853);
  drawTopBar(ctx, s);
  drawWindPanel(ctx, s);
  drawStatsPanel(ctx, s);
  if (s.banner) drawBanner(ctx, s);
  if (s.over) drawLedger(ctx, s);
  else drawDilemma(ctx, s);
  drawReceipt(ctx, s);
}

function drawTopBar(ctx, s) {
  panel(ctx, 18, 14, 1244, 64, 16);
  text(ctx, 'TIDAL DERBY: CLIFFSIDE XI', 38, 38, 27, GOLD);
  text(ctx, '7v7 · 6 SEA GUSTS · 90:00', 38, 62, 17, INK, 'left', 600);
  text(ctx, `CLIFF ${s.score[0]}–${s.score[1]} GALE`, 640, 40, 38, INK, 'center', 900);
  text(ctx, clockText(s), 640, 66, 20, TEAL, 'center', 800);
  text(ctx, `GUSTS ${s.gust.count}/${GUSTS_TOTAL}`, 1242, 38, 24, INK, 'right');
  text(ctx, s.gust.live ? `WIND ${s.gust.dir > 0 ? '→' : '←'} ${s.gust.kmh} KM/H` : 'WIND CALM',
    1242, 62, 17, s.gust.live ? GOLD : INK, 'right', 700);
}

function drawWindPanel(ctx, s) {
  panel(ctx, 18, 92, 252, 128);
  text(ctx, 'SEA GUST', 38, 116, 20, GOLD);
  const due = gustDue(s) && s.gust.count < GUSTS_TOTAL;
  text(ctx, due ? 'LANDS NOW' :
    s.gust.count >= GUSTS_TOTAL ? 'ALL 6 SPENT' : `NEXT ~${s.gust.nextAt}'`,
    38, 146, 24, due ? CORAL : INK);
  text(ctx, 'SHOOT IN A GUST: +14% xG', 38, 176, 17, TEAL, 'left', 700);
  text(ctx, `STAMINA ${Math.round(s.stamina)}`, 38, 202, 17, INK, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(150, 195, 100, 12);
  ctx.fillStyle = s.stamina < 35 ? CORAL : TEAL;
  ctx.fillRect(150, 195, Math.max(0, Math.min(100, s.stamina)), 12);
}

function drawStatsPanel(ctx, s) {
  panel(ctx, 1010, 92, 252, 128);
  text(ctx, 'MATCH LEDGER', 1030, 116, 20, GOLD);
  text(ctx, `SHOTS ${s.shots[0]}–${s.shots[1]}`, 1030, 146, 21);
  text(ctx, `xG ${s.xg[0].toFixed(2)}–${s.xg[1].toFixed(2)}`, 1030, 174, 21);
  text(ctx, `POSSESSION ${s.poss[0]}–${s.poss[1]}`, 1030, 202, 21);
}

function drawBanner(ctx, s) {
  const w = Math.min(980, 60 + s.banner.length * 17);
  panel(ctx, 640 - w / 2, 92, w, 52, 26);
  text(ctx, s.banner, 640, 119, 27, GOLD, 'center', 900);
}

function drawDilemma(ctx, s) {
  panel(ctx, 238, 596, 804, 118, 18);
  text(ctx, s.threat, 640, 620, 20, CORAL, 'center', 800);
  MOVES.forEach((m, i) => {
    const x = 262 + i * 262;
    const boost = m.id === 'shoot' && (s.gust.live || gustDue(s)) ? 0.14 : 0;
    ctx.fillStyle = s.choice === i ? 'rgba(25,211,197,0.30)' : 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.roundRect(x, 640, 240, 58, 12);
    ctx.fill();
    if (s.choice === i) { ctx.strokeStyle = TEAL; ctx.lineWidth = 3; ctx.stroke(); }
    text(ctx, `${m.key} ${m.label}`, x + 120, 660, 23, INK, 'center', 900);
    const staged = m.id === 'shoot' && s.shootLine;
    const lineXg = staged ? s.shootLine[0] : m.xg + boost;
    const lineRisk = staged ? s.shootLine[1] : m.risk;
    text(ctx, `xG ${lineXg.toFixed(2)} · RISK ${Math.round(lineRisk * 100)}%`,
      x + 120, 686, 19, boost || staged ? GOLD : INK, 'center', 800);
  });
}

function drawLedger(ctx, s) {
  panel(ctx, 300, 218, 680, 372, 20);
  text(ctx, 'FULL-TIME RECEIPT', 640, 258, 34, GOLD, 'center', 900);
  text(ctx, `CLIFF ${s.score[0]}–${s.score[1]} GALE`, 640, 312, 54, INK, 'center', 900);
  const rows = [
    `SHOTS ${s.shots[0]}–${s.shots[1]}    xG ${s.xg[0].toFixed(2)}–${s.xg[1].toFixed(2)}`,
    `POSSESSION ${s.poss[0]}–${s.poss[1]}    GUSTS USED ${s.gust.count}/${GUSTS_TOTAL}`,
    `2 + 1 GUST GOAL = ${s.score[0]}    STAMINA LEFT ${Math.round(s.stamina)}`,
    s.score[0] > s.score[1] ? 'CLIFFSIDE XI WIN THE TIDAL DERBY' :
      s.score[0] < s.score[1] ? 'GALE TAKE THE CLIFF — REMATCH? R' : 'HONOURS EVEN ON THE CLIFF',
  ];
  rows.forEach((r, i) => text(ctx, r, 640, 374 + i * 50, 29, i === 3 ? TEAL : INK, 'center', 900));
  text(ctx, 'PRESS R FOR A REMATCH', 640, 562, 21, GOLD, 'center', 800);
}

function drawReceipt(ctx, s) {
  panel(ctx, 18, 728, 1244, 56, 14);
  text(ctx, s.lastReceipt, 38, 747, 22, INK, 'left', 800);
  text(ctx, '←/→ CHOOSE · SPACE PLAY · CLICK A MOVE · P PAUSE · R RESTART',
    38, 772, 15, 'rgba(244,251,255,0.75)', 'left', 600);
  text(ctx, s.log[0] || '', 1242, 756, 17, GOLD, 'right', 700);
}
