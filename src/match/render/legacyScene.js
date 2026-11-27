/* Přenesené z fotbalovy-manazer.jsx (starý 3D přenos): textury stadionu, tribuny, brány, lavičky,
   procedurální postavy a jejich animace. Nový přenos z toho používá prostředí; procedurální postavy
   slouží jen jako záloha, než se načtou glTF postavy. Upraveno pro aktuální three.js. */
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = () => Math.random();
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function hexRgb(h) {
  const v = h.replace('#', '');
  const n = parseInt(v.length === 3 ? v.split('').map((c) => c + c).join('') : v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const mixHex = (a, b, t) => { const x = hexRgb(a); const y = hexRgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
// barevné textury v sRGB (aktuální three.js počítá barvy lineárně)
export const srgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; return t; };
// databáze klubů se předává z hlavní aplikace (kvůli jménům/erbům na obrazovce stadionu)
let CLUB_BY_ID = {};
export function setClubDb(db) { CLUB_BY_ID = db || {}; }

const wX = (x) => (x - 50) * 1.05;
const wZ = (y) => (y - 50) * 0.68;
const CAMS_3D = [{ id: 'tv', label: 'TV přenos', short: 'TV' }, { id: 'tactical', label: 'Taktičtější', short: 'Takt.' }, { id: 'goal', label: 'Za brankou', short: 'Brána' }];
const SKIN_TONES = ['#f3d2b8', '#e9be9c', '#d7a47f', '#bf8a62', '#9c6744', '#7a4a2f', '#5a3521', '#ecc79f'];
const HAIR_TONES = ['#15100c', '#2b1d14', '#48311f', '#6e4726', '#a77c49', '#d9b872', '#7d7d7d'];

function can3D() {
  try {
    if (!THREE || !THREE.WebGLRenderer || typeof document === 'undefined') return false;
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch (e) {
    return false;
  }
}

function texFromCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return srgb(new THREE.CanvasTexture(c));
}

function drawStripes(ctx, MW, MH, ox, oy, a, b) {
  const sw = 105 / 18;
  for (let i = -2; i < 20; i++) {
    ctx.fillStyle = i % 2 ? a : b;
    ctx.fillRect(i * sw, -oy, sw + 0.05, MH);
  }
}
function pitchTexture() {
  const MW = 121; const MH = 83;
  const ox = (MW - 105) / 2; const oy = (MH - 68) / 2;
  return texFromCanvas(2048, 1024, (ctx, w, h) => {
    ctx.scale(w / MW, h / MH);
    ctx.translate(ox, oy);
    ctx.fillStyle = '#1d6630'; ctx.fillRect(-ox, -oy, MW, MH);
    drawStripes(ctx, MW, MH, ox, oy, '#25843d', '#2e9a49');
    // jemná variabilita trávníku (opotřebení u branek a ve středu)
    [[0, 34, 9], [105, 34, 9], [52.5, 34, 12]].forEach(([x, y, r]) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(70,60,30,0.16)'); g.addColorStop(1, 'rgba(70,60,30,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    ctx.fillStyle = 'rgba(8,40,18,0.22)';
    ctx.fillRect(-ox, -oy, MW, oy); ctx.fillRect(-ox, 68, MW, oy); ctx.fillRect(-ox, 0, ox, 68); ctx.fillRect(105, 0, ox, 68);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(rnd() * MW - ox, rnd() * MH - oy, 0.12 + rnd() * 0.22, 0.06 + rnd() * 0.12);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.94)';
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.lineWidth = 0.12;
    ctx.strokeRect(0, 0, 105, 68);
    ctx.beginPath(); ctx.moveTo(52.5, 0); ctx.lineTo(52.5, 68); ctx.stroke();
    ctx.beginPath(); ctx.arc(52.5, 34, 9.15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(52.5, 34, 0.22, 0, Math.PI * 2); ctx.fill();
    [0, 1].forEach((s) => {
      const gx = s ? 105 : 0; const dd = s ? -1 : 1;
      ctx.strokeRect(s ? 105 - 16.5 : 0, 13.84, 16.5, 40.32);
      ctx.strokeRect(s ? 105 - 5.5 : 0, 24.84, 5.5, 18.32);
      ctx.beginPath(); ctx.arc(gx + dd * 11, 34, 0.2, 0, Math.PI * 2); ctx.fill();
      const a = Math.acos(5.5 / 9.15);
      ctx.beginPath();
      if (s) ctx.arc(gx - 11, 34, 9.15, Math.PI - a, Math.PI + a); else ctx.arc(11, 34, 9.15, -a, a);
      ctx.stroke();
    });
    [[0, 0, 0], [105, 0, Math.PI / 2], [105, 68, Math.PI], [0, 68, Math.PI * 1.5]].forEach(([mx, my, a]) => { ctx.beginPath(); ctx.arc(mx, my, 1, a, a + Math.PI / 2); ctx.stroke(); });
    // technické zóny u laviček (blízká strana = větší y)
    ctx.setLineDash([0.6, 0.45]);
    ctx.lineWidth = 0.1;
    [-11.5, 11.5].forEach((x) => {
      const cx = 52.5 + x;
      ctx.beginPath(); ctx.moveTo(cx - 4.6, 72.6); ctx.lineTo(cx - 4.6, 69.2); ctx.lineTo(cx + 4.6, 69.2); ctx.lineTo(cx + 4.6, 72.6); ctx.stroke();
    });
    ctx.setLineDash([]);
  });
}

function crowdTexture(palette, seat, fill) {
  // jedna řada sedících diváků: 1024 × 64 px = 16 × 1 m, průhledné pozadí nad hlavami
  return texFromCanvas(1024, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a101c'; ctx.fillRect(0, h - 19, w, 19);
    let x = 1;
    while (x < w - 30) {
      const pw = 32 + rnd() * 5;
      const cx = x + pw / 2 + (rnd() - 0.5) * 3;
      ctx.fillStyle = seat;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - 12, h - 37, 24, 20, 4); else ctx.rect(cx - 12, h - 37, 24, 20); ctx.fill();
      if (rnd() < fill) {
        const shirt = pick(palette);
        const up = rnd() < 0.1;
        ctx.fillStyle = shirt;
        if (up) { ctx.fillRect(cx - 13, h - 61, 4, 24); ctx.fillRect(cx + 9, h - 61, 4, 24); }
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - 11, h - 41, 22, 25, 7); else ctx.rect(cx - 11, h - 41, 22, 25); ctx.fill();
        if (rnd() < 0.22) { ctx.fillStyle = pick(palette); ctx.fillRect(cx - 9, h - 42, 18, 4); }
        const hx = cx + (rnd() - 0.5) * 2.5;
        ctx.fillStyle = pick(SKIN_TONES.slice(0, 7));
        ctx.beginPath(); ctx.arc(hx, h - 48, 6.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rnd() < 0.18 ? pick(palette) : pick(HAIR_TONES.slice(0, 5));
        ctx.beginPath(); ctx.arc(hx, h - 49.5, 6.6, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      }
      x += pw;
    }
  });
}

function boardTexture(text, accent) {
  return texFromCanvas(1024, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0b1222'); g.addColorStop(1, '#111c33');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 34px "Barlow Condensed", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    let x = 12; let i = 0;
    while (x < w) {
      ctx.fillStyle = i % 2 ? '#f8fafc' : accent;
      const t = text[i % text.length];
      ctx.fillText(t, x, h / 2 + 1);
      x += ctx.measureText(t).width + 40;
      i++;
    }
  });
}

function numberTexture(num, bg) {
  const lum = hexRgb(bg).reduce((s, v, i) => s + v * [0.299, 0.587, 0.114][i], 0);
  return texFromCanvas(64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = 'bold 46px "Barlow Condensed", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = lum > 150 ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)';
    ctx.strokeText(String(num), w / 2, h / 2 + 2);
    ctx.fillStyle = lum > 150 ? '#0f172a' : '#f8fafc';
    ctx.fillText(String(num), w / 2, h / 2 + 2);
  });
}

function ballTexture() {
  // klasický vzor (komolý dvacetistěn) v rovnoběžkovém mapování pro SphereGeometry
  const P = (1 + Math.sqrt(5)) / 2;
  const raw = [[0, 1, P], [0, 1, -P], [0, -1, P], [0, -1, -P], [1, P, 0], [1, -P, 0], [-1, P, 0], [-1, -P, 0], [P, 0, 1], [P, 0, -1], [-P, 0, 1], [-P, 0, -1]];
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const pent = raw.map(nrm);
  const hex = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
    const d = (i, j) => Math.hypot(raw[i][0] - raw[j][0], raw[i][1] - raw[j][1], raw[i][2] - raw[j][2]);
    if (Math.abs(d(a, b) - 2) < 0.01 && Math.abs(d(b, c) - 2) < 0.01 && Math.abs(d(a, c) - 2) < 0.01) hex.push(nrm([raw[a][0] + raw[b][0] + raw[c][0], raw[a][1] + raw[b][1] + raw[c][1], raw[a][2] + raw[b][2] + raw[c][2]]));
  }
  const W = 512; const H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const deg = Math.PI / 180;
  for (let j = 0; j < H; j++) {
    const th = ((j + 0.5) / H) * Math.PI; const st = Math.sin(th); const ct = Math.cos(th);
    for (let i = 0; i < W; i++) {
      const ph = ((i + 0.5) / W) * Math.PI * 2;
      const x = -Math.cos(ph) * st; const y = ct; const z = Math.sin(ph) * st;
      let bp = -2; pent.forEach((q) => { const d = q[0] * x + q[1] * y + q[2] * z; if (d > bp) bp = d; });
      let h1 = -2; let h2 = -2;
      hex.forEach((q) => { const d = q[0] * x + q[1] * y + q[2] * z; if (d > h1) { h2 = h1; h1 = d; } else if (d > h2) h2 = d; });
      const ap = Math.acos(Math.min(1, bp)) - 16.8 * deg; const ah = Math.acos(Math.min(1, h1)) - 20.6 * deg; const ah2 = Math.acos(Math.min(1, h2)) - 20.6 * deg;
      let col;
      if (ap < ah) col = Math.abs(ap - ah) < 0.75 * deg ? [70, 72, 78] : [18, 19, 24];
      else col = Math.abs(ap - ah) < 0.75 * deg || ah2 - ah < 1.1 * deg ? [150, 154, 162] : [246, 246, 243];
      const o = (j * W + i) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return srgb(new THREE.CanvasTexture(c));
}

function glowTexture() {
  return texFromCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,252,235,1)'); g.addColorStop(0.25, 'rgba(255,245,210,0.55)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function grassDetailTexture() {
  return texFromCanvas(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * w; const y = rnd() * h; const l = 2 + rnd() * 4; const a = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
      ctx.strokeStyle = rnd() < 0.55 ? `rgba(6,38,14,${0.2 + rnd() * 0.25})` : `rgba(170,225,140,${0.1 + rnd() * 0.16})`;
      ctx.lineWidth = 0.8 + rnd() * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  });
}
function pitchRoughTexture() {
  const MW = 121; const MH = 83;
  const ox = (MW - 105) / 2; const oy = (MH - 68) / 2;
  return texFromCanvas(512, 256, (ctx, w, h) => {
    ctx.scale(w / MW, h / MH); ctx.translate(ox, oy);
    ctx.fillStyle = '#d8d8d8'; ctx.fillRect(-ox, -oy, MW, MH);
    drawStripes(ctx, MW, MH, ox, oy, '#a3a3a3', '#dedede');
  });
}
function netTexture() {
  return texFromCanvas(32, 32, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(245,247,250,0.95)';
    ctx.fillRect(0, 0, w, 3); ctx.fillRect(0, 0, 3, h);
  });
}
function skyTexture() {
  return texFromCanvas(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#010309'); g.addColorStop(0.32, '#050c1c'); g.addColorStop(0.47, '#13223b'); g.addColorStop(0.5, '#1a2a44'); g.addColorStop(0.56, '#0b1324'); g.addColorStop(1, '#070c16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = Math.pow(rnd(), 1.4) * h * 0.42;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.55})`;
      ctx.fillRect(rnd() * w, y, rnd() < 0.1 ? 1.6 : 1, rnd() < 0.1 ? 1.6 : 1);
    }
  });
}
function vipTexture() {
  return texFromCanvas(512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0b1322'; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      const g = ctx.createLinearGradient(0, 6, 0, h - 6);
      g.addColorStop(0, 'rgba(255,214,150,0.75)'); g.addColorStop(1, 'rgba(255,190,120,0.35)');
      ctx.fillStyle = g; ctx.fillRect(x + 3, 6, 26, h - 12);
      ctx.fillStyle = 'rgba(15,20,32,0.85)';
      for (let k = 0; k < 2; k++) if (rnd() < 0.6) { const px = x + 6 + rnd() * 18; ctx.beginPath(); ctx.arc(px, h - 30, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(px - 5, h - 26, 10, 18); }
    }
  });
}
function lampTexture() {
  return texFromCanvas(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1b2230'; ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const g = ctx.createRadialGradient(8 + c * 16, 8 + r * 16, 0, 8 + c * 16, 8 + r * 16, 7);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#fff6d8'); g.addColorStop(1, 'rgba(255,240,200,0.1)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(8 + c * 16, 8 + r * 16, 6.5, 0, Math.PI * 2); ctx.fill();
    }
  });
}
function flagTexture() {
  return texFromCanvas(64, 48, (ctx, w, h) => {
    ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  });
}
function drawScreen(ctx, w, h, m, kits, crests) {
  ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#111a2e'); g.addColorStop(1, '#070b14');
  ctx.fillStyle = g; ctx.fillRect(6, 6, w - 12, h - 12);
  if (!m || !m.teams) return;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillStyle = kits.home[0]; ctx.fillRect(18, 30, 12, h - 60);
  ctx.fillStyle = kits.away[0]; ctx.fillRect(w - 30, 30, 12, h - 60);
  const ch = 78; const cw = Math.round(ch / 1.12);
  const drawC = (img, x) => { if (!img) return; try { ctx.drawImage(img, x, (h - ch) / 2, cw, ch); } catch (e) { /* obrázek nelze vykreslit */ } };
  if (crests) { drawC(crests.home, 38); drawC(crests.away, w - 38 - cw); }
  const sh = (side) => ((CLUB_BY_ID[m.teams[side].clubId] || {}).short || m.teams[side].short);
  const fit = (txt, x, y, size, maxW) => {
    ctx.font = `bold ${size}px "Barlow Condensed", Arial, sans-serif`;
    const mw = ctx.measureText(txt).width;
    if (mw > maxW) ctx.font = `bold ${Math.max(18, Math.floor((size * maxW) / mw))}px "Barlow Condensed", Arial, sans-serif`;
    ctx.fillText(txt, x, y);
  };
  ctx.fillStyle = '#f8fafc';
  fit(sh('home'), crests ? w * 0.295 : w * 0.24, h / 2 + 2, 54, crests ? w * 0.165 : w * 0.28);
  fit(sh('away'), crests ? w * 0.705 : w * 0.76, h / 2 + 2, 54, crests ? w * 0.165 : w * 0.28);
  fit(`${m.score.home}–${m.score.away}`, w / 2, h / 2 - 4, 74, w * 0.22);
  ctx.font = 'bold 26px "Barlow Condensed", Arial, sans-serif';
  ctx.fillStyle = '#86efac';
  ctx.fillText(`${m.minute}′`, w / 2, h - 22);
}
const NAT_DARK = new Set(['NGA', 'GHA', 'SEN', 'CIV', 'CMR', 'MLI', 'COD', 'GAM', 'GNB', 'ANG', 'MOZ', 'CPV', 'ZAM', 'RSA', 'EQG', 'GAB', 'JAM', 'SUR', 'CUW', 'HAI', 'GUI', 'BFA', 'TOG', 'BEN', 'KEN', 'ZIM']);
const NAT_MID = new Set(['MAR', 'ALG', 'TUN', 'EGY', 'KSA', 'TUR', 'IRN', 'IRQ', 'QAT', 'UAE', 'ISR', 'ALB', 'KOS', 'MKD', 'GEO', 'ARM', 'AZE', 'MEX', 'HON', 'CRC', 'PER', 'BOL', 'CHI', 'PAR', 'ARG', 'URU', 'ESP', 'ITA', 'GRE', 'CYP']);
const NAT_MIXED = new Set(['BRA', 'COL', 'VEN', 'ECU', 'FRA', 'ENG', 'NED', 'BEL', 'USA', 'CAN', 'POR', 'SWE', 'SUI', 'GER', 'WAL']);
const NAT_ASIA = new Set(['JPN', 'KOR', 'CHN', 'THA', 'VIE', 'IDN', 'KAZ']);
const NAT_BLOND = new Set(['NOR', 'SWE', 'DEN', 'ISL', 'FIN', 'NED', 'GER', 'POL', 'CZE', 'SVK', 'UKR', 'LVA', 'LTU', 'EST', 'SCO', 'ENG', 'IRL', 'AUT', 'SUI', 'BEL', 'CRO', 'SRB', 'HUN', 'RUS']);
const BOOT_TONES = ['#0b0f17', '#0b0f17', '#f8fafc', '#f8fafc', '#22c55e', '#f97316', '#ef4444', '#38bdf8', '#eab308', '#ec4899', '#a3e635'];
const BALL_R = 0.11;

