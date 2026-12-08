// Čisté kousky přenesené z fotbalovy-manazer.jsx (bez Reactu a three): formace, taktika,
// výběr klíčových momentů a automatické zpomalení. Drží se chování původního režiséru přenosu.

const RAW = {
  '4-4-2': [[50, 89], [14, 68], [37, 72], [63, 72], [86, 68], [14, 43], [37, 48], [63, 48], [86, 43], [37, 18], [63, 18]],
  '4-3-3': [[50, 89], [14, 68], [37, 72], [63, 72], [86, 68], [25, 47], [50, 53], [75, 47], [16, 21], [50, 15], [84, 21]],
  '3-5-2': [[50, 89], [24, 71], [50, 74], [76, 71], [10, 44], [30, 51], [50, 40], [70, 51], [90, 44], [37, 17], [63, 17]],
  '4-2-3-1': [[50, 89], [13, 67], [37, 73], [63, 73], [87, 67], [38, 55], [62, 55], [15, 29], [50, 31], [85, 29], [50, 14]],
  '3-4-3': [[50, 89], [25, 72], [50, 75], [75, 72], [10, 45], [38, 51], [62, 51], [90, 45], [16, 20], [50, 14], [84, 20]],
  '5-3-2': [[50, 89], [8, 61], [28, 73], [50, 76], [72, 73], [92, 61], [28, 45], [50, 52], [72, 45], [38, 17], [62, 17]],
  '4-1-4-1': [[50, 89], [13, 67], [37, 73], [63, 73], [87, 67], [50, 57], [13, 40], [37, 43], [63, 43], [87, 40], [50, 15]],
  '4-2-2-2': [[50, 89], [13, 67], [37, 73], [63, 73], [87, 67], [37, 55], [63, 55], [30, 31], [70, 31], [38, 15], [62, 15]],
  '3-2-4-1': [[50, 89], [25, 72], [50, 75], [75, 72], [37, 55], [63, 55], [12, 32], [37, 30], [63, 30], [88, 32], [50, 14]],
};
function roleOf(x, y) {
  if (y >= 80) return 'BR';
  const flank = x < 26 ? 'L' : x > 74 ? 'P' : null;
  if (y >= 50) return flank ? `${flank}O` : y >= 60 ? 'SO' : 'DZ';
  if (y >= 23) return flank ? `${flank}K` : y >= 36 ? 'SZ' : 'OZ';
  return flank && (x < 18 || x > 82) ? `${flank}K` : 'ÚT';
}
function roleBase(role, y) {
  if (role === 'BR') return 'BR';
  if (role === 'SO' || role === 'LO' || role === 'PO') return 'OBR';
  if (role === 'ÚT') return 'ÚTO';
  if (role === 'LK' || role === 'PK') return y < 30 ? 'ÚTO' : 'ZÁL';
  return 'ZÁL';
}
export const FORMATIONS = Object.fromEntries(Object.entries(RAW).map(([k, arr]) => [k, arr.map(([x, y], i) => {
  const role = i === 0 ? 'BR' : roleOf(x, y);
  return { x, y, role, pos: i === 0 ? 'BR' : roleBase(role, y) };
})]));
export const fslots = (f) => FORMATIONS[f] || FORMATIONS['4-4-2'];

export const DEFAULT_TAC = { passing: 45, tempo: 50, width: 50, line: 50, press: 50, counter: false, through: 'mix', tackle: 'normal', trap: false, waste: false };
export const tacOf = (T) => ({ ...DEFAULT_TAC, ...((T && T.tac) || {}) });
/** Tým zdržuje: má to v pokynech a po 65. minutě vede (stejná podmínka jako v enginu). */
export const wasting = (W, side) => { const m = W.m; return !!(m && m.score && W.tacs[side].waste && m.minute >= 65 && m.score[side] > m.score[side === 'home' ? 'away' : 'home']); };
/** Jak dlouho hráči drží míč před přihrávkou (1 = běžně): tempo, protiútok po zisku, zdržování. */
export const holdK = (W, side) => (wasting(W, side) ? 2.2 : 1.7 - W.tacs[side].tempo * 0.014) * (breaking(W, side) ? 0.4 : 1);
/** Protiútok: prvních 6 s po zisku míče. */
export const breaking = (W, side) => !!(W.tacs[side].counter && W.won && W.won.side === side && W.S.t - W.won.t < 6);
export const active = (T) => ((T && T.onPitch) || []).filter((e) => !e.sentOff);
export const mTick = (m) => (m.tick ?? m.minute);

/** Výchozí pozice hráče ve formaci (0–100, y = 89 vlastní branka, y ≈ 15 hrot). Stejně jako teamShape v jsx. */
export function slotPositions(T) {
  const slots = fslots(T.formation);
  const groups = {};
  slots.forEach((s) => { (groups[s.pos] = groups[s.pos] || []).push(s); });
  const used = {};
  const out = {};
  active(T).forEach((e) => {
    const list = groups[e.slot] || groups['ZÁL'] || slots;
    const k = used[e.slot] || 0;
    used[e.slot] = k + 1;
    const s = e.sx !== undefined && e.sy !== undefined ? { x: e.sx, y: e.sy } : list[k % list.length];
    out[e.id] = { sx: s.x, sy: s.y, extra: e.sx === undefined && k >= list.length };
  });
  return out;
}

