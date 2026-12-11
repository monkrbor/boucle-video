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

// "mm:ss" ou "mm:ss.d" → secondes ; null si le texte est invalide.
function parseTime(text) {
  const m = /^(\d+):([0-5]?\d(?:\.\d+)?)$/.exec(text.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function formatTime(seconds) {
  const s = Math.floor(seconds);
  const pad = (n) => String(n).padStart(2, '0');
  return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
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
