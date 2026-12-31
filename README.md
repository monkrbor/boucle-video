<div align="center">

# Boucle Vidéo

**Répète un passage d'une vidéo YouTube en boucle, change sa vitesse et prends des notes.**

Gratuit, sans pub, sans compte, code ouvert. Une appli web installable sur iPhone, Android et ordinateur, et jusqu'à x8 avec l'appli Android ou le favori.

### [Ouvrir Boucle Vidéo](https://monkrbor.github.io/boucle-video/) · [Installer (jusqu'à x8)](https://monkrbor.github.io/boucle-video/installer.html) · [Télécharger l'appli Android](https://github.com/monkrbor/boucle-video/releases/latest/download/BoucleVideo.apk)

</div>

## Sommaire

- [Ce que fait l'app](#ce-que-fait-lapp)
- [Installer](#installer)
- [Utiliser](#utiliser)
- [Problèmes fréquents](#problèmes-fréquents)
- [Pour les développeurs](#pour-les-développeurs)

## Ce que fait l'app

Deux façons de s'en servir :

| | Appli web | Appli Android, favori |
|---|---|---|
| Où | [monkrbor.github.io/boucle-video](https://monkrbor.github.io/boucle-video/), installable sur l'écran d'accueil | sur youtube.com, avec le même panneau |
| Vitesse | x0.25 à x2 | x0.25 à x8 |
| Appareils | tous | Android (appli), iPhone et ordinateur (favori) |

- **Boucle A/B.** « Poser A », « Poser B », puis « Boucle » : le passage se répète. Sans A ni B, toute la vidéo tourne en boucle.
- **Le même panneau partout** : appli web, appli Android et favori ont exactement les mêmes boutons.
- **Barre A–B.** Fais glisser les deux curseurs sur la durée de la vidéo, ou pose A et B au moment voulu, ou tape les temps.
- **Lecture** : aller à A, −5 s, Lecture / Pause, +5 s.
- **Vitesse au centième.** −− et ++ changent de 0,10, − et + de 0,05. Tu peux aussi taper la vitesse (`1,35`). De x0,25 à x8 (x2 dans l'appli web).
- **Dossiers de boucles.** « Boucle actuelle » : donne-lui un nom, choisis un dossier, « Enregistrer ». Chaque dossier garde ses boucles (vidéo, A, B, vitesse) ; touche-en une pour la rejouer, même depuis une autre vidéo.
- **Compteur de répétitions.** Affiche combien de fois le passage a recommencé. Il repart de zéro quand tu relances la boucle, changes A ou B, ou changes de vidéo.
- **Notes.** Une zone de notes par vidéo (bouton « Notes »), avec « Insérer le temps » pour noter le moment exact.
- **Tout est retenu.** A, B, la vitesse, les notes et les dossiers sont gardés sur l'appareil. L'appli web garde aussi la liste des vidéos récentes. Chaque version garde ses propres dossiers : ceux de l'appli web ne se voient pas dans l'appli Android ou le favori, et inversement.
- **Partage.** Depuis l'appli YouTube, « Partager » vers Boucle Vidéo ouvre la vidéo (appli Android, ou appli web installée sur Android).
- **Raccourcis clavier** (ordinateur) : Ctrl+B recule de 5 s, Ctrl+L boucle, Ctrl+P pause, Ctrl+U plus vite (+0,05), Ctrl+J moins vite (−0,05).

## Installer

### L'appli web (tous les appareils, jusqu'à x2)

Ouvre **[monkrbor.github.io/boucle-video](https://monkrbor.github.io/boucle-video/)** et colle un lien YouTube. Pour l'avoir sur l'écran d'accueil :

- **iPhone, iPad** : dans Safari, Partager, puis « Sur l'écran d'accueil ».
- **Android** : dans Chrome ou Brave, menu ⋮, puis « Installer l'appli » ou « Ajouter à l'écran d'accueil ».
- **Ordinateur** : dans Chrome, Edge ou Brave, l'icône d'installation dans la barre d'adresse.

### Jusqu'à x8

La page **[installer.html](https://monkrbor.github.io/boucle-video/installer.html)** détecte ton appareil et montre les bonnes étapes.

### Android (tablette ou téléphone) : l'appli

1. Télécharge **[BoucleVideo.apk](https://github.com/monkrbor/boucle-video/releases/latest/download/BoucleVideo.apk)** et ouvre le fichier.
2. Android demande d'autoriser l'installation depuis ce navigateur : touche **Paramètres**, active l'option, reviens en arrière.
3. Touche **Installer**.

L'appli ouvre YouTube avec le panneau déjà dedans. Depuis l'appli YouTube : **Partager** sous une vidéo, puis **Boucle Vidéo**.

### iPhone et iPad : le favori, dans Safari

Apple n'autorise pas d'appli hors de l'App Store. Sur iPhone, le panneau passe par un favori (« bookmarklet »), dans **Safari** : Brave sur iPhone ne lance pas ce type de favori.
Ouvre la page d'installation dans Safari et suis les étapes : copier le code, ajouter un signet, remplacer son adresse par le code.

### Ordinateur : le favori

Ouvre la page d'installation, affiche la barre des favoris (Ctrl+Maj+B) et glisse-y le bouton **boucle**.

## Utiliser

1. Ouvre une vidéo : colle son lien dans l'appli web, ouvre-la dans l'appli Android, ou va sur youtube.com et lance le favori **boucle**.
2. Pose A et B (ou fais glisser la barre), active la boucle, règle la vitesse. Avec l'appli Android et le favori, le panneau est en bas de l'écran.
3. Pour garder la boucle : « Dossiers », un nom, un dossier, « Enregistrer ».
4. A et B se tapent aussi à la main : `45`, `1:30` ou `1:02:30`. Pour effacer A ou B, vide le champ.

## Problèmes fréquents

- **Pas de son au-delà de x4 environ.** C'est le navigateur qui coupe le son à ces vitesses. La vidéo continue.
- **L'appli web s'arrête à x2.** C'est la limite du lecteur YouTube intégrable. Pour plus, utilise l'appli Android ou le favori. Si le lecteur arrondit une vitesse fine (x1,05), le panneau l'indique.
- **Le favori se ferme quand tu ouvres une boucle d'une autre vidéo.** La page change : relance le favori, la boucle s'applique toute seule. L'appli Android le fait sans rien toucher.
- **Le menu de vitesse de YouTube ne change rien** (appli Android, favori). Tant que le panneau est ouvert, c'est lui qui décide de la vitesse.
- **Le favori ne fait rien sur iPhone.** Utilise Safari, pas Brave ni Chrome.
- **Sur Android, le favori lance une recherche.** Tape `boucle` dans la barre d'adresse et touche la suggestion avec l'étoile, pas Entrée. Ou installe l'appli.
- **Mise à jour de l'appli Android refusée.** Arrive seulement si ton appli vient d'avant la version 1.3 : désinstalle-la, puis installe la nouvelle. Ensuite, les mises à jour passent par-dessus.
- **Pas de connexion à son compte Google dans l'appli.** Google refuse les connexions depuis les applis de ce type. L'appli marche sans compte.
- **Sur iPhone, le panneau disparaît en plein écran.** Le plein écran d'iPhone est celui du système. Sors du plein écran pour te servir du panneau.
- **Si YouTube change sa page**, le panneau peut cesser de marcher jusqu'à une mise à jour.

### Pourquoi l'appli web s'arrête à x2 ?

Le lecteur intégrable de YouTube (IFrame API) plafonne la vitesse à x2 ([documentation](https://developers.google.com/youtube/iframe_api_reference#setPlaybackRate)). Sur youtube.com, la vidéo accepte jusqu'à x16. L'appli Android et le favori agissent donc sur la page de YouTube elle-même.
Rien n'est téléchargé ni copié : seules la vitesse et la position de lecture changent, dans ton appareil. Les [conditions d'utilisation de YouTube](https://www.youtube.com/t/terms) interdisent de récupérer les vidéos hors de leurs lecteurs, ce que cette approche évite.

## Pour les développeurs

JavaScript vanilla, sans dépendance ni serveur. Le site est servi par GitHub Pages.

| Fichier | Rôle |
|---|---|
| `logic.js` | Logique pure : vitesses, boucle A/B, temps h:mm:ss, ID YouTube, lecture des dossiers. |
| `boucle.js` | Le panneau, le même partout : ajouté à youtube.com par le favori et l'appli Android (`window.BOUCLE_APP` : pas de bouton fermer), et intégré à l'appli web (`window.BOUCLE_WEB`, `startBoucle()`). |
| `index.html`, `app.js`, `app.css` | L'appli web : lecteur YouTube intégré (IFrame API) présenté au panneau comme une vidéo, vidéos récentes. |
| `manifest.webmanifest`, `sw.js`, `icon*` | Ce qui rend l'appli web installable (PWA) et la fait s'ouvrir hors ligne. |
| `installer.html`, `style.css` | La page d'installation de l'appli Android et du favori. Elle assemble `logic.js` et `boucle.js` dans le favori. |
| `android/` | L'appli Android : une WebView sur m.youtube.com qui charge `logic.js` et `boucle.js` (copiés à la construction). |
| `tests/cas.js` | Les cas de test de `logic.js`, partagés par `tests.html` (navigateur) et `tests/run.js` (Node). |

### Tests

```sh
node tests/run.js
```

Ou ouvre `tests.html` dans un navigateur. GitHub Actions lance les tests à chaque envoi.

### Appli Android

GitHub Actions construit l'APK à chaque modification de `android/`, `logic.js` ou `boucle.js` sur `main`, et le publie dans la release `apk`.
En local (Java 17+ et le SDK Android) :

```sh
gradle -p android assembleRelease
```

### Signature de l'APK

Chaque APK est signé avec la clé du dépôt (`android/signing/`), toujours la même : les mises à jour s'installent par-dessus l'ancienne version, sans rien perdre.
Cette clé est publique (voir `android/signing/LISEZMOI.md`) : **n'installe Boucle Vidéo que depuis les [releases de ce dépôt](https://github.com/monkrbor/boucle-video/releases)**. L'empreinte du certificat est affichée dans chaque release.

Pour une clé privée à la place : crée-la, puis ajoute deux secrets au dépôt (*Settings → Secrets and variables → Actions*). Attention, changer de clé oblige à réinstaller l'appli une fois.

```sh
keytool -genkeypair -keystore boucle.jks -storetype PKCS12 -alias bouclevideo -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Boucle Video"
base64 -w0 boucle.jks   # → secret KEYSTORE_B64 ; le mot de passe choisi → secret KEYSTORE_PASS
```
