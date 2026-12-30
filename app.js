// Appli web Boucle Vidéo : lecteur YouTube intégré (IFrame API), boucle A/B, vitesse, notes, vidéos récentes.
// La logique pure (vitesses, boucle, temps, ID) vient de logic.js, partagée avec le favori et l'appli Android.
// Le lecteur intégré plafonne la vitesse à x2 : les vitesses proposées sont celles qu'il annonce.

const $ = (id) => document.getElementById(id);
const BACK_SECONDS = 5;
const MAX_RECENT = 12;
const state = { id: null, a: null, b: null, speed: lastSpeed(), loop: false, notes: '' };
let player = null;
let ready = false;
let count = 0; // retours au début du passage depuis que la boucle est activée
let loading = true; // vidéo en chargement : le lecteur remet x1 tout seul, ce n'est pas un choix
let speeds = [1]; // vitesses acceptées par le lecteur, dans l'ordre de SPEEDS

// --- Sauvegarde (localStorage) : même format par vidéo que le favori ---------

// Vitesse en cours, gardée d'une vidéo à l'autre (même après fermeture de l'appli).
function lastSpeed() {
  try {
    const speed = Number(localStorage.getItem('boucle:vitesse'));
    return SPEEDS.includes(speed) ? speed : 1;
  } catch {
    return 1;
  }
}

function save() {
  if (!state.id) return;
  try {
    localStorage.setItem('boucle:' + state.id, JSON.stringify({ a: state.a, b: state.b, speed: state.speed, notes: state.notes }));
    localStorage.setItem('boucle:vitesse', String(state.speed));
  } catch {}
}

function restore(id) {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem('boucle:' + id)) || {};
  } catch {}
  const time = (v) => (typeof v === 'number' && v >= 0 ? v : null);
  state.a = time(saved.a);
  state.b = time(saved.b);
  if (SPEEDS.includes(saved.speed)) state.speed = saved.speed; // sinon : la vitesse en cours continue
  state.notes = typeof saved.notes === 'string' ? saved.notes : '';
}

function recents() {
  try {
    const list = JSON.parse(localStorage.getItem('boucle:recents'));
    return Array.isArray(list) ? list.filter((r) => r && extractId('https://youtu.be/' + r.id)) : [];
  } catch {
    return [];
  }
}

function remember(id, title) {
  const list = recents().filter((r) => r.id !== id);
  const old = recents().find((r) => r.id === id);
  list.unshift({ id, title: title || (old && old.title) || '' });
  try { localStorage.setItem('boucle:recents', JSON.stringify(list.slice(0, MAX_RECENT))); } catch {}
  renderRecent();
}

function forget(id) {
  try { localStorage.setItem('boucle:recents', JSON.stringify(recents().filter((r) => r.id !== id))); } catch {}
  renderRecent();
}

// --- Lecteur YouTube -----------------------------------------------------------

const apiReady = new Promise((resolve) => {
  window.onYouTubeIframeAPIReady = resolve;
});

function loadApi() {
  if (document.getElementById('yt-api')) return;
  const script = Object.assign(document.createElement('script'), { id: 'yt-api', src: 'https://www.youtube.com/iframe_api' });
  script.onerror = () => showWarning('Impossible de charger le lecteur YouTube. Vérifie ta connexion.');
  document.head.append(script);
}

