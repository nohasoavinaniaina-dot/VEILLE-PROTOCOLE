# AROVY Veille & Protocoles : logiciel Windows (.exe)

Le workflow `.github/workflows/exe.yml` construit l'installateur Windows (Electron) à partir de `index.html` (racine du dépôt) et le publie dans **Releases** > `exe-latest` > `AROVY-Veille-Setup.exe`.

- Construire : automatique à chaque modification d'un .html ou de `windows/`, ou Actions > « Construire le logiciel Windows (.exe) » > Run workflow.
- Installer : double-clic sur l'installateur. SmartScreen : « Informations complémentaires » > « Exécuter quand même ».
- Licence : au premier lancement, le logiciel affiche un code ordinateur. Le saisir dans `generateur-licences-arovy-veille.html` (outil privé), puis coller le code d'activation reçu.