function seededRng(seed) {
  let t = (Math.abs(Math.floor(seed)) % 2147483647) || 1;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const wpick = (r, items) => { let x = r() * items.reduce((s, it) => s + it[1], 0); for (let i = 0; i < items.length; i++) { x -= items[i][1]; if (x <= 0) return items[i][0]; } return items[items.length - 1][0]; };

function lookOf(p) {
  const r = seededRng((p.sd || strHash(String(p.id || p.name || 'x'))) * 7 + 13);
  const nat = p.nat || 'CZE';
  let skin;
  if (NAT_DARK.has(nat)) skin = 4 + Math.floor(r() * 3);
  else if (NAT_ASIA.has(nat)) skin = r() < 0.75 ? 7 : 1;
  else if (NAT_MIXED.has(nat)) skin = r() < (nat === 'BRA' || nat === 'COL' ? 0.5 : 0.28) ? 3 + Math.floor(r() * 4) : Math.floor(r() * 3);
  else if (NAT_MID.has(nat)) skin = 1 + Math.floor(r() * 3);
  else skin = r() < 0.05 ? 4 + Math.floor(r() * 2) : Math.floor(r() * 3);
  const dark = skin >= 4 && skin <= 6;
  const style = dark ? wpick(r, [['buzz', 34], ['afro', 18], ['short', 14], ['bald', 12], ['quiff', 12], ['bun', 10]]) : wpick(r, [['short', 38], ['buzz', 15], ['quiff', 16], ['long', 9], ['bun', 7], ['bald', 6], ['afro', 4]]);
  let hair = dark || NAT_ASIA.has(nat) ? (r() < 0.85 ? 0 : 1) : wpick(r, [[0, 22], [1, 30], [2, 22], [3, 12], [4, 6]]);
  if (NAT_BLOND.has(nat) && !dark && r() < 0.24) hair = r() < 0.5 ? 5 : 4;
  if (r() < 0.05) hair = 5;
  const base = { skin: SKIN_TONES[skin], hair: HAIR_TONES[hair], style, beard: r() < (NAT_ASIA.has(nat) ? 0.08 : 0.33), boot: BOOT_TONES[Math.floor(r() * BOOT_TONES.length)], bw: 0.95 + r() * 0.1 };
  const L = p.look;
  if (!L) return base;
  // vlastní vzhled z editoru – stejný jako na portrétu hráče
  const sk = L.skin || base.skin;
  const hr = L.hair || base.hair;
  const bd = L.beard ? L.beard !== 'none' : base.beard;
  const bc = L.beardC || hr;
  return { ...base, skin: sk, hair: hr, style: L.style || base.style, beard: bd, beardC: L.beard === 'stubble' ? mixHex(bc, sk, 0.45) : bc };
}

function geoPaint(g, hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function geoPart(geo, hex, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  if (o.s) g.scale(o.s[0], o.s[1], o.s[2]);
  if (o.rx) g.rotateX(o.rx);
  if (o.ry) g.rotateY(o.ry);
  if (o.rz) g.rotateZ(o.rz);
  g.translate(o.x || 0, o.y || 0, o.z || 0);
  return hex ? geoPaint(g, hex) : g;
}
function mergeGeos(list, keepUv) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  parts.forEach((g) => { n += g.attributes.position.count; });
  const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const col = new Float32Array(n * 3).fill(1);
  const uv = keepUv ? new Float32Array(n * 2) : null;
  let o = 0;
  parts.forEach((g) => {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3);
    if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += c;
  });
  list.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}