async function openVideo(id, how) {
  state.id = id;
  state.loop = false;
  count = 0;
  restore(id);
  if (how === 'push') history.pushState({ id }, '', '?v=' + id);
  else if (how === 'replace') history.replaceState({ id }, '', '?v=' + id);
  $('player-zone').hidden = false;
  $('welcome').hidden = true;
  $('title').textContent = (recents().find((r) => r.id === id) || {}).title || '';
  $('notes').value = state.notes;
  remember(id);
  render();

  loading = true;
  loadApi();
  await apiReady;
  if (player) {
    player.loadVideoById(id);
    return;
  }
  player = new YT.Player('player', {
    videoId: id,
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady: () => {
        ready = true;
        const rates = player.getAvailablePlaybackRates() || [1];
        speeds = SPEEDS.filter((s) => rates.includes(s));
        if (!speeds.length) speeds = [1];
        applySpeed();
        render();
      },
      onStateChange: (e) => {
        if (e.data === YT.PlayerState.PLAYING) {
          loading = false;
          applySpeed(); // le lecteur remet x1 à chaque nouvelle vidéo
          const title = (player.getVideoData() || {}).title;
          if (title && state.id) {
            $('title').textContent = title;
            remember(state.id, title);
          }
        }
        // Fin de la vidéo avec la boucle sans B : on repart de A.
        if (e.data === YT.PlayerState.ENDED && state.loop) {
          count++;
          renderCount();
          player.seekTo(state.a || 0, true);
          player.playVideo();
        }
        renderPlay();
      },
      // Vitesse choisie dans le menu du lecteur : on la garde.
      onPlaybackRateChange: (e) => {
        if (loading) return applySpeed();
        if (SPEEDS.includes(e.data) && e.data !== state.speed) {
          state.speed = e.data;
          save();
          render();
        }
      },
    },
  });
}

function closeVideo() {
  state.id = null;
  if (player && ready) player.stopVideo();
  $('player-zone').hidden = true;
  $('welcome').hidden = false;
}

function applySpeed() {
  if (!ready) return;
  // Vitesse retenue au-delà du lecteur (x2) : on prend la plus haute qu'il accepte.
  const speed = speeds.includes(state.speed) ? state.speed : speeds.filter((s) => s <= state.speed).pop() || 1;
  if (player.getPlaybackRate() !== speed) player.setPlaybackRate(speed);
  state.speed = speed;
}

// --- Actions -------------------------------------------------------------------

const now = () => (ready ? player.getCurrentTime() : 0);

function setPoint(key, seconds) {
  state[key] = seconds;
  count = 0; // nouveau passage : le compteur repart de zéro
  save();
  render();
}

function step(direction) {
  const i = speeds.indexOf(state.speed);
  state.speed = speeds[clamp((i < 0 ? speeds.indexOf(1) : i) + direction, 0, speeds.length - 1)];
  save();
  applySpeed();
  render();
}

function toggleLoop() {
  state.loop = !state.loop;
  if (state.loop) count = 0;
  render();
  tick(); // avant A ou après B : saut immédiat
}

function togglePlay() {
  if (!ready) return;
  if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
  else player.playVideo();
}

function seekBack() {
  if (ready) player.seekTo(Math.max(0, now() - BACK_SECONDS), true);
}

function tick() {
  if (!ready || !state.loop || !state.id) return;
  // On repart un peu avant la fin, sinon le lecteur affiche ses suggestions.
  const time = now();
  const target = loopTarget(time, state.a, state.b, player.getDuration() - 0.3);
  if (target == null) return;
  if (target < time) { // retour au début du passage (pas le saut en avant vers A)
    count++;
    renderCount();
  }
  player.seekTo(target, true);
}

// --- Affichage -----------------------------------------------------------------

function showWarning(text) {
  $('warning').textContent = text;
}

function render() {
  $('time-a').value = state.a == null ? '' : formatTime(state.a);
  $('time-b').value = state.b == null ? '' : formatTime(state.b);
  $('speed').textContent = 'x' + state.speed;
  $('slower').disabled = state.speed <= speeds[0];
  $('faster').disabled = state.speed >= speeds[speeds.length - 1];
  $('loop').textContent = state.loop ? 'Boucle on' : 'Boucle off';
  $('loop').setAttribute('aria-pressed', String(state.loop));
  renderCount();
  const bad = state.a != null && state.b != null && state.a >= state.b;
  $('time-a').classList.toggle('bad', bad);
  $('time-b').classList.toggle('bad', bad);
  showWarning(bad ? 'A doit être avant B.' : '');
  renderPlay();
}

