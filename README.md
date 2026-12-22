# Offline Arcade

Un lanceur Windows pour la collection des 352 jeux HTML. L’interface de sélection, les objets en trois dimensions et les illustrations de studio sont réalisés avec Blender, React, TypeScript et Three.js. Les jeux s’ouvrent dans leur propre fenêtre du lanceur avec WebView2.

## Télécharger

La page [Releases sur GitHub](https://github.com/TwiZzy841/Offline-HTML-Games-Pack/releases/latest) contient deux versions pour Windows x64.

- **Version légère** — `Offline Arcade.exe` et `WebView2Loader.dll`. Extraire les deux fichiers ensemble, puis lancer l’exécutable. Le lanceur récupère automatiquement les jeux manquants depuis GitHub, vérifie chaque fichier, et commence par PolyTrack. Les jeux demandés passent en tête de la file. La collection complète occupe environ 5,7 Go une fois installée.
- **Version complète** — le même lanceur, `Console.html` et les 352 jeux. Extraire le ZIP puis lancer `Offline Arcade.exe`. Le dossier `offline` doit rester à côté du programme. Aucun téléchargement de jeu n’est nécessaire.

Microsoft Edge WebView2 doit être installé. Dans la version complète, `Console.html` sert de solution de repli dans un navigateur. Les jeux lancés de cette manière s’ouvrent dans des onglets du navigateur. Les deux fichiers Windows sont compilés avec les composants WebView2 de Tauri.

## Navigation

Les trois onglets ouvrent les jeux, la collection et les favoris. La collection dispose d’une recherche, des filtres par genre et des options pour trier les jeux installés ou récents. L’accueil montre le jeu sélectionné, sa jaquette, sa description et une scène Blender en grand format.

Les flèches changent de jeu et Entrée le lance. `F` ajoute le jeu aux favoris, `V` ouvre le modèle 3D, `/` lance la recherche, et Échap revient en arrière. Avec une manette, utilise la croix, A, B, X, Y, LB et RB. Le profil local, les préférences et la gestion du dossier des jeux sont accessibles depuis les icônes en haut à droite.

Dans la galerie, fais glisser la souris ou le doigt pour examiner un objet. La molette et les commandes de zoom rapprochent la vue. Les fichiers glTF servent à l’aperçu interactif et les rendus Blender JPEG à l’accueil.

## Télécharger ou reprendre des jeux

Le lanceur conserve les fichiers installés et reprend l’installation des jeux absents. Chaque téléchargement est vérifié avec la taille et la somme SHA-256 du catalogue. On peut mettre la file en pause et donner la priorité au jeu choisi.

Les réglages permettent de sélectionner un dossier de jeux existant. Si le jeu reste sur un écran vide, ferme la fenêtre du jeu et essaie le mode de compatibilité dans les paramètres. Les sauvegardes peuvent être propres au mode de lecture. Les favoris, l’historique, le chemin du dossier et les archives de sauvegarde sont enregistrés dans la base SQLite locale du lanceur.

## Développement

Depuis le dossier `launcher`, Node.js 22.12 ou 24, npm, Rust stable 1.92 et les dépendances de compilation Tauri sont nécessaires.

```sh
npm ci
npm run build
npm run portable
```

Pour le natif, utilise `npm run tauri dev` ou `npm run tauri build -- --no-bundle`. Sous Windows x64, garder `WebView2Loader.dll` avec le binaire.

### Modèles Blender

Les sources paramétriques et les rendus sont dans `blender/`. Les 20 modèles originaux comprennent une voiture, un skateboard, une île flottante, un cube articulé, un casque, un ballon, un appareil photo, un lance-pierre, un gyroscope, une manette, des pièces, une forteresse, un casque stéréo, une boussole, un bouclier, un café, un avion, des raquettes, des dés et une borne d’arcade. Les scènes sont générées et exportées depuis Blender. Les modèles `.glb` sont compressés avec glTF Transform avant d’entrer dans `src/gallery/`.

La navigation du catalogue s’appuie sur `src/games.json`. La taille et les empreintes des fichiers téléchargeables sont dans `src-tauri/packs.json`.