function beamGeo(a, b, tx, tz) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, d.length());
  const g = new THREE.BoxGeometry(tx, len, tz === undefined ? tx : tz);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}
function quadsGeo(quads) {
  const n = quads.length * 6;
  const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const uv = new Float32Array(n * 2);
  quads.forEach((q, i) => {
    const [a, b, c, d] = q.p;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1]; let ny = e1[2] * e2[0] - e1[0] * e2[2]; let nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const vs = [a, b, c, a, c, d]; const ks = [0, 1, 2, 0, 2, 3];
    for (let j = 0; j < 6; j++) {
      const o = i * 6 + j;
      pos[o * 3] = vs[j][0]; pos[o * 3 + 1] = vs[j][1]; pos[o * 3 + 2] = vs[j][2];
      nor[o * 3] = nx; nor[o * 3 + 1] = ny; nor[o * 3 + 2] = nz;
      uv[o * 2] = q.uv[ks[j]][0]; uv[o * 2 + 1] = q.uv[ks[j]][1];
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}

/* ---- Postava hráče: kosti (skupiny) + sloučené díly s barvami vrcholů ---- */
function hairParts(look, hex, lite) {
  const out = [];
  const st = look.style;
  const cap = (r, th, y, z, tilt) => geoPart(new THREE.SphereGeometry(r, lite ? 9 : 14, lite ? 5 : 7, 0, Math.PI * 2, 0, th), hex, { s: [0.92, 1.06, 1.0], rx: tilt, y, z });
  if (st === 'short') out.push(cap(0.107, Math.PI * 0.47, 0.652, -0.008, -0.28));
  if (st === 'buzz') out.push(cap(0.103, Math.PI * 0.44, 0.65, -0.004, -0.22));
  if (st === 'afro') out.push(geoPart(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hex, { s: [1, 0.92, 1.04], rx: -0.3, y: 0.668, z: -0.012 }));
  if (st === 'long') {
    out.push(cap(0.11, Math.PI * 0.5, 0.652, -0.012, -0.3));
    out.push(geoPart(new THREE.CylinderGeometry(0.086, 0.07, 0.17, 10), hex, { s: [1, 1, 0.55], y: 0.565, z: -0.066 }));
  }
  if (st === 'bun') {
    out.push(cap(0.106, Math.PI * 0.46, 0.652, -0.008, -0.3));
    out.push(geoPart(new THREE.SphereGeometry(0.042, 8, 6), hex, { y: 0.738, z: -0.07 }));
  }
  if (st === 'quiff') {
    out.push(cap(0.103, Math.PI * 0.42, 0.65, -0.004, -0.2));
    out.push(geoPart(new THREE.BoxGeometry(0.1, 0.045, 0.12), hex, { rx: 0.25, y: 0.748, z: 0.02 }));
  }
  if (st === 'mohawk') {
    out.push(cap(0.1015, Math.PI * 0.4, 0.648, -0.002, -0.2));
    out.push(geoPart(new THREE.BoxGeometry(0.034, 0.062, 0.2), hex, { rx: -0.2, y: 0.742, z: -0.012 }));
  }
  if (st === 'spiky') {
    out.push(cap(0.107, Math.PI * 0.47, 0.652, -0.008, -0.28));
    [[-0.04, 0.03], [0, 0.045], [0.04, 0.03], [-0.025, -0.03], [0.025, -0.03]].forEach(([x, z]) => out.push(geoPart(new THREE.CylinderGeometry(0, 0.022, 0.05, 5), hex, { x, y: 0.758, z })));
  }
  if (look.beard) out.push(geoPart(new THREE.SphereGeometry(0.102, 12, 6, Math.PI / 2 - 1.05, 2.1, Math.PI * 0.56, Math.PI * 0.3), look.beardC || hex, { s: [0.9, 1.08, 0.98], y: 0.648 }));
  return out;
}

function figureParts(look, kit, opt = {}) {
  const q = (n) => (opt.lite ? Math.max(6, Math.round(n * 0.6)) : n);
  const S = (r, w = 12, h = 8, ...rest) => new THREE.SphereGeometry(r, q(w), Math.max(4, q(h)), ...rest);
  const C = (rt, rb, h, seg = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const P = geoPart;
  const skin = look.skin;
  const trim = kit.trim || kit.shorts;
  const armC = kit.longSleeves ? kit.shirt : skin;
  const legC = kit.legs || skin;
  const handC = kit.gloves || (kit.longSleeves && kit.legs ? skin : skin);
  const torso = new THREE.LatheGeometry([[0.001, -0.03], [0.138, -0.02], [0.146, 0.06], [0.164, 0.2], [0.177, 0.3], [0.172, 0.37], [0.15, 0.42], [0.1, 0.46], [0.055, 0.48], [0.001, 0.485]].map(([x, y]) => new THREE.Vector2(x, y)), q(14));
  const upper = mergeGeos([
    P(torso, kit.shirt, { s: [1, 1, 0.64] }),
    P(S(0.066, 10, 8), kit.shirt, { s: [1, 0.86, 0.9], x: 0.19, y: 0.405 }),
    P(S(0.066, 10, 8), kit.shirt, { s: [1, 0.86, 0.9], x: -0.19, y: 0.405 }),
    P(C(0.062, 0.07, 0.035, 14, true), trim, { y: 0.47 }),
    P(C(0.048, 0.054, 0.13, 10), skin, { y: 0.53 }),
    P(S(0.1, 14, 10), skin, { s: [0.9, 1.08, 0.98], y: 0.648 }),
    P(S(0.078, 10, 6), skin, { s: [0.92, 0.82, 1], y: 0.594, z: 0.02 }),
    P(S(0.019, 6, 5), skin, { s: [0.7, 1, 1.3], y: 0.64, z: 0.1 }),
    P(S(0.022, 6, 5), skin, { s: [0.45, 1, 0.8], x: 0.09, y: 0.64 }),
    P(S(0.022, 6, 5), skin, { s: [0.45, 1, 0.8], x: -0.09, y: 0.64 }),
    ...hairParts(look, look.hair, opt.lite),
  ]);
  const hips = mergeGeos([P(C(0.147, 0.158, 0.17, 16), kit.shorts, { s: [1, 1, 0.72], y: 0.025 })]);
  const thigh = mergeGeos([P(C(0.088, 0.083, 0.2, 12), kit.shorts, { y: -0.07 }), P(C(0.071, 0.053, 0.4, 10), legC, { y: -0.235 })]);
  const shin = mergeGeos([
    P(S(0.054, 8, 6), legC),
    P(C(0.059, 0.041, 0.34, 10), kit.socks, { y: -0.19 }),
    P(C(0.0605, 0.0595, 0.03, 10, true), trim, { y: -0.04 }),
    P(C(0.041, 0.038, 0.07, 8), kit.socks, { y: -0.39 }),
    P(S(0.05, 10, 6), kit.boot, { s: [0.92, 0.68, 2.3], y: -0.432, z: 0.045 }),
    P(new THREE.BoxGeometry(0.085, 0.016, 0.215), '#1f2430', { y: -0.47, z: 0.045 }),
  ]);
  const uarm = mergeGeos(kit.longSleeves
    ? [P(C(0.058, 0.046, 0.3, 10), kit.shirt, { y: -0.14 })]
    : [P(C(0.061, 0.055, 0.16, 10), kit.shirt, { y: -0.055 }), P(C(0.062, 0.062, 0.02, 10, true), trim, { y: -0.13 }), P(C(0.047, 0.041, 0.27, 8), skin, { y: -0.15 })]);
  const farmParts = [P(S(0.043, 8, 6), armC), P(C(0.041, 0.032, 0.24, 8), armC, { y: -0.12 }), P(S(kit.gloves ? 0.054 : 0.042, 8, 6), handC, { s: [0.78, 1.15, 0.52], y: -0.272 })];
  const farmPlain = opt.flag ? mergeGeos([P(S(0.043, 8, 6), armC), P(C(0.041, 0.032, 0.24, 8), armC, { y: -0.12 }), P(S(0.042, 8, 6), handC, { s: [0.78, 1.15, 0.52], y: -0.272 })]) : null;
  if (opt.flag) {
    farmParts.push(P(C(0.008, 0.008, 0.62, 6), '#e5e7eb', { rx: 0.15, y: -0.3, z: 0.03 }));
    farmParts.push(P(new THREE.BoxGeometry(0.01, 0.22, 0.3), '#facc15', { y: -0.5, z: 0.2 }));
    farmParts.push(P(new THREE.BoxGeometry(0.012, 0.11, 0.3), '#ef4444', { y: -0.45, z: 0.2 }));
  }
  return { upper, hips, thigh, shin, uarm, farm: mergeGeos(farmParts), farmPlain };
}

const mixN = (a, b, t) => a + (b - a) * t;
function animateFigure(F, X, Z, dt, now, o = {}) {
  const dx = X - F.x; const dz = Z - F.z;
  const v = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
  F.spd += (Math.min(v, 10.5) - F.spd) * Math.min(1, dt * 7);
  if (v > 0.15) F.mdir = Math.atan2(dx, dz);
  F.x = X; F.z = Z;
  const ballDir = o.bx !== undefined ? Math.atan2(o.bx - X, o.bz - Z) : F.heading;
  let target;
  if (o.face !== undefined) target = o.face;
  else if (o.faceMove && F.spd > 0.8) target = F.mdir;
  else if (o.faceBall || F.spd < 1.6) target = ballDir;
  else if (F.spd > 4.5) target = F.mdir;
  else target = angleLerp(F.mdir, ballDir, (4.5 - F.spd) / 2.9);
  F.heading = angleLerp(F.heading, target, Math.min(1, dt * (o.kick || o.dive ? 14 : 6)));
  const amp = clamp(F.spd / 8.5, 0, 1);
  F.gA += ((F.spd > 0.35 ? 1 : 0) - F.gA) * Math.min(1, dt * 5);
  F.cyc += dt * Math.PI * 2 * Math.min(2.75, 0.85 + 0.19 * F.spd);
  const rel = F.mdir - F.heading; const fw = Math.cos(rel); const sd = Math.sin(rel);
  const g = F.gA; const ph = F.cyc;
  const A = (0.16 + 0.72 * amp) * g;
  const sL = Math.sin(ph);
  const kneeOf = (p) => (0.1 + (0.2 + 1.35 * amp) * Math.pow(Math.max(0, Math.cos(p + Math.PI / 4)), 1.6)) * g;
  const Aa = (0.18 + 0.75 * amp) * g * (0.5 + 0.5 * Math.abs(fw));
  const P = {
    th: [-sL * A * fw, sL * A * fw], tz: [sL * A * 0.45 * sd, -sL * A * 0.45 * sd],
    kn: [kneeOf(ph), kneeOf(ph + Math.PI)],
    ax: [sL * Aa, -sL * Aa], az: [0.09 + 0.06 * amp, -(0.09 + 0.06 * amp)],
    el: [-(0.3 + 1.05 * amp * g), -(0.3 + 1.05 * amp * g)],
    lean: (0.04 + 0.2 * amp * g) * (fw >= 0 ? 1 : -0.4), twist: sL * 0.14 * amp * g,
    bob: (0.012 + 0.05 * amp) * g * Math.abs(sL) + Math.sin(now * 0.0025 + F.seed) * 0.004 * (1 - g),
    roll: 0, shift: 0, lift: 0, drop: 0, rx: 0,
  };
  // brankářský střeh
  F.rd += ((typeof o.ready === 'number' ? o.ready : o.ready ? 1 : 0) - F.rd) * Math.min(1, dt * 4);
  if (F.rd > 0.01) {
    const r = F.rd;
    P.th = P.th.map((t) => t - 0.32 * r); P.kn = P.kn.map((k) => k + 0.62 * r);
    P.lean += 0.24 * r; P.ax = P.ax.map((a) => mixN(a, -0.38, r)); P.az = [mixN(P.az[0], 0.5, r), mixN(P.az[1], -0.5, r)];
    P.el = P.el.map((e) => mixN(e, -0.55, r)); P.drop += 0.08 * r;
    // pérování na špičkách ve střehu (jen když stojí)
    P.bob += Math.abs(Math.sin(now * 0.009 + F.seed)) * 0.018 * r * (1 - F.gA);
  }
  F.hold += ((o.hold ? 1 : 0) - F.hold) * Math.min(1, dt * 8);
  if (F.hold > 0.01) {
    const r = F.hold;
    P.ax = P.ax.map((a) => mixN(a, -1.05, r)); P.az = [mixN(P.az[0], 0.12, r), mixN(P.az[1], -0.12, r)]; P.el = P.el.map((e) => mixN(e, -1.15, r));
  }
  if (o.seated) {
    P.th = [-1.48, -1.48]; P.kn = [1.5, 1.5]; P.tz = [0.06, -0.06]; P.ax = [-0.35, -0.35]; P.el = [-0.95, -0.95]; P.lean = 0.12; P.twist = 0; P.bob = 0; P.drop = 0.43;
  }
  const K = o.kick;
  if (K) {
    const fi = K.foot === 'L' ? 0 : 1; const si = 1 - fi;
    let w; let thK; let knK;
    const back = 0.45 + 0.3 * K.power;
    if (now < K.tc) {
      const u = K.tc > K.t0 ? clamp((now - K.t0) / (K.tc - K.t0), 0, 1) : 1;
      w = u * u * (3 - 2 * u); thK = back; knK = 1.35;
      P.lean = mixN(P.lean, -0.06, w);
    } else {
      const u = clamp((now - K.tc) / Math.max(1, K.end - K.tc), 0, 1);
      const e1 = 1 - Math.pow(1 - Math.min(1, u * 2.6), 3);
      thK = mixN(back, -(0.75 + 0.6 * K.power), e1); knK = mixN(1.35, 0.06, Math.min(1, u * 3.2));
      w = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
      P.lean = mixN(P.lean, 0.05 - 0.12 * K.power, w);
    }
    P.th[fi] = mixN(P.th[fi], thK, w); P.kn[fi] = mixN(P.kn[fi], knK, w); P.tz[fi] *= 1 - w;
    P.th[si] = mixN(P.th[si], -0.12, w); P.kn[si] = mixN(P.kn[si], 0.32, w);
    const oa = si;
    P.az[oa] = mixN(P.az[oa], (oa === 0 ? 1 : -1) * 0.95, w); P.ax[oa] = mixN(P.ax[oa], -0.45, w);
    P.az[fi] = mixN(P.az[fi], (fi === 0 ? 1 : -1) * 0.45, w); P.ax[fi] = mixN(P.ax[fi], 0.35, w);
    P.bob *= 1 - w;
    P.twist = mixN(P.twist, (fi === 1 ? 0.22 : -0.22) * (now < K.tc ? 1 : -1), w * 0.6);
  }
  const J = o.jump;
  if (J) {
    const u = clamp((now - J.t0) / J.dur, 0, 1);
    const w = Math.sin(Math.PI * u);
    P.lift = Math.max(P.lift, w * 0.55);
    P.th = [mixN(P.th[0], -0.35, w), mixN(P.th[1], 0.1, w)]; P.kn = [mixN(P.kn[0], 0.95, w), mixN(P.kn[1], 0.55, w)];
    P.ax = P.ax.map((a) => mixN(a, -0.7, w)); P.az = [mixN(P.az[0], 0.75, w), mixN(P.az[1], -0.75, w)];
    P.lean = 0.08 + 0.45 * Math.max(0, Math.sin(Math.PI * clamp((u - 0.35) / 0.3, 0, 1)));
  }
  const DV = o.dive;
  if (DV) {
    const u = clamp((now - DV.t0) / DV.dur, 0, 1);
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    const sg = DV.sg;
    P.roll = -sg * e * 1.42; P.shift = sg * e * 0.95;
    P.lift = Math.sin(Math.PI * Math.min(1, u * 1.25)) * (DV.high ? 0.7 : 0.28) + e * 0.12;
    P.ax = [mixN(P.ax[0], -2.9, e), mixN(P.ax[1], -2.9, e)]; P.az = [mixN(P.az[0], 0.25, e), mixN(P.az[1], -0.25, e)]; P.el = P.el.map((x) => mixN(x, -0.1, e));
    P.th = [mixN(P.th[0], 0.1, e), mixN(P.th[1], -0.25, e)]; P.kn = [mixN(P.kn[0], 0.15, e), mixN(P.kn[1], 0.4, e)];
    P.lean = mixN(P.lean, 0, e); P.twist = 0; P.bob = 0; P.drop = 0;
  }
  F.celebW += ((o.celeb ? 1 : 0) - F.celebW) * Math.min(1, dt * 5);
  if (F.celebW > 0.01) {
    const w = F.celebW;
    if (o.celeb === 'scorer' || (!o.celeb && F.lastCeleb === 'scorer')) {
      P.az = [mixN(P.az[0], 1.45, w), mixN(P.az[1], -1.45, w)]; P.ax = P.ax.map((a) => mixN(a, -0.15, w)); P.el = P.el.map((x) => mixN(x, -0.05, w)); P.lean = mixN(P.lean, 0.15, w);
    } else {
      P.ax = [mixN(P.ax[0], -2.75 + Math.sin(now / 120) * 0.25, w), mixN(P.ax[1], -2.75 + Math.sin(now / 120 + 1) * 0.25, w)];
      P.az = [mixN(P.az[0], 0.3, w), mixN(P.az[1], -0.3, w)]; P.el = P.el.map((x) => mixN(x, -0.2, w));
      if (o.celeb) P.lift = Math.max(P.lift, Math.abs(Math.sin(now / 190 + F.seed)) * 0.22 * w);
    }
    if (o.celeb) F.lastCeleb = o.celeb;
  }
  const GS = o.gesture;
  if (GS === 'point') { P.ax[1] = -1.55; P.az[1] = -0.25; P.el[1] = -0.1; }
  if (GS === 'cheer') { P.ax = [-2.8, -2.8]; P.az = [0.35, -0.35]; P.el = [-0.15, -0.15]; P.lift = Math.max(P.lift, Math.abs(Math.sin(now / 200)) * 0.12); }
  if (GS === 'head') { P.ax = [-2.45, -2.45]; P.az = [0.55, -0.55]; P.el = [-2.3, -2.3]; P.lean = 0.12; }
  if (GS === 'flag') { P.ax[1] = -2.9; P.az[1] = -0.12; P.el[1] = -0.05; }
  for (let i = 0; i < 2; i++) {
    F.legs[i].rotation.set(P.th[i], 0, P.tz[i] + (i ? -1 : 1) * 0.035);
    F.knees[i].rotation.x = P.kn[i];
    F.arms[i].rotation.set(P.ax[i], 0, P.az[i]);
    F.elbows[i].rotation.x = P.el[i];
  }
  F.upper.rotation.set(P.lean, P.twist, 0);
  const h = F.heading;
  F.root.position.set(X + Math.cos(h) * P.shift, P.bob + P.lift - P.drop, Z - Math.sin(h) * P.shift);
  F.root.rotation.set(0, h, P.roll);
}

/* ---- Stadion: stupňovité tribuny se schodišti, zábradlím a střechou ---- */
function standBuild(spec, M, T) {
  const g = new THREE.Group();
  const pts = [];
  const push = (u, y) => { const l = pts[pts.length - 1]; if (!l || Math.abs(l[0] - u) > 1e-4 || Math.abs(l[1] - y) > 1e-4) pts.push([u, y]); };
  push(0, 0); push(0, spec.front);
  let u = 0; let y = spec.front;
  const rows = []; const bands = []; const tierRows = [];
  spec.tiers.forEach((t) => {
    if (t.gapU || t.gapY) {
      push(u + (t.gapU || 0), y); u += t.gapU || 0;
      bands.push({ u, y0: y, y1: y + (t.gapY || 0) });
      push(u, y + (t.gapY || 0)); y += t.gapY || 0;
    }
    const tr = [];
    for (let r = 0; r < t.rows; r++) {
      y += t.riser; push(u, y);
      const row = { u, y, tread: t.tread, riser: t.riser };
      rows.push(row); tr.push(row);
      u += t.tread; push(u, y);
    }
    tierRows.push(tr);
  });
  const topY = y; const backU = u;
  push(u, y + spec.back); push(u + 0.8, y + spec.back); push(u + 0.8, 0);
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(([a, b]) => shape.lineTo(a, b));
  const ex = new THREE.ExtrudeGeometry(shape, { depth: spec.L, bevelEnabled: false, steps: 1 });
  ex.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(-spec.L / 2, 0, -spec.edge));
  g.add(new THREE.Mesh(ex, M.concrete));
  const V = (uu, yy, s) => new THREE.Vector3(s, yy, -(spec.edge + uu));
  const nA = Math.max(2, Math.round(spec.L / 13));
  const aisles = [];
  for (let k = 1; k < nA; k++) aisles.push(-spec.L / 2 + (spec.L * k) / nA);
  const segs = [];
  let s0 = -spec.L / 2 + 0.3;
  aisles.forEach((a) => { segs.push([s0, a - 0.7]); s0 = a + 0.7; });
  segs.push([s0, spec.L / 2 - 0.3]);
  const homeQ = []; const awayQ = [];
  rows.forEach((r) => {
    const off = rnd() * 16;
    const z = -(spec.edge + r.u + 0.22);
    segs.forEach(([a, b]) => {
      const q = { p: [[a, r.y, z], [b, r.y, z], [b, r.y + 1.0, z], [a, r.y + 1.0, z]], uv: [[(a + off) / 16, 0], [(b + off) / 16, 0], [(b + off) / 16, 1], [(a + off) / 16, 1]] };
      const mid = (a + b) / 2;
      (spec.away && mid >= spec.away[0] && mid <= spec.away[1] ? awayQ : homeQ).push(q);
    });
  });
  const crowd = [];
  if (homeQ.length) { const m = new THREE.Mesh(quadsGeo(homeQ), M.crowdHome); g.add(m); crowd.push({ mesh: m, side: 'home' }); }
  if (awayQ.length) { const m = new THREE.Mesh(quadsGeo(awayQ), M.crowdAway); g.add(m); crowd.push({ mesh: m, side: 'away' }); }
  const stairs = []; const rails = [];
  aisles.forEach((a) => {
    rows.forEach((r) => {
      const gg = new THREE.BoxGeometry(1.3, r.riser / 2, r.tread / 2);
      gg.translate(a, r.y + r.riser / 4, -(spec.edge + r.u + r.tread * 0.75));
      stairs.push(gg);
    });
    tierRows.forEach((tr) => {
      if (tr.length < 2) return;
      const f = tr[0]; const l = tr[tr.length - 1];
      rails.push(beamGeo(V(f.u + 0.1, f.y + 0.95, a), V(l.u + l.tread * 0.9, l.y + 0.95, a), 0.05));
      for (let i = 0; i < tr.length; i += 3) rails.push(beamGeo(V(tr[i].u + 0.4, tr[i].y, a), V(tr[i].u + 0.4, tr[i].y + 0.95, a), 0.04));
    });
  });
  const f0 = rows[0];
  rails.push(beamGeo(V(0.06, f0.y + 0.95, -spec.L / 2), V(0.06, f0.y + 0.95, spec.L / 2), 0.06));
  for (let s = -spec.L / 2; s <= spec.L / 2; s += 2.5) rails.push(beamGeo(V(0.06, f0.y - f0.riser, s), V(0.06, f0.y + 0.95, s), 0.04));
  bands.forEach((bd) => {
    const r1 = rows.find((r) => r.u >= bd.u - 1e-3);
    if (r1) rails.push(beamGeo(V(bd.u + 0.08, r1.y + 0.95, -spec.L / 2), V(bd.u + 0.08, r1.y + 0.95, spec.L / 2), 0.06));
  });
  if (stairs.length) g.add(new THREE.Mesh(mergeGeos(stairs), M.stairs));
  g.add(new THREE.Mesh(mergeGeos(rails), M.rail));
  // VIP lóže a LED pás na čele horní tribuny
  bands.forEach((bd) => {
    const z = -(spec.edge + bd.u) + 0.03;
    const hh = bd.y1 - bd.y0;
    const a = -spec.L / 2 + 1; const b = spec.L / 2 - 1;
    const yv = bd.y0 + hh * 0.08; const ym = bd.y0 + hh * 0.6; const yt = bd.y1 - hh * 0.06;
    g.add(new THREE.Mesh(quadsGeo([{ p: [[a, yv, z], [b, yv, z], [b, ym, z], [a, ym, z]], uv: [[0, 0], [(b - a) / 6, 0], [(b - a) / 6, 1], [0, 1]] }]), M.vip));
    g.add(new THREE.Mesh(quadsGeo([{ p: [[a, ym + 0.15, z], [b, ym + 0.15, z], [b, yt, z], [a, yt, z]], uv: [[0, 0], [(b - a) / 30, 0], [(b - a) / 30, 1], [0, 1]] }]), M.ribbon));
  });
  // střecha s ocelovou konstrukcí a světelným pásem
  if (spec.roof) {
    const yB = topY + spec.back + 1.3; const yF = yB + spec.roof.rise;
    const fU = spec.roof.front; const bU = backU + 0.8;
    const roofParts = [beamGeo(V(bU, yB, 0), V(fU, yF, 0), spec.L + 3, 0.35)];
    g.add(new THREE.Mesh(mergeGeos(roofParts), M.roof));
    const steel = [beamGeo(V(fU, yF - 0.35, -spec.L / 2 - 1.5), V(fU, yF - 0.35, spec.L / 2 + 1.5), 1.15, 0.4)];
    const nT = Math.max(3, Math.round(spec.L / 16));
    for (let k = 0; k <= nT; k++) {
      const s = -spec.L / 2 + (spec.L * k) / nT;
      const top = V(bU + 0.2, yB + 5.5, s);
      steel.push(beamGeo(V(bU + 0.4, 0, s), top, 0.7));
      steel.push(beamGeo(top, V(fU, yF + 0.2, s), 0.32));
      const mid = V((bU + fU) / 2, (yB + yF) / 2 + 0.2, s);
      steel.push(beamGeo(top, mid, 0.22));
      steel.push(beamGeo(V(bU, yB + 0.2, s), V((bU * 0.7 + fU * 0.3), yB * 0.7 + yF * 0.3 + 2.4, s), 0.2));
    }
    g.add(new THREE.Mesh(mergeGeos(steel), M.steel));
    g.add(new THREE.Mesh(beamGeo(V(fU - 0.25, yF - 1.05, -spec.L / 2), V(fU - 0.25, yF - 1.05, spec.L / 2), 0.2, 0.12), M.lightStrip));
  }
  if (spec.rot) g.rotation.y = spec.rot;
  return { group: g, crowd, topY, backU, rows, segs };
}

function buildGoal3D(sign, netTex) {
  const group = new THREE.Group();
  const W = 7.32; const H = 2.44; const D = 2.0; const Hb = 2.2; const r = 0.06;
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.05 });
  const steelM = new THREE.MeshLambertMaterial({ color: 0x9aa3b2 });
  const add = (geo, mat, sh) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!sh; group.add(m); return m; };
  const post = new THREE.CylinderGeometry(r, r, H + r, 16);
  const p1 = add(post, white, true); p1.position.set(0, (H + r) / 2, -(W / 2 + r));
  const p2 = add(post, white, true); p2.position.set(0, (H + r) / 2, W / 2 + r);
  const bar = add(new THREE.CylinderGeometry(r, r, W + 4 * r, 16), white, true); bar.rotation.x = Math.PI / 2; bar.position.set(0, H + r, 0);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const st = [
    beamGeo(v(D, 0.02, -W / 2), v(D, 0.02, W / 2), 0.035), beamGeo(v(D, Hb, -W / 2), v(D, Hb, W / 2), 0.035),
    beamGeo(v(D, 0, -W / 2), v(D, Hb, -W / 2), 0.035), beamGeo(v(D, 0, W / 2), v(D, Hb, W / 2), 0.035),
    beamGeo(v(0.05, 0.02, -W / 2), v(D, 0.02, -W / 2), 0.03), beamGeo(v(0.05, 0.02, W / 2), v(D, 0.02, W / 2), 0.03),
    beamGeo(v(0.05, H, -W / 2), v(D, Hb, -W / 2), 0.03), beamGeo(v(0.05, H, W / 2), v(D, Hb, W / 2), 0.03),
  ];
  add(mergeGeos(st), steelM, true);
  const netMat = new THREE.MeshLambertMaterial({ map: netTex, transparent: true, opacity: 0.92, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: false });
  const M = 0.12;
  const back = new THREE.PlaneGeometry(W, Hb, 14, 6);
  back.rotateY(Math.PI / 2); back.translate(D, Hb / 2, 0);
  const uvA = back.attributes.uv.array;
  for (let i = 0; i < uvA.length; i += 2) { uvA[i] *= W / M; uvA[i + 1] *= Hb / M; }
  const backMesh = add(back, netMat, false);
  const base = Float32Array.from(back.attributes.position.array);
  const roof = quadsGeo([
    { p: [[0.03, H, -W / 2], [D, Hb, -W / 2], [D, Hb, W / 2], [0.03, H, W / 2]], uv: [[0, 0], [D / M, 0], [D / M, W / M], [0, W / M]] },
    { p: [[0.03, 0, -W / 2], [D, 0, -W / 2], [D, Hb, -W / 2], [0.03, H, -W / 2]], uv: [[0, 0], [D / M, 0], [D / M, Hb / M], [0, H / M]] },
    { p: [[0.03, 0, W / 2], [0.03, H, W / 2], [D, Hb, W / 2], [D, 0, W / 2]], uv: [[0, 0], [0, H / M], [D / M, Hb / M], [D / M, 0]] },
  ]);
  add(roof, netMat, false);
  group.position.set(sign * 52.5, 0, 0);
  if (sign < 0) group.rotation.y = Math.PI;
  return { group, back: backMesh, base, W, Hb, D, sign, bulged: false };
}

