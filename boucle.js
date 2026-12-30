// Panneau injecté dans youtube.com par le favori (voir index.html).
// Le favori contient logic.js suivi de ce fichier : SPEEDS, loopTarget, etc. sont donc en portée.
// Un second clic sur le favori ferme le panneau.
// L'app Android (dossier android/) charge les mêmes fichiers avec window.BOUCLE_APP = true :
// le panneau ne s'y ferme pas (pas de ×) et se cache hors des pages de vidéo.

if (window.__boucle) window.__boucle.close();
else startBoucle();

function startBoucle() {
  const BACK_SECONDS = 5;
  const state = { id: null, a: null, b: null, speed: 1, loop: false, notes: '' };
  // Plusieurs <video> coexistent (aperçu au survol des miniatures, Shorts…) : on prend la plus grande à l'écran.
  const area = (v) => v.offsetWidth * v.offsetHeight;
  const video = () => [...document.querySelectorAll('video')].reduce((best, v) => (best && area(best) >= area(v) ? best : v), null);

  // YouTube interdit innerHTML (Trusted Types) : le DOM est construit élément par élément.
  function el(tag, props, children) {
    const node = Object.assign(document.createElement(tag), props);
    (children || []).forEach((child) => node.append(child));
    return node;
  }

  // --- Sauvegarde par vidéo (localStorage de youtube.com) -----------------

  function save() {
    if (!state.id) return;
    try {
      localStorage.setItem('boucle:' + state.id, JSON.stringify({ a: state.a, b: state.b, speed: state.speed, notes: state.notes }));
    } catch {}
  }

  function restore(id) {
    let saved = {};
    try {
      saved = (id && JSON.parse(localStorage.getItem('boucle:' + id))) || {};
    } catch {}
    const time = (v) => (typeof v === 'number' && v >= 0 ? v : null);
    state.a = time(saved.a);
    state.b = time(saved.b);
    if (SPEEDS.includes(saved.speed)) state.speed = saved.speed; // sinon : la vitesse en cours continue
    state.notes = typeof saved.notes === 'string' ? saved.notes : '';
    notes.value = state.notes;
  }

  // --- Actions --------------------------------------------------------------

  function currentTime() {
    const v = video();
    return v ? v.currentTime : 0;
  }

  function setSpeed(speed) {
    state.speed = speed; // appliquée au prochain tick
    save();
    render();
  }

  function markPoint(key) {
    const v = video();
    if (v) setPoint(key, v.currentTime);
  }

  function setPoint(key, seconds) {
    state[key] = seconds;
    count = 0; // nouveau passage : le compteur repart de zéro
    save();
    render();
  }

  function toggleLoop() {
    state.loop = !state.loop;
    if (state.loop) count = 0;
    render();
  }

  function togglePlay() {
    const v = video();
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  function seekBack() {
    const v = video();
    if (v) v.currentTime = Math.max(0, v.currentTime - BACK_SECONDS);
  }

  function tick() {
    const id = extractId(location.href);
    if (id !== state.id) { // YouTube change de vidéo sans recharger la page
      state.id = id;
      restore(id);
      count = 0;
      render();
    }
    const v = video();
    const playLabel = !v || v.paused ? 'Lecture' : 'Pause';
    if (playButton.textContent !== playLabel) playButton.textContent = playLabel;
    if (!v || !id || v.closest('.ad-showing')) return; // pendant une pub : on ne touche à rien
    // YouTube remet sa vitesse à chaque nouvelle vidéo ou pub : le panneau a le dernier mot.
    if (v.playbackRate !== state.speed) v.playbackRate = state.speed;
    if (!state.loop) return;
    // On repart un peu avant la fin, sinon YouTube lance la vidéo suivante.
    const end = v.duration - 0.1 * state.speed - 0.1;
    const target = loopTarget(v.currentTime, state.a, state.b, end);
    if (target == null) return;
    const ended = v.ended;
    if (target < v.currentTime) { // retour au début du passage (pas le saut en avant vers A)
      count++;
      renderCount();
    }
    v.currentTime = target;
    if (ended) v.play().catch(() => {});
  }

  // --- Panneau --------------------------------------------------------------

  const timeA = el('input', { className: 'bv-time', placeholder: 'm:ss', ariaLabel: 'Temps A' });
  const timeB = el('input', { className: 'bv-time', placeholder: 'm:ss', ariaLabel: 'Temps B' });
  const loopButton = el('button', { type: 'button', onclick: toggleLoop });
  const speedOutput = el('output', { className: 'bv-speed' });
  const playButton = el('button', { type: 'button', textContent: 'Pause', onclick: togglePlay });
  let count = 0; // retours au début du passage depuis que la boucle est activée
  const countOutput = el('output', { className: 'bv-count' });

  function renderCount() {
    countOutput.textContent = countLabel(count);
    countOutput.hidden = !state.loop && count === 0;
  }
  const warning = el('p', { className: 'bv-warning', role: 'status' });
  const notes = el('textarea', { rows: 5, ariaLabel: 'Notes', placeholder: 'Notes (gardées pour cette vidéo)' });
  notes.oninput = () => { state.notes = notes.value; save(); };

  function render() {
    timeA.value = state.a == null ? '' : formatTime(state.a);
    timeB.value = state.b == null ? '' : formatTime(state.b);
    speedOutput.textContent = 'x' + state.speed;
    loopButton.textContent = state.loop ? 'Boucle on' : 'Boucle off';
    loopButton.setAttribute('aria-pressed', String(state.loop));
    renderCount();
    const bad = state.a != null && state.b != null && state.a >= state.b;
    timeA.classList.toggle('bv-bad', bad);
    timeB.classList.toggle('bv-bad', bad);
    panel.classList.toggle('bv-noid', !state.id);
    warning.textContent = !state.id ? 'Ouvre une vidéo YouTube pour utiliser le panneau.'
      : bad ? 'A doit être avant B.' : '';
  }

  [['a', timeA], ['b', timeB]].forEach(([key, input]) => {
    input.onchange = () => {
      const text = input.value.trim();
      if (text === '') return setPoint(key, null); // champ vidé : point supprimé
      const seconds = parseTime(text);
      if (seconds == null) render(); // saisie invalide : on remet l'ancienne valeur
      else setPoint(key, seconds);
    };
  });

  function insertTime() {
    notes.setRangeText('[' + formatTime(currentTime()) + '] ', notes.selectionStart, notes.selectionEnd, 'end');
    notes.oninput();
    notes.focus();
  }

  const button = (text, onclick, ariaLabel) => el('button', { type: 'button', textContent: text, onclick, ariaLabel: ariaLabel || null });

  // Réduit : seul l'en-tête reste visible ; la boucle et la vitesse continuent.
  const minButton = button('–', () => {
    const min = panel.classList.toggle('bv-min');
    minButton.textContent = min ? '+' : '–';
    minButton.setAttribute('aria-expanded', String(!min));
  }, 'Réduire ou agrandir');
  minButton.setAttribute('aria-expanded', 'true');

  const panel = el('div', { id: 'boucle-panel', role: 'region', ariaLabel: 'Boucle Vidéo' }, [
    el('div', { className: 'bv-head' }, [
      el('span', { textContent: 'Boucle Vidéo' }),
      el('span', {}, window.BOUCLE_APP ? [minButton] : [minButton, button('×', close, 'Fermer')]),
    ]),
    el('div', { className: 'bv-row' }, [
      button('Poser A', () => markPoint('a')), timeA,
      button('Poser B', () => markPoint('b')), timeB,
    ]),
    warning,
    el('div', { className: 'bv-row' }, [
      loopButton,
      button('−', () => setSpeed(stepSpeed(state.speed, -1)), 'Ralentir'), speedOutput,
      button('+', () => setSpeed(stepSpeed(state.speed, 1)), 'Accélérer'),
    ]),
    // Sur tablette il n'y a pas de Ctrl : ces deux actions ont aussi leur bouton.
    el('div', { className: 'bv-row' }, [
      button('−5 s', seekBack, 'Reculer de 5 secondes'),
      playButton,
      countOutput,
    ]),
    notes,
    button('Insérer le temps', insertTime),
    el('p', { className: 'bv-hint', textContent: 'Ctrl+B −5 s · Ctrl+L boucle · Ctrl+P pause · Ctrl+U plus vite · Ctrl+J moins vite' }),
  ]);
  // Sans ça, taper dans le panneau déclencherait les raccourcis de YouTube (k, j, l, f…).
  panel.addEventListener('keydown', (e) => e.stopPropagation());

  const style = el('style', { textContent: `
    #boucle-panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 360px; max-width: calc(100vw - 32px);
      box-sizing: border-box; display: grid; gap: 8px; padding: 12px; background: #fff; color: #1c1c1e;
      border: 1px solid #d8d8dc; border-radius: 10px; box-shadow: 0 4px 16px rgba(0,0,0,.25); font: 14px/1.4 Roboto, Arial, sans-serif; }
    #boucle-panel * { box-sizing: border-box; font: inherit; color: inherit; margin: 0; }
    #boucle-panel .bv-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-weight: 600; }
    #boucle-panel .bv-head > span:last-child { display: flex; gap: 6px; }
    #boucle-panel.bv-min { width: auto; }
    #boucle-panel.bv-min > :not(.bv-head) { display: none; }
    #boucle-panel .bv-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    #boucle-panel button, #boucle-panel input, #boucle-panel textarea { background: #fff; border: 1px solid #d8d8dc; border-radius: 6px; padding: 4px 8px; }
    #boucle-panel button { cursor: pointer; }
    #boucle-panel button:hover { border-color: #2f5bd3; }
    #boucle-panel button[aria-pressed="true"] { background: #2f5bd3; border-color: #2f5bd3; color: #fff; }
    #boucle-panel :focus-visible { outline: 2px solid #2f5bd3; outline-offset: 1px; }
    #boucle-panel .bv-time { width: 64px; text-align: center; font-variant-numeric: tabular-nums; }
    #boucle-panel .bv-speed { min-width: 44px; text-align: center; font-weight: 600; font-variant-numeric: tabular-nums; }
    #boucle-panel textarea { width: 100%; resize: vertical; }
    #boucle-panel > button { justify-self: start; }
    #boucle-panel .bv-hint { color: #6b6b70; font-size: 12px; }
    #boucle-panel .bv-count { margin-left: 4px; color: #6b6b70; font-variant-numeric: tabular-nums; }
    #boucle-panel .bv-count[hidden] { display: none; }
    #boucle-panel .bv-warning { color: #b00020; font-size: 13px; }
    #boucle-panel .bv-warning:empty { display: none; }
    #boucle-panel .bv-bad { border-color: #b00020; }
    ${window.BOUCLE_APP ? '#boucle-panel.bv-noid { display: none; }' : ''}
    @media (max-width: 500px) { /* téléphone : panneau sur toute la largeur, notes plus courtes */
      #boucle-panel { right: 8px; left: 8px; width: auto; max-width: none; bottom: calc(8px + env(safe-area-inset-bottom)); }
      #boucle-panel.bv-min { left: auto; }
      #boucle-panel textarea { height: 4.5em; }
    }
    @media (pointer: coarse) {
      #boucle-panel button { min-width: 44px; min-height: 44px; }
      #boucle-panel .bv-time, #boucle-panel textarea { min-height: 44px; font-size: 16px; } /* 16px : évite le zoom auto au focus */
      #boucle-panel .bv-hint { display: none; } /* pas de Ctrl sur écran tactile */
    }
  ` });

  // --- Raccourcis -----------------------------------------------------------

  const shortcuts = {
    b: seekBack,
    l: toggleLoop,
    p: togglePlay,
    u: () => setSpeed(stepSpeed(state.speed, 1)),
    j: () => setSpeed(stepSpeed(state.speed, -1)),
  };

  function onKey(e) {
    if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
    const action = shortcuts[(e.key || '').toLowerCase()];
    if (!action) return;
    e.preventDefault(); // sinon le navigateur imprime (P), ouvre la source (U), les téléchargements (J)…
    e.stopPropagation();
    action();
  }

  // --- Démarrage et fermeture -----------------------------------------------

  // shortcut: vérification toutes les 50 ms, B peut être dépassé de ~0,4 s à x8 ; passer à un minuteur calculé si ça gêne.
  const timer = setInterval(tick, 50);
  // En arrière-plan (écran éteint, autre onglet), le minuteur ralentit ; les événements de la vidéo, non.
  document.addEventListener('timeupdate', tick, true);
  window.addEventListener('keydown', onKey, true); // en capture, avant les raccourcis de YouTube
  // En plein écran, seul l'élément plein écran est visible : le panneau s'y déplace.
  const place = () => (document.fullscreenElement || document.body).append(panel);
  document.addEventListener('fullscreenchange', place);
  document.head.append(style);
  place();
  tick();
  render();

  function close() {
    clearInterval(timer);
    document.removeEventListener('timeupdate', tick, true);
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', place);
    panel.remove();
    style.remove();
    delete window.__boucle;
  }

  window.__boucle = { close };
}
