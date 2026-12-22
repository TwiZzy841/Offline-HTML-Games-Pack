# Offline Arcade 3D

Sélecteur local pour les 352 fichiers du dossier `offline/`. Le catalogue comprend 14 genres. Le lanceur ne modifie aucun fichier de jeu.

## Utilisation

- **Windows x64** — Extraire ensemble `Offline Arcade.exe` et `WebView2Loader.dll` à côté du dossier `offline`. Lancer l’application. Si tes jeux sont ailleurs, ouvre les réglages et choisis le dossier qui contient les fichiers HTML. Le runtime Microsoft Edge WebView2 doit être installé.
- **Navigateur** — Placer le fichier compilé `Offline-Arcade-3D.html` à la racine du pack, à côté du dossier `offline`. Ouvrir ce fichier dans un navigateur moderne. L’aperçu WebGL 2 est remplacé par une jaquette fixe si l’accélération 3D est indisponible.
- **Navigation** — Cliquer sur une jaquette pour sélectionner le jeu, puis sur Jouer. Les flèches gauche et droite changent de jeu et la touche / active la recherche. Faire glisser la cartouche pour la tourner. Le cœur ajoute ou retire un favori. Le bouton de lecture aléatoire sélectionne un jeu parmi les résultats courants.

Sous Windows, Jouer ouvre une fenêtre de jeu du lanceur. Fermer la fenêtre de jeu ramène à la console. Le lecteur utilise une vue native Wry séparée et sert uniquement le fichier sélectionné sur 127.0.0.1. Un autre port est choisi si celui du jeu est occupé. Les réglages proposent aussi une ouverture locale directe dans le lecteur. Les données de WebView2 sont séparées de celles de Chrome. La version navigateur conserve son fonctionnement par onglets.

### Sauvegardes

Sous Windows, le lanceur utilise `%APPDATA%\games.offline.arcade\arcade.sqlite3` pour le dossier, les favoris, l’historique et les archives de sauvegarde. Fermer le lanceur avant de copier la base pour la transférer.

Si le jeu propose une fonction d’export, enregistrer le fichier depuis le jeu. Sélectionner ce jeu dans le lanceur, ouvrir **Réglages → Sauvegardes → Archiver un fichier** et choisir le fichier (64 Mio maximum). Chaque import ajoute une version datée. Pour restaurer une version, cliquer dessus, enregistrer une copie sous un nom disponible et utiliser la fonction d’import du jeu. Le lanceur ne lit pas les données privées du navigateur.

La version navigateur utilise le stockage local pour les favoris, les jeux récents et les préférences, selon les permissions du navigateur. Elle ouvre les chemins relatifs `./offline/<nom du fichier>`. La détection des fichiers et les archives SQLite sont propres à l’application native.

## Compilation

Depuis `launcher/`, utiliser Node.js 22.12+ ou 24, npm, Rust stable 1.92+ et les [prérequis Tauri 2](https://v2.tauri.app/start/prerequisites/) de la plateforme pour le natif.

```sh
npm ci
npm run tauri dev
npm run tauri build -- --no-bundle
```

Sous Windows, le binaire est produit dans `src-tauri/target/release/`. Conserver les DLL éventuellement produites dans ce même répertoire avec l’exécutable. Pour une compilation GNU Windows x64, conserver notamment `WebView2Loader.dll`.

```sh
npm run portable
```

Copier `dist/portable/index.html` à côté de `offline/` sous le nom `Offline-Arcade-3D.html`. La compilation frontale séparée (`npm run build`) est destinée à Tauri. Pour développer l’interface seule, utiliser `npm run dev`.

### Création 3D

Les sources modifiables sont dans `blender/`. Les exports sont déjà présents dans le projet. Les commandes suivantes recréent les deux fichiers Blender et écrasent les exports. Utiliser Blender 4.3.2 depuis `launcher/`.

```sh
blender -b -P blender/cartridge.py
blender -b -P blender/orbit.py
```

Three.js et React Three Fiber chargent la cartouche glTF et appliquent la jaquette avec un shader GLSL. GSAP anime le changement de sélection. Le paysage est un rendu fixe Blender. `src/games.json` fournit les noms de fichiers autorisés au code Rust et les titres, genres et jaquettes à React.

### Crédits

Les jaquettes de `src/covers/` proviennent de [coversv5.zip](https://github.com/cooldude2349/offline-games-downloader/blob/HEAD/coversv5.zip) du projet [offline-games-downloader](https://github.com/cooldude2349/offline-games-downloader). Les illustrations, titres et marques restent la propriété de leurs ayants droit. Polices Manrope et Barlow Condensed via Fontsource. Icônes Lucide.

## Installation Windows 2.0

La version complète contient les 352 fichiers. Extraire le ZIP entier et garder le dossier offline à côté de l’exécutable. Le fichier Console.html est une alternative pour ouvrir la bibliothèque dans le navigateur sans WebView2.

La version légère récupère les jeux absents un par un depuis GitHub avec ureq. Les fichiers sont vérifiés par taille et somme SHA-256 avant installation. Un dossier complet situé à côté du lanceur prend la priorité sur un ancien dossier enregistré. Sinon, le chemin enregistré reste actif tant qu’il existe. Par défaut, les téléchargements vont dans %LOCALAPPDATA%/games.offline.arcade/offline. Le catalogue complet occupe environ 5,7 Go décompressé. Mettre en pause conserve les jeux déjà installés. Pour réinstaller un fichier endommagé, le déplacer hors du dossier des jeux et relancer le téléchargement.

Le lecteur natif utilise [Wry](https://github.com/tauri-apps/wry) via Tauri et Microsoft Edge WebView2. Les données de sauvegarde sont propres au mode de lecture. Les flèches et Entrée ou la croix directionnelle et A permettent de sélectionner et lancer un jeu. Utiliser F ou Y pour les favoris.
