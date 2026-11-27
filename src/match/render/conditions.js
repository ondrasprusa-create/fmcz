/* Podmínky zápasu: denní doba a počasí podle data (české podnebí) – deterministicky pro daný zápas,
   aby se při znovuotevření nezměnily. */

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * @returns { night: bool, weather: 'clear'|'cloudy'|'rain'|'snow'|'fog', label }
 */
export function matchConditions(match, dateIso, venue = 'stadium') {
  const r = rng(hash(`${match.fixtureId ?? ''}|${match.homeId}|${match.awayId}|${dateIso || ''}`));
  const d = dateIso ? new Date(dateIso) : null;
  const month = d && !Number.isNaN(d.getTime()) ? d.getMonth() + 1 : 9;
  const wd = d && !Number.isNaN(d.getTime()) ? d.getDay() : 6;
  const winter = month === 12 || month <= 2;
  const lateAutumn = month === 11 || month === 3;
  // večerní zápasy: uprostřed týdne téměř vždy, v zimě brzy tma
  const pNight = wd >= 2 && wd <= 4 ? 0.9 : winter ? 0.75 : lateAutumn ? 0.6 : month >= 6 && month <= 8 ? 0.35 : 0.5;
  // vesnické a malé hřiště: hraje se hlavně o víkendu odpoledne
  const night = r() < (venue === 'village' ? pNight * 0.25 : venue === 'small' ? pNight * 0.45 : pNight);
  const pSnow = winter ? 0.28 : month === 3 || month === 11 ? 0.08 : 0;
  const pRain = winter ? 0.12 : month >= 4 && month <= 5 ? 0.26 : month >= 6 && month <= 8 ? 0.2 : 0.3;
  const pFog = (month >= 10 || month <= 2) ? (night ? 0.14 : 0.08) : 0.02;
  const x = r();
  let weather = 'clear';
  if (x < pSnow) weather = 'snow';
  else if (x < pSnow + pRain) weather = 'rain';
  else if (x < pSnow + pRain + pFog) weather = 'fog';
  else if (x < pSnow + pRain + pFog + 0.25) weather = 'cloudy';
  const label = { clear: night ? 'Jasný večer' : 'Slunečno', cloudy: 'Zataženo', rain: 'Déšť', snow: 'Sněžení', fog: 'Mlha' }[weather];
  return { night, weather, label, month };
}
