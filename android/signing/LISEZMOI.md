# Clé de signature de l'appli Android

Cette clé signe chaque APK construit par GitHub Actions, pour que les mises à jour s'installent par-dessus l'ancienne version sans effacer A, B et les notes.

Elle est publique, choix fait exprès : ainsi l'APK se construit sans réglage sur GitHub. Conséquence : n'importe qui peut signer un APK qui passerait pour une mise à jour de Boucle Vidéo.
**N'installe Boucle Vidéo que depuis la page des releases de ce dépôt.**

Empreinte SHA-256 du certificat (aussi affichée dans chaque release) :

    A8:46:07:D8:81:33:D9:C3:2D:0E:55:F3:76:04:A4:FE:1F:ED:02:DF:2C:5F:44:A5:C4:06:89:46:94:1E:EA:74

Si les secrets `KEYSTORE_B64` et `KEYSTORE_PASS` existent dans le dépôt, ils remplacent cette clé (voir le README).