function renderCount() {
  $('count').textContent = countLabel(count);
  $('count').hidden = !state.loop && count === 0;
}

function renderPlay() {
  const playing = ready && player.getPlayerState() === YT.PlayerState.PLAYING;
  $('play').textContent = playing ? 'Pause' : 'Lecture';
}

function renderRecent() {
  const list = recents().filter((r) => r.id !== state.id);
  $('recent-zone').hidden = !list.length;
  $('recent').replaceChildren(...list.map((r) => {
    const open = Object.assign(document.createElement('a'), { href: '?v=' + r.id, className: 'recent-open' });
    open.append(
      Object.assign(document.createElement('img'), {
        src: 'https://i.ytimg.com/vi/' + r.id + '/mqdefault.jpg', alt: '', loading: 'lazy', width: 160, height: 90,
        onerror() { this.onerror = null; this.src = 'icon.svg'; this.className = 'no-thumb'; }, // miniature absente (hors ligne) : icône de l'appli
      }),
      Object.assign(document.createElement('span'), { textContent: r.title || 'Vidéo ' + r.id }),
    );
    open.onclick = (e) => {
      e.preventDefault();
      openVideo(r.id, 'push');
      scrollTo(0, 0);
    };
    const remove = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', className: 'recent-remove', ariaLabel: 'Retirer ' + (r.title || r.id) });
    remove.onclick = () => forget(r.id);
    const li = document.createElement('li');
    li.append(open, remove);
    return li;
  }));
}

// --- Événements ----------------------------------------------------------------

$('open').onsubmit = (e) => {
  e.preventDefault();
  const id = extractId($('url').value);
  $('open-error').hidden = !!id;
  if (!id) return;
  $('url').value = '';
  $('url').blur();
  openVideo(id, 'push');
};

$('set-a').onclick = () => ready && setPoint('a', now());
$('set-b').onclick = () => ready && setPoint('b', now());
[['a', 'time-a'], ['b', 'time-b']].forEach(([key, id]) => {
  $(id).onchange = () => {
    const text = $(id).value.trim();
    if (text === '') return setPoint(key, null); // champ vidé : point supprimé
    const seconds = parseTime(text);
    if (seconds == null) render(); // saisie invalide : on remet l'ancienne valeur
    else setPoint(key, seconds);
  };
});
$('loop').onclick = toggleLoop;
$('play').onclick = togglePlay;
$('back').onclick = seekBack;
$('slower').onclick = () => step(-1);
$('faster').onclick = () => step(1);
$('notes').oninput = () => {
  state.notes = $('notes').value;
  save();
};
$('stamp').onclick = () => {
  const notes = $('notes');
  notes.setRangeText('[' + formatTime(now()) + '] ', notes.selectionStart, notes.selectionEnd, 'end');
  notes.oninput();
  notes.focus();
};

const shortcuts = { b: seekBack, l: toggleLoop, p: togglePlay, u: () => step(1), j: () => step(-1) };
document.addEventListener('keydown', (e) => {
  if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey || !state.id) return;
  const action = shortcuts[(e.key || '').toLowerCase()];
  if (!action) return;
  e.preventDefault(); // sinon le navigateur imprime (P), ouvre la source (U), les téléchargements (J)…
  action();
});

// Lien d'arrivée : ?v=ID, ou partage vers l'appli installée (?url=… ou ?text=… contenant le lien).
function idFromPage() {
  const params = new URLSearchParams(location.search);
  if (/^[\w-]{11}$/.test(params.get('v') || '')) return params.get('v');
  for (const value of [params.get('url'), params.get('text')]) {
    const link = /https?:\/\/\S+/.exec(value || '');
    const id = link && extractId(link[0]);
    if (id) return id;
  }
  return null;
}

window.addEventListener('popstate', () => {
  const id = idFromPage();
  if (id) openVideo(id);
  else closeVideo();
});

setInterval(tick, 100);
renderRecent();
const first = idFromPage();
if (first) openVideo(first, 'replace');

if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
