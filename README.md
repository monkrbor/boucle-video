<div align="center">

# Boucle Vidéo

**Répète un passage d'une vidéo YouTube en boucle et change sa vitesse de x0.25 à x8.**

Gratuit, sans pub, sans compte, code ouvert. Une appli pour Android, un favori pour iPhone et ordinateur.

### [Installer Boucle Vidéo](https://monkrbor.github.io/boucle-video/) · [Télécharger l'appli Android](https://github.com/monkrbor/boucle-video/releases/latest/download/BoucleVideo.apk)

</div>

## Sommaire

- [Ce que fait l'app](#ce-que-fait-lapp)
- [Installer](#installer)
- [Utiliser](#utiliser)
- [Problèmes fréquents](#problèmes-fréquents)
- [Pour les développeurs](#pour-les-développeurs)

## Ce que fait l'app

- **Boucle A/B.** « Poser A », « Poser B », puis « Boucle » : le passage se répète. Sans A ni B, toute la vidéo tourne en boucle.
- **Vitesse de x0.25 à x8.** Par pas de 0.25 jusqu'à x2, puis de 0.5 jusqu'à x8.
- **Notes.** Une zone de notes par vidéo, avec « Insérer le temps » pour noter le moment exact.
- **Tout est retenu.** A, B, la vitesse et les notes sont gardés pour chaque vidéo, sur l'appareil.
- **Raccourcis clavier** (ordinateur) : Ctrl+B recule de 5 s, Ctrl+L boucle, Ctrl+P pause, Ctrl+U plus vite, Ctrl+J moins vite.
- **Boutons tactiles** sur tablette et téléphone : −5 s, Pause / Lecture, réduire le panneau.

## Installer

La page **[monkrbor.github.io/boucle-video](https://monkrbor.github.io/boucle-video/)** détecte ton appareil et montre les bonnes étapes.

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

1. Ouvre une vidéo : dans l'appli Boucle Vidéo, ou sur youtube.com dans le navigateur puis lance le favori **boucle**.
2. Le panneau apparaît en bas de l'écran. Pose A et B, active la boucle, règle la vitesse.
3. A et B se tapent aussi à la main : `45`, `1:30` ou `1:02:30`. Pour effacer A ou B, vide le champ.

## Problèmes fréquents

- **Pas de son au-delà de x4 environ.** C'est le navigateur qui coupe le son à ces vitesses. La vidéo continue.
- **Le menu de vitesse de YouTube ne change rien.** Tant que le panneau est ouvert, c'est lui qui décide de la vitesse.
- **Le favori ne fait rien sur iPhone.** Utilise Safari, pas Brave ni Chrome.
- **Sur Android, le favori lance une recherche.** Tape `boucle` dans la barre d'adresse et touche la suggestion avec l'étoile, pas Entrée. Ou installe l'appli.
- **Mise à jour de l'appli Android refusée.** Désinstalle l'ancienne version d'abord (voir [Signature de l'APK](#signature-de-lapk)).
- **Pas de connexion à son compte Google dans l'appli.** Google refuse les connexions depuis les applis de ce type. L'appli marche sans compte.
- **Sur iPhone, le panneau disparaît en plein écran.** Le plein écran d'iPhone est celui du système. Sors du plein écran pour te servir du panneau.
- **Si YouTube change sa page**, le panneau peut cesser de marcher jusqu'à une mise à jour.

### Pourquoi pas un lecteur YouTube intégré dans une page ?

Le lecteur intégrable de YouTube (IFrame API) plafonne la vitesse à x2 ([documentation](https://developers.google.com/youtube/iframe_api_reference#setPlaybackRate)). Sur youtube.com, la vidéo accepte jusqu'à x16. L'appli et le favori agissent donc sur la page de YouTube elle-même.
Rien n'est téléchargé ni copié : seules la vitesse et la position de lecture changent, dans ton appareil. Les [conditions d'utilisation de YouTube](https://www.youtube.com/t/terms) interdisent de récupérer les vidéos hors de leurs lecteurs, ce que cette approche évite.

## Pour les développeurs

JavaScript vanilla, sans dépendance ni serveur. Le site est servi par GitHub Pages.

| Fichier | Rôle |
|---|---|
| `logic.js` | Logique pure : vitesses, boucle A/B, temps h:mm:ss, ID YouTube. |
| `boucle.js` | Le panneau ajouté à youtube.com. Avec `window.BOUCLE_APP`, mode appli : pas de bouton fermer, caché hors des vidéos. |
| `index.html`, `style.css` | La page d'installation. Elle assemble `logic.js` et `boucle.js` dans le favori. |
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

Sans secret, chaque construction crée une nouvelle clé : pour mettre à jour, il faut désinstaller l'ancienne appli, ce qui efface A, B et les notes.
Pour des mises à jour par-dessus l'ancienne version, crée une clé une fois et ajoute deux secrets au dépôt (*Settings → Secrets and variables → Actions*) :

```sh
keytool -genkeypair -keystore boucle.jks -storetype PKCS12 -alias bouclevideo -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Boucle Video"
base64 -w0 boucle.jks   # → secret KEYSTORE_B64 ; le mot de passe choisi → secret KEYSTORE_PASS
```

Garde `boucle.jks` et son mot de passe : sans eux, plus de mise à jour possible par-dessus l'appli installée.
