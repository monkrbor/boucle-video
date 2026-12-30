// Logique pure, sans DOM ni lecteur : testée par tests.html.

// 0.25 → 2 par pas de 0.25, puis 2.5 → 8 par pas de 0.5.
function buildSpeeds() {
  const speeds = [];
  for (let v = 0.25; v <= 2; v += 0.25) speeds.push(v);
  for (let v = 2.5; v <= 8; v += 0.5) speeds.push(v);
  return speeds;
}

const SPEEDS = buildSpeeds();

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// direction : +1 (plus vite) ou -1 (plus lent). Une vitesse inconnue repart de x1.
function stepSpeed(current, direction) {
  let i = SPEEDS.indexOf(current);
  if (i < 0) i = SPEEDS.indexOf(1);
  return SPEEDS[clamp(i + direction, 0, SPEEDS.length - 1)];
}

// Renvoie le temps où revenir (A), ou null s'il n'y a rien à faire.
// Sans A : début de la vidéo. Sans B : fin de la vidéo.
// Avant A (boucle activée plus tôt, recul de 5 s…) : retour à A aussi.
function loopTarget(time, a, b, duration) {
  const start = a == null ? 0 : a;
  const end = Math.min(b == null ? duration : b, duration);
  if (!(end > start)) return null; // durée inconnue, ou A après B
  // 0,25 s de marge : après un saut à A, le lecteur peut se poser juste avant.
  return time >= end || time < start - 0.25 ? start : null;
}

// Compteur de la boucle : « 1 répétition », « 3 répétitions ».
function countLabel(n) {
  return n + (n > 1 ? ' répétitions' : ' répétition');
}

// "ss", "m:ss" ou "h:mm:ss" (décimales avec . ou ,) → secondes ; null si le texte est invalide.
function parseTime(text) {
  const m = /^(?:(?:(\d+):)?(\d+):)?(\d+(?:[.,]\d+)?)$/.exec(text.trim());
  if (!m) return null;
  const [h, min, s] = [Number(m[1] || 0), Number(m[2] || 0), Number(m[3].replace(',', '.'))];
  if (m[2] != null && s >= 60) return null; // 1:75 est une faute de frappe
  if (m[1] != null && min >= 60) return null;
  return h * 3600 + min * 60 + s;
}

// Secondes → "mm:ss", ou "h:mm:ss" au-delà d'une heure.
function formatTime(seconds) {
  const s = Math.floor(seconds);
  const pad = (n) => String(n).padStart(2, '0');
  const ms = pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
  return s >= 3600 ? Math.floor(s / 3600) + ':' + ms : ms;
}

// Accepte youtube.com/watch?v=…, youtu.be/…, youtube.com/shorts/… et /live/… ; null sinon.
function extractId(input) {
  let url;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, '');
  let id = null;
  if (host === 'youtu.be') id = url.pathname.slice(1);
  else if (host === 'youtube.com') {
    const path = /^\/(?:shorts|live)\/([^/]+)/.exec(url.pathname);
    id = path ? path[1] : url.searchParams.get('v');
  }
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}
