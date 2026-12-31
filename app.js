// Appli web Boucle Vidéo : le lecteur YouTube intégré (IFrame API), les vidéos récentes,
// et le même panneau que l'appli Android et le favori (boucle.js) : boucle A/B, vitesse, notes, groupes.
// Le lecteur intégré plafonne la vitesse à x2.

const $ = (id) => document.getElementById(id);
const MAX_RECENT = 12;
let videoId = null;
let player = null;
let ready = false;
let maxRate = 2; // la plus haute vitesse annoncée par le lecteur
let sentRate = null; // dernière vitesse envoyée au lecteur (il ne la renvoie pas toujours telle quelle)
let sentAt = 0;

// Le lecteur YouTube vu comme une <video> : c'est ce qu'attend le panneau.
const media = {
  get currentTime() { return player.getCurrentTime(); },
  set currentTime(t) { player.seekTo(t, true); },
  get duration() { return player.getDuration(); },
  get paused() { return ![YT.PlayerState.PLAYING, YT.PlayerState.BUFFERING].includes(player.getPlayerState()); },
  get ended() { return player.getPlayerState() === YT.PlayerState.ENDED; },
  get playbackRate() { return sentRate == null ? player.getPlaybackRate() : sentRate; },
  set playbackRate(rate) {
    sentRate = rate;
    sentAt = Date.now();
    player.setPlaybackRate(rate);
  },
  // Vitesse réellement jouée, une fois que le lecteur a eu le temps de répondre.
  get actualRate() { return Date.now() - sentAt < 1500 ? null : player.getPlaybackRate(); },
  play() { player.playVideo(); },
  pause() { player.pauseVideo(); },
};

// --- Vidéos récentes (localStorage) ----------------------------------------------

function recents() {
  try {
    const list = JSON.parse(localStorage.getItem('boucle:recents'));
    return Array.isArray(list) ? list.filter((r) => r && /^[\w-]{11}$/.test(r.id)) : [];
  } catch {
    return [];
  }
}

function remember(id, title) {
  const old = recents().find((r) => r.id === id);
  const list = recents().filter((r) => r.id !== id);
  list.unshift({ id, title: title || (old && old.title) || '' });
  try { localStorage.setItem('boucle:recents', JSON.stringify(list.slice(0, MAX_RECENT))); } catch {}
  renderRecent();
}

function forget(id) {
  try { localStorage.setItem('boucle:recents', JSON.stringify(recents().filter((r) => r.id !== id))); } catch {}
  renderRecent();
}

function renderRecent() {
  const list = recents().filter((r) => r.id !== videoId);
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
    };
    const remove = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', className: 'recent-remove', ariaLabel: 'Retirer ' + (r.title || r.id) });
    remove.onclick = () => forget(r.id);
    const li = document.createElement('li');
    li.append(open, remove);
    return li;
  }));
}

// --- Lecteur YouTube -----------------------------------------------------------

const apiReady = new Promise((resolve) => {
  window.onYouTubeIframeAPIReady = resolve;
});

function loadApi() {
  if ($('yt-api')) return;
  const script = Object.assign(document.createElement('script'), { id: 'yt-api', src: 'https://www.youtube.com/iframe_api' });
  script.onerror = () => {
    $('open-error').textContent = 'Impossible de charger le lecteur YouTube. Vérifie ta connexion.';
    $('open-error').hidden = false;
  };
  document.head.append(script);
}

async function openVideo(id, how) {
  videoId = id;
  if (how === 'push') history.pushState({ id }, '', '?v=' + id);
  else if (how === 'replace') history.replaceState({ id }, '', '?v=' + id);
  $('player-zone').hidden = false;
  $('welcome').hidden = true;
  $('title').textContent = (recents().find((r) => r.id === id) || {}).title || '';
  remember(id);
  scrollTo(0, 0);
  panel.tick(); // le panneau charge tout de suite A, B, la vitesse et les notes de cette vidéo

  loadApi();
  await apiReady;
  if (player) {
    sentRate = null;
    player.loadVideoById(id);
    return;
  }
  player = new YT.Player('player', {
    videoId: id,
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady: () => {
        maxRate = Math.max(...(player.getAvailablePlaybackRates() || [2]));
        ready = true;
      },
      onStateChange: (e) => {
        if (e.data !== YT.PlayerState.PLAYING) return;
        sentRate = null; // le lecteur remet x1 à chaque nouvelle vidéo : le panneau renverra sa vitesse
        const title = (player.getVideoData() || {}).title;
        if (title && videoId) {
          $('title').textContent = title;
          remember(videoId, title);
        }
      },
      // Vitesse changée ailleurs (menu du lecteur, remise à x1) : le panneau renverra la sienne.
      onPlaybackRateChange: (e) => {
        if (e.data !== sentRate) sentRate = null;
      },
    },
  });
}

function closeVideo() {
  videoId = null;
  if (ready) player.stopVideo();
  $('player-zone').hidden = true;
  $('welcome').hidden = false;
  renderRecent();
}

const panel = startBoucle({
  mount: $('panel-mount'),
  media: () => (ready && videoId ? media : null),
  currentId: () => videoId,
  title: () => (ready && (player.getVideoData() || {}).title) || $('title').textContent,
  openVideo: (id) => openVideo(id, 'push'),
  maxSpeed: () => maxRate,
});

// --- Arrivée sur la page ---------------------------------------------------------

$('open').onsubmit = (e) => {
  e.preventDefault();
  const id = extractId($('url').value);
  $('open-error').textContent = "Ce lien n'est pas une vidéo YouTube.";
  $('open-error').hidden = !!id;
  if (!id) return;
  $('url').value = '';
  $('url').blur();
  openVideo(id, 'push');
};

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

renderRecent();
const first = idFromPage();
if (first) openVideo(first, 'replace');

if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
