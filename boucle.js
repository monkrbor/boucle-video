// Le panneau Boucle Vidéo, le même partout :
// - favori : ajouté à youtube.com (voir installer.html) ; un second clic sur le favori le ferme ;
// - appli Android (dossier android/) : mêmes fichiers avec window.BOUCLE_APP = true, sans bouton ×.
//   Hors des pages de vidéo, seul l'en-tête (et les groupes) reste ;
// - appli web (index.html) : window.BOUCLE_WEB = true, app.js appelle startBoucle() avec le lecteur YouTube intégré.
// logic.js est chargé avant ce fichier : loopTarget, nudgeSpeed, readGroups, etc. sont donc en portée.

if (!window.BOUCLE_WEB) {
  if (window.__boucle) window.__boucle.close();
  else startBoucle({});
}

// opt (tout est facultatif, les valeurs par défaut sont celles de youtube.com) :
//   media()      : l'objet vidéo (currentTime, duration, paused, ended, playbackRate, play(), pause()) ou null
//   currentId()  : l'ID YouTube de la vidéo ouverte, ou null
//   title()      : son titre
//   openVideo(id): ouvre une autre vidéo
//   maxSpeed()   : la vitesse la plus haute que le lecteur accepte
//   mount        : élément où placer le panneau (sinon il flotte en bas à droite de l'écran)
function startBoucle(opt) {
  const BACK_SECONDS = 5;
  const docked = !!opt.mount;
  // Plusieurs <video> coexistent (aperçu au survol des miniatures, Shorts…) : on prend la plus grande à l'écran.
  const area = (v) => v.offsetWidth * v.offsetHeight;
  const media = opt.media || (() => [...document.querySelectorAll('video')].reduce((best, v) => (best && area(best) >= area(v) ? best : v), null));
  const currentId = opt.currentId || (() => extractId(location.href));
  const videoTitle = opt.title || (() => document.title.replace(/^\(\d+\) /, '').replace(/ - YouTube$/, ''));
  const openVideo = opt.openVideo || ((id) => location.assign('/watch?v=' + id));
  const maxSpeed = opt.maxSpeed || (() => MAX_SPEED);

  // localStorage du site : youtube.com, ou celui de l'appli web.
  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch {}
    },
  };

  const state = { id: undefined, a: null, b: null, speed: lastSpeed(), loop: false, notes: '' };
  let count = 0; // retours au début du passage depuis que la boucle est activée
  let groups = [];

  // YouTube interdit innerHTML (Trusted Types) : le DOM est construit élément par élément.
  function el(tag, props, children) {
    const node = Object.assign(document.createElement(tag), props);
    (children || []).forEach((child) => child && node.append(child));
    return node;
  }
  const button = (text, onclick, ariaLabel) => el('button', { type: 'button', textContent: text, onclick, ariaLabel: ariaLabel || null });

  // --- Sauvegarde ------------------------------------------------------------

  // Vitesse en cours, gardée d'une vidéo à l'autre.
  function lastSpeed() {
    const speed = Number(store.get('boucle:vitesse'));
    return isSpeed(speed) ? speed : 1;
  }

  function save() {
    if (!state.id) return;
    store.set('boucle:' + state.id, JSON.stringify({ a: state.a, b: state.b, speed: state.speed, notes: state.notes }));
    store.set('boucle:vitesse', String(state.speed));
  }

  function restore(id) {
    let saved = {};
    try {
      saved = (id && JSON.parse(store.get('boucle:' + id))) || {};
    } catch {}
    const time = (v) => (typeof v === 'number' && v >= 0 ? v : null);
    state.a = time(saved.a);
    state.b = time(saved.b);
    if (isSpeed(saved.speed)) state.speed = saved.speed; // sinon : la vitesse en cours continue
    state.notes = typeof saved.notes === 'string' ? saved.notes : '';
    notes.value = state.notes;
  }

  // --- Actions --------------------------------------------------------------

  function currentTime() {
    const v = media();
    return v ? v.currentTime : 0;
  }

  function setSpeed(speed) {
    state.speed = clamp(speed, MIN_SPEED, maxSpeed()); // appliquée au prochain tick
    save();
    render();
  }

  function markPoint(key) {
    if (media()) setPoint(key, currentTime());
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
    tick(); // avant A ou après B : saut immédiat
  }

  function togglePlay() {
    const v = media();
    if (!v) return;
    if (v.paused) Promise.resolve(v.play()).catch(() => {});
    else v.pause();
  }

  function tick() {
    const id = currentId();
    if (id !== state.id) { // nouvelle vidéo (YouTube change de vidéo sans recharger la page)
      state.id = id;
      state.loop = false;
      count = 0;
      duration = 0;
      nameEdited = false;
      nameInput.value = '';
      restore(id);
      openPending(id);
      render();
    }
    const v = media();
    const playLabel = !v || v.paused ? 'Lecture' : 'Pause';
    if (playButton.textContent !== playLabel) playButton.textContent = playLabel;
    if (!v || !id || (v.closest && v.closest('.ad-showing'))) return; // pendant une pub : on ne touche à rien
    // Le lecteur remet sa vitesse à chaque nouvelle vidéo ou pub : le panneau a le dernier mot.
    const speed = Math.min(state.speed, maxSpeed());
    if (v.playbackRate !== speed) v.playbackRate = speed;
    // Lecteur qui arrondit la vitesse (lecteur intégré de l'appli web) : on le dit.
    const actual = v.actualRate;
    const note = actual != null && !v.paused && Math.abs(actual - speed) > 0.01
      ? 'Ce lecteur joue à ' + formatSpeed(actual) + ' : il arrondit la vitesse. Réglage fin : appli Android ou favori.' : '';
    if (speedNote.textContent !== note) speedNote.textContent = note;
    const d = v.duration;
    if (Number.isFinite(d) && d > 0 && d !== duration) {
      duration = d;
      renderTimeline();
    }
    if (duration > 0) nowMark.style.left = (clamp(v.currentTime, 0, duration) / duration) * 100 + '%';
    if (!nameEdited && !groupBox.hidden && document.activeElement !== nameInput) {
      const title = videoTitle();
      if (title && nameInput.value !== title) nameInput.value = title;
    }
    if (!state.loop) return;
    // On repart un peu avant la fin, sinon YouTube lance la vidéo suivante.
    const end = v.duration - 0.1 * speed - 0.1;
    const time = v.currentTime;
    const target = loopTarget(time, state.a, state.b, end);
    if (target == null) return;
    const ended = v.ended;
    if (target < time) { // retour au début du passage (pas le saut en avant vers A)
      count++;
      renderCount();
    }
    v.currentTime = target;
    if (ended) Promise.resolve(v.play()).catch(() => {});
  }

  // --- Groupes de favoris -----------------------------------------------------

  let openGroup = null; // groupe affiché (sinon : la liste des groupes)
  let nameEdited = false; // nom de la boucle tapé à la main : on ne le remplace plus par le titre

  function loadGroups() {
    groups = readGroups(store.get('boucle:groupes'));
  }

  function saveGroups() {
    store.set('boucle:groupes', JSON.stringify(groups));
    renderGroups();
  }

  function saveLoop() {
    if (!state.id) return;
    loadGroups(); // un autre onglet a pu changer les groupes
    let group = groups.find((g) => g.id === groupSelect.value);
    if (!group) {
      const name = groupName.value.trim() || 'Mes boucles';
      group = groups.find((g) => g.name === name) || { id: newId(), name, items: [] };
      if (!groups.includes(group)) groups.push(group);
    }
    group.items.push({
      id: newId(), video: state.id, title: nameInput.value.trim() || videoTitle() || 'Vidéo ' + state.id, note: '',
      a: state.a, b: state.b, speed: state.speed,
    });
    groupName.value = '';
    nameEdited = false;
    lastGroup = group.id;
    openGroup = group.id; // on montre la boucle rangée dans son groupe
    saveGroups();
    flash(saveButton, 'Enregistrée ✓');
  }

  function createGroup() {
    const name = newGroupInput.value.trim();
    if (!name) return newGroupInput.focus();
    loadGroups();
    const group = { id: newId(), name, items: [] };
    groups.push(group);
    newGroupInput.value = '';
    newGroupForm.hidden = true;
    lastGroup = group.id;
    saveGroups();
  }

  // Ouvre un favori : même vidéo, on applique tout de suite ; sinon on note quoi appliquer à l'arrivée.
  function openItem(item) {
    if (item.video === state.id) return applyItem(item);
    store.set('boucle:aouvrir', JSON.stringify({ item, t: Date.now() }));
    openVideo(item.video);
  }

  function openPending(id) {
    let pending = null;
    try { pending = JSON.parse(store.get('boucle:aouvrir')); } catch {}
    if (!pending || !pending.item || pending.item.video !== id) return;
    store.set('boucle:aouvrir', null);
    if (Date.now() - pending.t < 10 * 60 * 1000) applyItem(pending.item); // demande récente seulement
  }

  function applyItem(item) {
    state.a = item.a;
    state.b = item.b;
    state.speed = clamp(item.speed, MIN_SPEED, maxSpeed());
    state.loop = true;
    count = 0;
    save();
    const v = media();
    if (v) v.currentTime = item.a || 0;
    render();
  }

  // Suppression en deux temps, sans boîte de dialogue (bloquée dans certaines applis) : « Supprimer » puis « Sûr ? ».
  function confirmButton(text, ariaLabel, action) {
    const b = button(text, () => {
      if (b.dataset.armed) return action();
      b.dataset.armed = '1';
      b.textContent = 'Sûr ?';
      setTimeout(() => { delete b.dataset.armed; b.textContent = text; }, 3000);
    }, ariaLabel);
    return b;
  }

  function flash(node, text) {
    const old = node.textContent;
    node.textContent = text;
    setTimeout(() => { node.textContent = old; }, 1500);
  }

  const plural = (n, word) => n + ' ' + word + (n > 1 ? 's' : '');
  const thumb = (id) => el('img', {
    className: 'bv-thumb', alt: '', loading: 'lazy', width: 64, height: 36,
    src: 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg',
    // miniature absente (hors ligne) : image vide, le cadre gris reste
    onerror() { this.onerror = null; this.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; },
  });

  let lastGroup = null;

  function renderGroups() {
    // Choix du groupe : les groupes existants, puis « Nouveau groupe ».
    const keep = groups.some((g) => g.id === groupSelect.value) ? groupSelect.value : lastGroup;
    groupSelect.replaceChildren(
      ...groups.map((g) => el('option', { value: g.id, textContent: g.name })),
      el('option', { value: '', textContent: '+ Nouveau dossier' }),
    );
    groupSelect.value = groups.some((g) => g.id === keep) ? keep : groups.length ? groups[groups.length - 1].id : '';
    groupName.hidden = groupSelect.value !== '';

    const group = groups.find((g) => g.id === openGroup);
    if (!group) openGroup = null;
    groupHead.replaceChildren(...(group ? [
      button('← Retour', () => { openGroup = null; renderGroups(); }, 'Retour aux dossiers'),
      el('strong', { className: 'bv-grow', textContent: group.name }),
      confirmButton('Supprimer', 'Supprimer le dossier ' + group.name, () => {
        groups = groups.filter((g) => g !== group);
        openGroup = null;
        saveGroups();
      }),
    ] : [
      el('strong', { className: 'bv-grow', textContent: 'Dossiers' }),
      button('+ Dossier', () => { newGroupForm.hidden = !newGroupForm.hidden; if (!newGroupForm.hidden) newGroupInput.focus(); }, 'Créer un dossier'),
    ]));
    newGroupForm.hidden = newGroupForm.hidden || !!group;

    groupList.replaceChildren(...(group
      ? (group.items.length ? group.items.map((item) => el('div', { className: 'bv-item' }, [
        el('button', { type: 'button', className: 'bv-item-open', onclick: () => openItem(item), ariaLabel: 'Ouvrir ' + item.title }, [
          thumb(item.video),
          el('span', { className: 'bv-item-text' }, [
            el('span', { className: 'bv-item-title', textContent: item.title }),
            item.note && el('span', { className: 'bv-muted', textContent: item.note }),
            el('span', { className: 'bv-muted', textContent: loopLabel(item) }),
          ]),
        ]),
        confirmButton('×', 'Supprimer ' + item.title, () => {
          group.items = group.items.filter((x) => x !== item);
          saveGroups();
        }),
      ])) : [el('p', { className: 'bv-muted', textContent: 'Aucune boucle dans ce dossier.' })])
      : (groups.length ? groups.map((g) => el('button', { type: 'button', className: 'bv-folder', onclick: () => { openGroup = g.id; renderGroups(); }, ariaLabel: 'Ouvrir le dossier ' + g.name }, [
        el('span', { className: 'bv-folder-icon', textContent: (g.name.trim()[0] || '?').toUpperCase() }),
        el('span', { className: 'bv-item-text' }, [
          el('span', { className: 'bv-item-title', textContent: g.name }),
          el('span', { className: 'bv-muted', textContent: plural(g.items.length, 'boucle') }),
        ]),
      ])) : [el('p', { className: 'bv-muted', textContent: 'Aucun dossier pour l\'instant. Pose A et B, puis « Enregistrer ».' })])));
  }

  function toggleBox(box, toggle, open) {
    const show = typeof open === 'boolean' ? open : box.hidden;
    if (show && box === groupBox) {
      loadGroups();
      renderGroups();
    }
    box.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
  }

  // --- Panneau --------------------------------------------------------------

  const timeA = el('input', { className: 'bv-time', placeholder: 'm:ss', ariaLabel: 'Temps A' });
  const timeB = el('input', { className: 'bv-time', placeholder: 'm:ss', ariaLabel: 'Temps B' });
  const loopButton = el('button', { type: 'button', className: 'bv-loop', onclick: toggleLoop });
  const playButton = el('button', { type: 'button', className: 'bv-play', textContent: 'Lecture', onclick: togglePlay });
  const countOutput = el('output', { className: 'bv-count' });
  const speedInput = el('input', { className: 'bv-speed', inputMode: 'decimal', ariaLabel: 'Vitesse' });
  const speedButtons = [[-0.1, '−−', 'Ralentir de 0,10'], [-0.05, '−', 'Ralentir de 0,05'], [0.05, '+', 'Accélérer de 0,05'], [0.1, '++', 'Accélérer de 0,10']]
    .map(([delta, text, label]) => Object.assign(button(text, () => setSpeed(nudgeSpeed(state.speed, delta, maxSpeed())), label), { delta }));
  const speedNote = el('p', { className: 'bv-note', role: 'status' });
  const warning = el('p', { className: 'bv-warning', role: 'status' });
  const notes = el('textarea', { rows: 3, ariaLabel: 'Notes', placeholder: 'Notes (gardées pour cette vidéo)' });
  notes.oninput = () => { state.notes = notes.value; save(); };

  // Barre A–B : deux curseurs sur la durée de la vidéo, le passage en couleur, la lecture en trait.
  let duration = 0;
  const rangeA = el('input', { type: 'range', className: 'bv-range', min: 0, step: 0.1, ariaLabel: 'Point A' });
  const rangeB = el('input', { type: 'range', className: 'bv-range', min: 0, step: 0.1, ariaLabel: 'Point B' });
  const fill = el('div', { className: 'bv-fill' });
  const nowMark = el('div', { className: 'bv-now' });
  const timeline = el('div', { className: 'bv-timeline', hidden: true }, [el('div', { className: 'bv-track' }), fill, nowMark, rangeA, rangeB]);
  rangeA.oninput = () => {
    state.a = Math.max(0, Math.min(Number(rangeA.value), (state.b == null ? duration : state.b) - 0.5));
    render();
  };
  rangeB.oninput = () => {
    state.b = Math.min(duration, Math.max(Number(rangeB.value), (state.a || 0) + 0.5));
    render();
  };
  rangeA.onchange = () => setPoint('a', state.a);
  rangeB.onchange = () => setPoint('b', state.b);

  function renderTimeline() {
    timeline.hidden = !(duration > 0);
    if (timeline.hidden) return;
    const a = state.a == null ? 0 : Math.min(state.a, duration);
    const b = state.b == null ? duration : Math.min(state.b, duration);
    rangeA.max = rangeB.max = duration;
    rangeA.value = a;
    rangeB.value = b;
    fill.style.left = (a / duration) * 100 + '%';
    fill.style.width = (Math.max(0, b - a) / duration) * 100 + '%';
  }

  const notesButton = button('Notes', () => toggleBox(notesBox, notesButton), 'Notes');
  const groupsButton = button('Dossiers', () => toggleBox(groupBox, groupsButton), 'Dossiers de boucles');
  const nameInput = el('input', { className: 'bv-grow', placeholder: 'Nom de la boucle', ariaLabel: 'Nom de la boucle', oninput: () => { nameEdited = true; } });
  const currentLabel = el('span', { className: 'bv-muted' });
  const groupSelect = el('select', { ariaLabel: 'Dossier', onchange: () => { groupName.hidden = groupSelect.value !== ''; } });
  const groupName = el('input', { placeholder: 'Nom du nouveau dossier', ariaLabel: 'Nom du nouveau dossier' });
  const saveButton = el('button', { type: 'button', className: 'bv-primary', textContent: 'Enregistrer', onclick: saveLoop, ariaLabel: 'Enregistrer la boucle dans le dossier' });
  const saveForm = el('div', { className: 'bv-card' }, [
    el('span', { className: 'bv-label', textContent: 'Boucle actuelle' }),
    el('div', { className: 'bv-row' }, [nameInput, saveButton]),
    currentLabel,
    el('div', { className: 'bv-row' }, [el('span', { className: 'bv-muted', textContent: 'Dans' }), groupSelect, groupName]),
  ]);
  const groupHead = el('div', { className: 'bv-row bv-group-head' });
  const newGroupInput = el('input', { className: 'bv-grow', placeholder: 'Nom du dossier', ariaLabel: 'Nom du dossier à créer' });
  newGroupInput.onkeydown = (e) => { if (e.key === 'Enter') createGroup(); };
  const newGroupForm = el('div', { className: 'bv-row', hidden: true }, [newGroupInput, button('Créer', createGroup, 'Créer le dossier')]);
  const groupList = el('div', { className: 'bv-group-list' });
  const groupBox = el('div', { className: 'bv-groups', hidden: true }, [saveForm, el('div', { className: 'bv-card' }, [groupHead, newGroupForm, groupList])]);
  const notesBox = el('div', { className: 'bv-notes', hidden: true }, [notes, button('Insérer le temps', () => insertTime())]);

  function renderCount() {
    countOutput.textContent = countLabel(count);
    countOutput.hidden = !state.loop && count === 0;
  }

  function render() {
    if (document.activeElement !== timeA) timeA.value = state.a == null ? '' : formatTime(state.a);
    if (document.activeElement !== timeB) timeB.value = state.b == null ? '' : formatTime(state.b);
    const max = maxSpeed();
    if (document.activeElement !== speedInput) speedInput.value = formatSpeed(Math.min(state.speed, max));
    speedButtons.forEach((b) => { b.disabled = b.delta < 0 ? state.speed <= MIN_SPEED : state.speed >= max; });
    loopButton.textContent = state.loop ? 'Boucle on' : 'Boucle off';
    loopButton.setAttribute('aria-pressed', String(state.loop));
    renderCount();
    renderTimeline();
    currentLabel.textContent = loopLabel({ a: state.a, b: state.b, speed: Math.min(state.speed, max) });
    const bad = state.a != null && state.b != null && state.a >= state.b;
    timeA.classList.toggle('bv-bad', bad);
    timeB.classList.toggle('bv-bad', bad);
    panel.classList.toggle('bv-noid', !state.id);
    saveForm.hidden = !state.id;
    warning.textContent = !state.id ? (docked || window.BOUCLE_APP ? '' : 'Ouvre une vidéo YouTube pour utiliser le panneau.')
      : bad ? 'A doit être avant B.' : '';
  }

  [['a', timeA], ['b', timeB]].forEach(([key, input]) => {
    input.onchange = () => {
      const text = input.value.trim();
      input.blur();
      if (text === '') return setPoint(key, null); // champ vidé : point supprimé
      const seconds = parseTime(text);
      if (seconds == null) render(); // saisie invalide : on remet l'ancienne valeur
      else setPoint(key, seconds);
    };
  });
  speedInput.onchange = () => {
    const speed = parseSpeed(speedInput.value);
    speedInput.blur();
    if (speed == null) render(); // saisie invalide : on remet la vitesse en cours
    else setSpeed(speed);
  };

  function insertTime() {
    notes.setRangeText('[' + formatTime(currentTime()) + '] ', notes.selectionStart, notes.selectionEnd, 'end');
    notes.oninput();
    notes.focus();
  }

  function seekBy(seconds) {
    const v = media();
    if (v) v.currentTime = clamp(v.currentTime + seconds, 0, v.duration || Infinity);
  }

  function goToA() {
    const v = media();
    if (v) v.currentTime = state.a || 0;
  }

  // Réduit : seul l'en-tête reste visible ; la boucle et la vitesse continuent.
  const minButton = button('–', () => {
    const min = panel.classList.toggle('bv-min');
    minButton.textContent = min ? '+' : '–';
    minButton.setAttribute('aria-expanded', String(!min));
  }, 'Réduire ou agrandir');
  minButton.setAttribute('aria-expanded', 'true');
  notesButton.setAttribute('aria-expanded', 'false');
  groupsButton.setAttribute('aria-expanded', 'false');

  const panel = el('div', { id: 'boucle-panel', className: docked ? 'bv-docked' : '', role: 'region', ariaLabel: 'Boucle Vidéo' }, [
    el('div', { className: 'bv-head' }, [
      el('span', { className: 'bv-name', textContent: 'Boucle Vidéo' }),
      el('span', {}, [notesButton, groupsButton, minButton, !window.BOUCLE_APP && button('×', close, 'Fermer')]),
    ]),
    warning,
    el('div', { className: 'bv-controls' }, [
      timeline,
      el('div', { className: 'bv-row' }, [
        el('span', { className: 'bv-pair' }, [button('Poser A', () => markPoint('a')), timeA]),
        el('span', { className: 'bv-pair' }, [button('Poser B', () => markPoint('b')), timeB]),
      ]),
      el('div', { className: 'bv-row bv-transport' }, [
        button('⇤ A', goToA, 'Aller à A'), button('−5 s', () => seekBy(-BACK_SECONDS), 'Reculer de 5 secondes'),
        playButton, button('+5 s', () => seekBy(BACK_SECONDS), 'Avancer de 5 secondes'),
      ]),
      el('div', { className: 'bv-row' }, [
        loopButton, countOutput,
        el('span', { className: 'bv-speeds' }, [speedButtons[0], speedButtons[1], speedInput, speedButtons[2], speedButtons[3]]),
      ]),
      speedNote,
      el('p', { className: 'bv-hint', textContent: 'Ctrl+B −5 s · Ctrl+L boucle · Ctrl+P pause · Ctrl+U plus vite · Ctrl+J moins vite' }),
    ]),
    notesBox,
    groupBox,
  ]);
  // Sans ça, taper dans le panneau déclencherait les raccourcis de YouTube (k, j, l, f…).
  panel.addEventListener('keydown', (e) => e.stopPropagation());

  const style = el('style', { textContent: `
    #boucle-panel { --bv-bg: #fff; --bv-card: #f4f5f8; --bv-text: #1c1c1e; --bv-border: #d8d8dc; --bv-line: #e5e5ea; --bv-muted: #6b6b70;
      --bv-accent: #2f5bd3; --bv-accent-text: #fff; --bv-error: #b00020; }
    @media (prefers-color-scheme: dark) {
      #boucle-panel { --bv-bg: #1f1f22; --bv-card: #29292e; --bv-text: #ececef; --bv-border: #3a3a3f; --bv-line: #34343a; --bv-muted: #9a9aa0;
        --bv-accent: #7c9bf0; --bv-accent-text: #101014; --bv-error: #ff6b6b; }
    }
    #boucle-panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 400px; max-width: calc(100vw - 32px);
      max-height: calc(100vh - 32px); overflow: auto; box-sizing: border-box; display: grid; gap: 10px; padding: 12px;
      background: var(--bv-bg); color: var(--bv-text); border: 1px solid var(--bv-border); border-radius: 14px; box-shadow: 0 6px 20px rgba(0,0,0,.28);
      font: 14px/1.4 system-ui, -apple-system, Roboto, Arial, sans-serif; text-align: left; }
    #boucle-panel.bv-docked { position: static; width: auto; max-width: none; max-height: none; box-shadow: none; z-index: auto; font-size: 15px; padding: 14px; }
    #boucle-panel * { box-sizing: border-box; font: inherit; color: inherit; margin: 0; }
    #boucle-panel [hidden] { display: none !important; }
    #boucle-panel .bv-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-weight: 600; }
    #boucle-panel .bv-head > span:last-child { display: flex; gap: 6px; }
    #boucle-panel.bv-docked .bv-head { display: none; }
    #boucle-panel.bv-min { width: auto; }
    #boucle-panel.bv-min > :not(.bv-head) { display: none !important; }
    #boucle-panel.bv-noid .bv-controls, #boucle-panel.bv-noid .bv-notes, #boucle-panel.bv-noid [aria-label="Notes"] { display: none !important; }
    #boucle-panel .bv-controls, #boucle-panel .bv-groups, #boucle-panel .bv-notes, #boucle-panel .bv-group-list, #boucle-panel .bv-card { display: grid; gap: 8px; }
    #boucle-panel .bv-card { padding: 10px; background: var(--bv-card); border-radius: 12px; }
    #boucle-panel .bv-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    #boucle-panel .bv-pair, #boucle-panel .bv-speeds { display: inline-flex; gap: 6px; align-items: center; }
    #boucle-panel .bv-speeds { margin-left: auto; }
    #boucle-panel .bv-grow { flex: 1 1 120px; min-width: 0; }
    #boucle-panel button, #boucle-panel input, #boucle-panel textarea, #boucle-panel select { background: var(--bv-bg); border: 1px solid var(--bv-border); border-radius: 10px; padding: 6px 10px; }
    #boucle-panel button { cursor: pointer; font-weight: 500; }
    #boucle-panel button:hover:not(:disabled) { border-color: var(--bv-accent); }
    #boucle-panel button:disabled { opacity: .4; cursor: default; }
    #boucle-panel button[aria-pressed="true"], #boucle-panel .bv-head button[aria-expanded="true"]:not([aria-label="Réduire ou agrandir"]),
    #boucle-panel .bv-primary, #boucle-panel .bv-play { background: var(--bv-accent); border-color: var(--bv-accent); color: var(--bv-accent-text); font-weight: 700; }
    #boucle-panel :focus-visible { outline: 2px solid var(--bv-accent); outline-offset: 1px; }
    #boucle-panel .bv-transport button { flex: 1; min-height: 44px; font-weight: 600; }
    #boucle-panel .bv-play { flex: 1.6 !important; }
    #boucle-panel .bv-time { width: 76px; text-align: center; font-variant-numeric: tabular-nums; }
    #boucle-panel .bv-speeds button { min-width: 40px; font-weight: 700; }
    #boucle-panel .bv-speed { width: 70px; text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    #boucle-panel textarea { width: 100%; resize: vertical; }
    #boucle-panel .bv-notes > button { justify-self: start; }
    #boucle-panel .bv-hint, #boucle-panel .bv-muted, #boucle-panel .bv-note { color: var(--bv-muted); font-size: 12px; }
    #boucle-panel .bv-note:empty, #boucle-panel .bv-warning:empty { display: none; }
    #boucle-panel .bv-count { font-weight: 600; font-variant-numeric: tabular-nums; }
    #boucle-panel .bv-warning { color: var(--bv-error); font-size: 13px; }
    #boucle-panel .bv-bad { border-color: var(--bv-error); }
    #boucle-panel .bv-label { font-weight: 700; font-size: 12px; letter-spacing: .02em; color: var(--bv-muted); }
    #boucle-panel .bv-timeline { position: relative; height: 28px; }
    #boucle-panel .bv-track, #boucle-panel .bv-fill { position: absolute; top: 12px; height: 4px; border-radius: 2px; }
    #boucle-panel .bv-track { left: 0; right: 0; background: var(--bv-line); }
    #boucle-panel .bv-fill { background: var(--bv-accent); }
    #boucle-panel .bv-now { position: absolute; top: 6px; width: 2px; height: 16px; margin-left: -1px; background: var(--bv-text); border-radius: 1px; pointer-events: none; }
    #boucle-panel .bv-range { position: absolute; inset: 0; width: 100%; height: 28px; padding: 0; margin: 0; border: 0; background: transparent;
      -webkit-appearance: none; appearance: none; pointer-events: none; }
    #boucle-panel .bv-range::-webkit-slider-runnable-track { background: transparent; height: 28px; }
    #boucle-panel .bv-range::-moz-range-track { background: transparent; }
    #boucle-panel .bv-range::-webkit-slider-thumb { -webkit-appearance: none; pointer-events: auto; width: 22px; height: 22px; margin-top: 3px;
      border-radius: 50%; background: var(--bv-bg); border: 3px solid var(--bv-accent); cursor: grab; }
    #boucle-panel .bv-range::-moz-range-thumb { pointer-events: auto; width: 16px; height: 16px; border-radius: 50%; background: var(--bv-bg);
      border: 3px solid var(--bv-accent); cursor: grab; }
    #boucle-panel .bv-group-head strong { font-weight: 700; overflow-wrap: anywhere; }
    #boucle-panel .bv-item { display: flex; gap: 6px; align-items: stretch; }
    #boucle-panel .bv-item-open, #boucle-panel .bv-folder { flex: 1; min-width: 0; display: flex; gap: 10px; align-items: center; text-align: left;
      background: var(--bv-bg); border-color: transparent; padding: 6px; }
    #boucle-panel .bv-item-text { display: grid; gap: 1px; min-width: 0; }
    #boucle-panel .bv-item-title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #boucle-panel .bv-thumb { width: 64px; height: 36px; object-fit: cover; border-radius: 6px; flex: none; background: var(--bv-line); }
    #boucle-panel .bv-folder-icon { width: 40px; height: 40px; flex: none; display: grid; place-items: center; border-radius: 10px;
      background: var(--bv-accent); color: var(--bv-accent-text); font-weight: 700; font-size: 16px; }
    ${window.BOUCLE_APP ? '#boucle-panel.bv-noid:not(.bv-min) { width: auto; } #boucle-panel.bv-noid .bv-name { display: none; }' : ''}
    @media (max-width: 500px) { /* téléphone : panneau sur toute la largeur */
      #boucle-panel:not(.bv-docked) { right: 8px; left: 8px; width: auto; max-width: none; bottom: calc(8px + env(safe-area-inset-bottom)); max-height: 70vh; }
      #boucle-panel.bv-min, #boucle-panel.bv-noid:not(.bv-docked) { left: auto; }
      #boucle-panel .bv-pair { flex: 1 1 100%; }
      #boucle-panel .bv-pair button { flex: 1; }
      #boucle-panel .bv-speeds { flex: 1 1 100%; margin-left: 0; }
      #boucle-panel .bv-speeds > * { flex: 1; min-width: 0; }
    }
    @media (pointer: coarse), (hover: none) {
      #boucle-panel button { min-width: 44px; min-height: 44px; }
      #boucle-panel input:not([type="range"]), #boucle-panel textarea, #boucle-panel select { min-height: 44px; font-size: 16px; } /* 16px : évite le zoom auto au focus */
      #boucle-panel .bv-range::-webkit-slider-thumb { width: 28px; height: 28px; margin-top: 0; }
      #boucle-panel .bv-hint { display: none; } /* pas de Ctrl sur écran tactile */
    }
  ` });

  // --- Raccourcis -----------------------------------------------------------

  const shortcuts = {
    b: () => seekBy(-BACK_SECONDS),
    l: toggleLoop,
    p: togglePlay,
    u: () => setSpeed(nudgeSpeed(state.speed, 0.05, maxSpeed())),
    j: () => setSpeed(nudgeSpeed(state.speed, -0.05, maxSpeed())),
  };

  function onKey(e) {
    if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey || !state.id) return;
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
  // En plein écran, seul l'élément plein écran est visible : le panneau flottant s'y déplace.
  const place = () => (docked ? opt.mount : document.fullscreenElement || document.body).append(panel);
  document.addEventListener('fullscreenchange', place);
  document.head.append(style);
  place();
  loadGroups();
  renderGroups();
  tick();
  render();
  if (docked) {
    toggleBox(notesBox, notesButton, true);
    toggleBox(groupBox, groupsButton, true);
  }

  function close() {
    clearInterval(timer);
    document.removeEventListener('timeupdate', tick, true);
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', place);
    panel.remove();
    style.remove();
    delete window.__boucle;
  }

  window.__boucle = { close, tick };
  return window.__boucle;
}
