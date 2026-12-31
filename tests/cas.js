// Les cas de test de logic.js, partagés par tests.html (navigateur) et tests/run.js (Node, GitHub Actions).
// test(nom, fn) lance un cas ; eq(obtenu, attendu) compare en JSON.
function lancerTests(test, eq) {
  test('clamp', () => {
    eq(clamp(5, 0, 2), 2);
    eq(clamp(-1, 0, 2), 0);
    eq(clamp(1, 0, 2), 1);
  });

  test('vitesse : pas de 0,05 et 0,10', () => {
    eq(nudgeSpeed(1, 0.05), 1.05);
    eq(nudgeSpeed(1.05, 0.05), 1.1); // pas 1.1000000000000001
    eq(nudgeSpeed(1, -0.1), 0.9);
    eq(nudgeSpeed(0.3, -0.1), 0.25);
    eq(nudgeSpeed(7.95, 0.1), 8);
    eq(nudgeSpeed(1.95, 0.1, 2), 2); // lecteur limité à x2
    eq(nudgeSpeed(42, 0.05), 1.05); // valeur inconnue : repart de x1
  });

  test('vitesse tapée à la main', () => {
    eq(parseSpeed('1,5'), 1.5);
    eq(parseSpeed('x2.25'), 2.25);
    eq(parseSpeed(' 4 '), 4);
    eq(parseSpeed('9'), null);
    eq(parseSpeed('0.1'), null);
    eq(parseSpeed('vite'), null);
    eq(formatSpeed(1.1), 'x1,1');
    eq(formatSpeed(2), 'x2');
  });

  test('groupes : lecture et nettoyage', () => {
    eq(readGroups('pas du json'), []);
    eq(readGroups('{"a":1}'), []);
    const g = readGroups(JSON.stringify([
      { id: 'g1', name: 'Solo', items: [
        { id: 'i1', video: 'dQw4w9WgXcQ', title: 'T', note: 'refrain', a: 10, b: 12, speed: 1.5 },
        { id: 'i2', video: 'pas-un-id', a: 1 },
        { id: 'i3', video: 'abcdefghijk', a: -3, speed: 99 },
      ] },
      { id: 'g2' },
    ]));
    eq(g, [{ id: 'g1', name: 'Solo', items: [
      { id: 'i1', video: 'dQw4w9WgXcQ', title: 'T', note: 'refrain', a: 10, b: 12, speed: 1.5 },
      { id: 'i3', video: 'abcdefghijk', title: '', note: '', a: null, b: null, speed: 1 },
    ] }]);
  });

  test('libellé d\'une boucle enregistrée', () => {
    eq(loopLabel({ a: 10, b: 72, speed: 0.75 }), '00:10 → 01:12 · x0,75');
    eq(loopLabel({ a: null, b: 30, speed: 1 }), 'début → 00:30 · x1');
    eq(loopLabel({ a: null, b: null, speed: 2 }), 'Vidéo entière · x2');
  });

  test('boucle A/B', () => {
    eq(loopTarget(9.9, 5, 10, 60), null);
    eq(loopTarget(10, 5, 10, 60), 5);
    eq(loopTarget(12, 5, 10, 60), 5);
  });

  test('boucle sans A ni B : toute la vidéo', () => {
    eq(loopTarget(59, null, null, 60), null);
    eq(loopTarget(60, null, null, 60), 0);
  });

  test('boucle : avant A, retour à A', () => {
    eq(loopTarget(1, 5, 10, 60), 5);
    eq(loopTarget(4.9, 5, 10, 60), null); // marge de 0,25 s
    eq(loopTarget(5, 5, 10, 60), null);
  });

  test('boucle avec A seul ou B seul', () => {
    eq(loopTarget(60, 20, null, 60), 20);
    eq(loopTarget(15, null, 15, 60), 0);
  });

  test('boucle invalide : A après B, B après la fin, durée inconnue', () => {
    eq(loopTarget(30, 20, 10, 60), null);
    eq(loopTarget(60, 5, 90, 60), 5);
    eq(loopTarget(30, null, null, NaN), null);
  });

  test('temps mm:ss', () => {
    eq(parseTime('01:05'), 65);
    eq(parseTime(' 2:30.5 '), 150.5);
    eq(parseTime('2:30,5'), 150.5);
    eq(parseTime('45'), 45);
    eq(parseTime('1:02:30'), 3750);
    eq(parseTime('1:75'), null);
    eq(parseTime('1:75:00'), null);
    eq(parseTime('abc'), null);
    eq(parseTime(''), null);
    eq(formatTime(65.9), '01:05');
    eq(formatTime(0), '00:00');
    eq(formatTime(3750), '1:02:30');
    eq(parseTime(formatTime(3750)), 3750);
  });

  test('extraction de l\'ID YouTube', () => {
    eq(extractId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'), 'dQw4w9WgXcQ');
    eq(extractId('https://youtu.be/dQw4w9WgXcQ?si=abc'), 'dQw4w9WgXcQ');
    eq(extractId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
    eq(extractId('https://www.youtube.com/live/dQw4w9WgXcQ?si=x'), 'dQw4w9WgXcQ');
    eq(extractId('https://m.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
    eq(extractId('https://example.com/watch?v=dQw4w9WgXcQ'), null);
    eq(extractId('https://www.youtube.com/watch?v=trop-court'), null);
    eq(extractId('pas une url'), null);
  });

  test('compteur de la boucle', () => {
    eq(countLabel(0), '0 répétition');
    eq(countLabel(1), '1 répétition');
    eq(countLabel(12), '12 répétitions');
  });
}

if (typeof module !== 'undefined') module.exports = lancerTests;
