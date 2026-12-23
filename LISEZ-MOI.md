# AROVY Veille & Protocoles

Veille et gestion des protocoles d'AROVY Healthcare (VAD, Urgence, Réanimation, Hospitalisation IMM). Fonctionne hors ligne, en APK Android et EXE Windows, avec licence par appareil.

## Dépôt GitHub : AROVY-VEILLE-PROTOCOLES
- `index.html` : l'application (un seul fichier).
- `apk/` : projet Android (Capacitor), keystore `arovyveille.keystore`, clé publique de licence.
- `windows/` : projet Windows (Electron).
- `.github/workflows/apk.yml` et `exe.yml` : constructions automatiques.

## Construire
1. Créer un dépôt **PRIVÉ** `AROVY-VEILLE-PROTOCOLES` et y déposer tout le contenu du zip (en conservant les dossiers, dont `.github`).
2. Onglet **Actions** → **Construire l'APK Android** → **Run workflow** → l'APK `AROVY-Veille.apk` apparaît dans **Releases** (`apk-latest`).
3. Idem avec **Construire le logiciel Windows (.exe)** → `AROVY-Veille-Setup.exe` (`exe-latest`).

## Mise à jour
Remplacer seulement `index.html`, relancer le workflow, installer l'APK par-dessus l'ancien. Le keystore `apk/arovyveille.keystore` ne doit jamais être perdu ni remplacé : sans lui, plus de mise à jour par-dessus l'ancien APK.

## Licence
Au premier lancement, l'application affiche un code appareil (10 caractères). Le saisir dans `generateur-licences-arovy-veille.html` (fichier **PRIVÉ**, jamais sur GitHub : il contient la clé privée), puis envoyer au client le code d'activation obtenu. Une licence par appareil ; elle est conservée après fermeture.

## PDF et sauvegarde
- **Android** : « Consulter » ouvre le PDF avec le lecteur PDF du téléphone (à installer si absent, par ex. Google Drive). « Télécharger » et « Sauvegarde » ouvrent le sélecteur de fichiers pour choisir le dossier. « Imprimer / enregistrer en PDF » : choisir « Enregistrer au format PDF ».
- **Windows** : « Consulter » ouvre le PDF dans une fenêtre ; l'impression passe par « Microsoft Print to PDF ».
- La veille PubMed demande une connexion internet ; le reste fonctionne hors ligne.

## Données
Les fiches sont enregistrées sur l'appareil, sans chiffrement. Penser à « Sauvegarder » régulièrement (menu de l'application) et à protéger l'appareil.
