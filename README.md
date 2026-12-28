# Boucle Vidéo

**[Installer Boucle Vidéo](https://monkrbor.github.io/boucle-video/)** (les étapes changent selon ton appareil)

Un favori (« bookmarklet ») qui ajoute un panneau sur youtube.com pour répéter un passage en boucle (A/B), changer la vitesse de x0.25 à x8, et prendre des notes.
JavaScript vanilla, sans dépendance ni serveur : la page d'installation est hébergée sur GitHub Pages, et le favori s'exécute dans le navigateur.

## Mise en ligne (GitHub Pages)

1. Crée un dépôt public sur github.com et dépose-y les fichiers de ce dossier (*Add file → Upload files*).
2. Va dans *Settings → Pages*, choisis *Deploy from a branch*, puis la branche `main` et le dossier `/ (root)`.
3. Ouvre `https://<ton-compte>.github.io/<nom-du-depot>/` et suis les instructions pour installer le favori sur chaque appareil.

## Fichiers

- `logic.js` : la logique pure (liste des vitesses, bornes, boucle A/B, temps h:mm:ss, ID YouTube).
- `boucle.js` : le panneau injecté dans youtube.com.
- `index.html` : la page d'installation. Elle assemble `logic.js` et `boucle.js` dans le favori.
- `tests.html` : les tests de `logic.js`, à ouvrir dans un navigateur (le titre de l'onglet indique le résultat).

Après une modification de `boucle.js` ou de `logic.js`, il faut réinstaller le favori depuis la page en ligne.

## Pourquoi un favori et pas une page avec le lecteur YouTube

Le lecteur YouTube intégrable (IFrame API) plafonne la vitesse à x2. Une valeur plus haute est ramenée à la plus haute supportée ([documentation](https://developers.google.com/youtube/iframe_api_reference#setPlaybackRate)).
Sur youtube.com, l'élément `<video>` accepte jusqu'à x16. Le favori agit donc directement sur la page de YouTube.
Il ne télécharge et ne copie aucune vidéo. Il modifie seulement la vitesse et la position de lecture dans ton navigateur. Rappel : les [conditions d'utilisation de YouTube](https://www.youtube.com/t/terms) interdisent de récupérer les vidéos hors de leurs lecteurs, ce que cette approche évite.

## Limites connues

- Ne marche pas dans l'app YouTube, seulement sur youtube.com dans un navigateur.
- Sur tablette et téléphone, l'installation se fait à la main (copier le code dans un favori). Sur Android, on lance le favori en tapant son nom (`boucle`) dans la barre d'adresse.
- Sur iPhone, le plein écran est celui du système : le panneau n'y apparaît pas.
- Le menu de vitesse de YouTube est ignoré tant que le panneau est ouvert : c'est le panneau qui décide. Pendant une pub, le panneau ne touche à rien.
- Au-delà d'environ x4, les navigateurs coupent le son.
- La boucle est vérifiée toutes les 50 ms : à x8, B peut être dépassé d'environ 0,4 s. En arrière-plan, la vérification suit la vidéo (environ 4 fois par seconde).
- A, B, la vitesse et les notes sont retenus par vidéo dans le navigateur (localStorage de youtube.com). Ils ne sont pas synchronisés entre appareils.
- Si YouTube change la structure de sa page, le favori peut cesser de marcher.