function buildDugout(mat, kitHex, subs, x0) {
  // lavička: podlaha, stěny, sedačky a sedící náhradníci sloučení do jedné geometrie
  const parts = [];
  const box = (sx, sy, sz, x, y, z, hex) => geoPart(new THREE.BoxGeometry(sx, sy, sz), hex, { x, y, z });
  parts.push(box(7.2, 0.12, 2.0, 0, 0.06, 0, '#374151'));
  parts.push(box(7.2, 1.75, 0.08, 0, 0.9, 0.98, '#1f2937'));
  parts.push(box(0.08, 1.75, 2.0, -3.6, 0.9, 0, '#1f2937'));
  parts.push(box(0.08, 1.75, 2.0, 3.6, 0.9, 0, '#1f2937'));
  parts.push(box(7.3, 0.08, 0.08, 0, 1.8, -0.98, '#94a3b8'));
  const seat = mixHex(kitHex, '#111827', 0.35);
  for (let i = 0; i < 9; i++) {
    const sx = -3.1 + i * 0.775;
    parts.push(box(0.55, 0.08, 0.48, sx, 0.47, 0.35, seat));
    parts.push(box(0.55, 0.62, 0.08, sx, 0.78, 0.62, seat));
  }
  subs.forEach((sb, i) => {
    const F = makeFigure(mat, sb.look, sb.kit, null, { lite: true, noShadow: true, scale: sb.scale || 1 });
    animateFigure(F, 0, 0, 0, 0, { seated: true, face: Math.PI });
    F.root.position.set(-3.1 + i * 0.775, F.root.position.y, 0.42);
    F.root.rotation.set(0, Math.PI, 0);
    F.root.updateMatrixWorld(true);
    F.meshes.forEach((m) => { const gg = m.geometry.clone(); gg.applyMatrix4(m.matrixWorld); parts.push(gg); m.geometry.dispose(); });
  });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeGeos(parts), mat));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 7.3, 18, 1, true, Math.PI / 2, 1.05), new THREE.MeshLambertMaterial({ color: 0xbfd7ea, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  roof.rotation.z = Math.PI / 2;
  roof.position.set(0, 0, 0.98);
  g.add(roof);
  g.position.set(x0, 0, 38.9);
  return g;
}

function makeFigure(mat, look, kit, numMat, opt = {}) {
  const parts = figureParts(look, kit, opt);
  const root = new THREE.Group();
  const pelvis = new THREE.Group(); pelvis.position.y = 0.93; root.add(pelvis);
  const meshes = [];
  const mk = (geo, parent, shadow) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!shadow && !opt.noShadow; parent.add(m); meshes.push(m); return m; };
  mk(parts.hips, pelvis, true);
  const upper = new THREE.Group(); upper.position.y = 0.1; pelvis.add(upper);
  mk(parts.upper, upper, true);
  if (numMat && opt.numGeo) { const n = new THREE.Mesh(opt.numGeo, numMat); n.position.set(0, 0.3, -0.116); n.rotation.y = Math.PI; upper.add(n); }
  const legs = []; const knees = []; const arms = []; const elbows = [];
  [1, -1].forEach((sx, i) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.092, 0, 0); pelvis.add(hip);
    mk(i ? parts.thigh : parts.thigh.clone(), hip, true);
    const knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee);
    mk(i ? parts.shin : parts.shin.clone(), knee, true);
    legs.push(hip); knees.push(knee);
    const sh = new THREE.Group(); sh.position.set(sx * 0.205, 0.405, 0); upper.add(sh);
    mk(i ? parts.uarm : parts.uarm.clone(), sh, true);
    const el = new THREE.Group(); el.position.y = -0.285; sh.add(el);
    mk(i ? parts.farm : parts.farmPlain || parts.farm.clone(), el, false);
    arms.push(sh); elbows.push(el);
  });
  const s = opt.scale || 1; const bw = look.bw || 1;
  root.scale.set(s * bw, s, s * bw);
  return { root, pelvis, upper, legs, knees, arms, elbows, meshes, s, x: 0, z: 0, heading: 0, mdir: 0, spd: 0, cyc: rnd() * 6.28, gA: 0, seed: rnd() * 10, rd: 0, hold: 0, celebW: 0 };
}

function angleLerp(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}


export {
  wX, wZ, SKIN_TONES, HAIR_TONES, can3D, texFromCanvas, pitchTexture, crowdTexture, boardTexture, numberTexture, ballTexture,
  glowTexture, grassDetailTexture, pitchRoughTexture, netTexture, skyTexture, vipTexture, lampTexture, flagTexture, drawScreen,
  BALL_R, seededRng, lookOf, geoPaint, geoPart, mergeGeos, beamGeo, quadsGeo, hairParts, figureParts, mixN, animateFigure,
  standBuild, buildGoal3D, buildDugout, makeFigure, angleLerp, clamp, rnd,
};
