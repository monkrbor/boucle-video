// Logique pure, sans DOM ni lecteur : testée par tests.html.

// Vitesse réglable de x0.25 à x8, au centième près (boutons de 0,05 et 0,10).
const MIN_SPEED = 0.25;
const MAX_SPEED = 8;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Arrondi au centième : 1 + 0,05 + 0,05 donne 1.1, pas 1.1000000000000003.
const round2 = (n) => Math.round(n * 100) / 100;

function isSpeed(value) {
  return typeof value === 'number' && value >= MIN_SPEED && value <= MAX_SPEED;
}

// delta : +0.05, −0.10… ; max : la vitesse la plus haute que le lecteur accepte.
function nudgeSpeed(speed, delta, max) {
  return clamp(round2((isSpeed(speed) ? speed : 1) + delta), MIN_SPEED, max || MAX_SPEED);
}

// "1.5", "1,5", "x1.5" → 1.5 ; null si ce n'est pas une vitesse permise.
function parseSpeed(text) {
  const m = /^x?\s*(\d+(?:[.,]\d+)?)$/i.exec(String(text).trim());
  const speed = m && round2(Number(m[1].replace(',', '.')));
  return isSpeed(speed) ? speed : null;
}

// À la française : x1,25.
function formatSpeed(speed) {
  return 'x' + String(round2(speed)).replace('.', ',');
}

// Groupes de favoris (localStorage, clé boucle:groupes) :
// [{ id, name, items: [{ id, video, title, note, a, b, speed }] }]. Tout ce qui est abîmé est écarté.
function readGroups(json) {
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    return [];
  }
  const text = (v) => (typeof v === 'string' ? v : '');
  const time = (v) => (typeof v === 'number' && v >= 0 ? v : null);
  return (Array.isArray(data) ? data : []).filter((g) => g && text(g.id) && text(g.name)).map((g) => ({
    id: g.id,
    name: g.name,
    items: (Array.isArray(g.items) ? g.items : []).filter((i) => i && text(i.id) && /^[\w-]{11}$/.test(i.video)).map((i) => ({
      id: i.id, video: i.video, title: text(i.title), note: text(i.note), a: time(i.a), b: time(i.b), speed: isSpeed(i.speed) ? i.speed : 1,
    })),
  }));
}

// Identifiant court, assez unique pour les groupes et favoris d'un appareil.
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// « 00:10 → 00:12 · x1.5 » ; sans A ni B : toute la vidéo.
function loopLabel(item) {
  const range = item.a == null && item.b == null ? 'Vidéo entière'
    : (item.a == null ? 'début' : formatTime(item.a)) + ' → ' + (item.b == null ? 'fin' : formatTime(item.b));
  return range + ' · ' + formatSpeed(item.speed);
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