/* ---- klíčové momenty a automatické zpomalení (kopie logiky z jsx) ---- */
const KEY_EV = { goal: 9, penalty: 8, red: 7, injury: 6, post: 5, save: 4, miss: 3, offside: 2, yellow: 1 };
const KEY_LABEL = { goal: 'Gól', penalty: 'Penalta', red: 'Červená karta', injury: 'Zranění', post: 'Tyč nebo břevno', save: 'Zákrok brankáře', miss: 'Velká šance', offside: 'Ofsajd', yellow: 'Žlutá karta' };
function keyStars(m, side) {
  const T = m.teams && m.teams[side];
  if (!T) return [];
  return [...(T.onPitch || []), ...(T.out || [])].sort((a, b) => (b.ovr || 0) - (a.ovr || 0)).slice(0, 3).map((e) => e.id);
}
function keyCat(e) {
  if (e.kind === 'goal') return 'goly';
  if (e.kind === 'penalty' || ((e.kind === 'save' || e.kind === 'miss') && e.pen)) return 'penalty';
  if (e.kind === 'red' || e.kind === 'yellow') return 'karty';
  if (e.kind === 'injury') return 'zraneni';
  return 'sance';
}
export function isKeyEvent(m, e, cats) {
  if (!KEY_EV[e.kind]) return false;
  if (cats && cats[keyCat(e)] === false) return false;
  if (e.kind === 'miss') return !!(e.big || e.pen);
  if (e.kind === 'save') return !e.ls || !!e.big || !!e.pen;
  if (e.kind === 'yellow' || e.kind === 'injury') return (!!m.userSide && e.side === m.userSide) || keyStars(m, e.side).includes(e.p);
  return true;
}
export function keyMoment(m, evts, cats) {
  if (!m || !evts || !evts.length) return null;
  const keys = evts.filter((e) => isKeyEvent(m, e, cats));
  if (!keys.length) return null;
  let top = keys.reduce((b, e) => (KEY_EV[e.kind] > KEY_EV[b.kind] ? e : b));
  let label = KEY_LABEL[top.kind];
  if (top.kind === 'penalty') {
    const res = evts.find((e) => (e.kind === 'save' || e.kind === 'miss') && e.pen);
    if (res) { top = res; label = res.kind === 'save' ? 'Chycená penalta' : 'Penalta vedle'; }
  } else if (top.kind === 'goal' && top.pen) label = 'Gól z penalty';
  const nick = (side) => (m.teams && m.teams[side] ? m.teams[side].nick : '');
  const pen = evts.find((e) => e.kind === 'penalty');
  const shotLike = ['goal', 'save', 'miss', 'post', 'offside'].includes(top.kind);
  const pre = pen ? `Penalta, ${nick(pen.side)}` : shotLike ? `Šance, ${nick(top.side)}` : 'Klíčový moment';
  return { cat: keyCat(top), kind: top.kind, label: `${label}, ${nick(top.side)}`, pre, text: top.text, ev: top.id, side: top.side };
}
/** Volá se na začátku každé fáze (minuty). Může nastavit ctl.speed = 1 (stejně jako v jsx). */
export function autoSlowCheck(st, m, evts, ctl, tk, jump) {
  const S = ctl && ctl.slow;
  if (!S) return null;
  if (jump > 1 || !m || m.status === 'pre') {
    // akce skončila skokem (poločas, přeskočení): vrátit zrychlení
    if (st.slowTk != null && S.isActive && S.isActive() && S.onKeyEnd) { const to = S.onKeyEnd(); if (to > 1) ctl.speed = to; }
    st.slowTk = null; return null;
  }
  const km = S.on ? keyMoment(m, evts, S.cats) : null;
  if (km) {
    st.slowTk = tk;
    if ((ctl.speed || 1) > 1) {
      if (S.onKey) S.onKey({ ...km, from: ctl.speed, tick: tk });
      ctl.speed = 1;
    } else if (S.isActive && S.isActive() && S.onKey) S.onKey({ ...km, from: null, tick: tk });
    return km;
  }
  if (st.slowTk != null) {
    st.slowTk = null;
    if (S.isActive && S.isActive() && S.onKeyEnd) {
      const to = S.onKeyEnd();
      if (to > 1) ctl.speed = to;
    }
  }
  return null;
}
export function hudPing(st, ctl) {
  if (!ctl || !ctl.onHud) return;
  const k = `${st.caption ? st.caption.id : ''}|${st.shown ? `${st.shown.home}:${st.shown.away}` : ''}|${st.done ? 1 : 0}|${st.tick}`;
  if (k === st.hudKey) return;
  st.hudKey = k;
  ctl.onHud({ caption: st.caption, shown: st.shown ? { ...st.shown } : null, idle: !!st.done, tk: st.tick });
}
export const capOf = (e) => ({ id: e.id, text: e.text, kind: e.kind, side: e.side, minute: e.minute, extra: e.extra || 0 });
