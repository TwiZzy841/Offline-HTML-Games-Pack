(function () {
  "use strict";

  const GENRE_INFO = {
    "Sports": { icon: "◉", a: "#234881", b: "#16233e", short: "SPORT" },
    "Course et pilotage": { icon: "↗", a: "#275379", b: "#142745", short: "VITESSE" },
    "Plateforme et parcours": { icon: "✦", a: "#51418a", b: "#251e4c", short: "PARCOURS" },
    "Action et combat": { icon: "✹", a: "#8a384e", b: "#3d1c3e", short: "ACTION" },
    "Stratégie, simulation et gestion": { icon: "⌂", a: "#346d68", b: "#172d3a", short: "STRATÉGIE" },
    "Puzzle et logique": { icon: "◇", a: "#276d7d", b: "#18304c", short: "PUZZLE" },
    "Arcade et multijoueur": { icon: "✧", a: "#7551a0", b: "#2b2257", short: "ARCADE" },
    "Aventure et horreur": { icon: "☾", a: "#485177", b: "#202237", short: "AVENTURE" },
    "Quiz et musique": { icon: "♫", a: "#964f82", b: "#3c2557", short: "MUSIQUE" }
  };
  const FEATURED_IDS = ["geometry-dash", "moto-x3m", "bad-ice-cream", "pac-man", "1v1.lol"];
  const STORAGE = { favorites: "playroom-favorites-v1", recent: "playroom-recent-v1" };
  const state = {
    games: [],
    genres: [],
    genre: "",
    view: "home",
    search: "",
    favoritesOnly: false,
    sort: "az",
    favorites: readStorage(STORAGE.favorites, []),
    recent: readStorage(STORAGE.recent, []),
    randomOrder: [],
    heroIndex: 0,
    selectedGame: null,
    toastTimer: null
  };
  const $ = function (id) { return document.getElementById(id); };
  const els = {
    navCount: $("nav-count"),
    sideGenres: $("side-genres"),
    sidebarTotal: $("sidebar-total"),
    currentLocation: $("current-location"),
    heroKicker: $("hero-kicker"),
    heroTitle: $("hero-title"),
    heroDescription: $("hero-description"),
    heroGenre: $("hero-genre"),
    heroCover: $("hero-cover"),
    heroSymbol: $("hero-symbol"),
    heroCoverTitle: $("hero-cover-title"),
    heroPlay: $("hero-play"),
    heroPlayLabel: $("hero-play-label"),
    heroPagination: $("hero-pagination"),
    recentHeading: $("recent-heading"),
    recentRow: $("recent-row"),
    recentSection: $("recent-section"),
    genreCards: $("genre-cards"),
    libraryEyebrow: $("library-eyebrow"),
    libraryTitle: $("library-title"),
    quickSearch: $("quick-search"),
    librarySearch: $("library-search"),
    sortSelect: $("sort-select"),
    favoritesFilter: $("favorites-filter"),
    filterPills: $("filter-pills"),
    resultsCount: $("results-count"),
    gameGrid: $("game-grid"),
    emptyState: $("empty-state"),
    detailsBackdrop: $("details-backdrop"),
    detailsModal: $("details-modal"),
    modalCover: $("modal-cover"),
    modalCoverSymbol: $("modal-cover-symbol"),
    modalCoverTitle: $("modal-cover-title"),
    modalGenre: $("modal-genre"),
    modalTitle: $("modal-title"),
    modalDescription: $("modal-description"),
    modalFavorite: $("modal-favorite"),
    modalFile: $("modal-file"),
    player: $("player-overlay"),
    gameFrame: $("game-frame"),
    toast: $("toast")
  };

  function readStorage(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* storage can be disabled */ }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char];
    });
  }

  function getGame(id) {
    return state.games.find(function (game) { return game.id === id; });
  }

  function shortTitle(game, maxWords) {
    const words = game.title.replace(/\s+/g, " ").trim().split(" ");
    const lineCount = maxWords || 3;
    if (words.length <= lineCount) return words.map(escapeHtml).join("<br>");
    const cut = Math.ceil(words.length / 2);
    return words.slice(0, cut).map(escapeHtml).join(" ") + "<br>" + words.slice(cut).map(escapeHtml).join(" ");
  }

  function paletteFor(game) {
    const info = GENRE_INFO[game.genre] || GENRE_INFO["Arcade et multijoueur"];
    let hash = 0;
    for (let i = 0; i < game.id.length; i++) hash = (hash * 31 + game.id.charCodeAt(i)) | 0;
    const hue = Math.abs(hash) % 18;
    const shift = hue - 9;
    return {
      a: "color-mix(in srgb, " + info.a + " " + (92 + shift) + "%, #8b72ff)",
      b: "color-mix(in srgb, " + info.b + " " + (92 - shift) + "%, #091323)",
      icon: info.icon,
      short: info.short
    };
  }

  function updateGenrePills() {
    const allActive = !state.genre;
    const buttons = ['<button class="filter-pill ' + (allActive ? "is-active" : "") + '" data-genre="" type="button">Tout <span>' + state.games.length + "</span></button>"];
    state.genres.forEach(function (genre) {
      const count = state.games.filter(function (game) { return game.genre === genre; }).length;
      buttons.push('<button class="filter-pill ' + (state.genre === genre ? "is-active" : "") + '" data-genre="' + escapeHtml(genre) + '" type="button">' + escapeHtml(genre) + " <span>" + count + "</span></button>");
    });
    els.filterPills.innerHTML = buttons.join("");
  }

  function renderGenres() {
    const side = [];
    const cards = [];
    state.genres.forEach(function (genre) {
      const info = GENRE_INFO[genre] || GENRE_INFO["Arcade et multijoueur"];
      const count = state.games.filter(function (game) { return game.genre === genre; }).length;
      side.push('<button class="nav-item ' + (state.genre === genre && state.view === "all" ? "is-active" : "") + '" data-genre="' + escapeHtml(genre) + '" type="button"><span class="nav-icon">' + info.icon + '</span><span>' + escapeHtml(genre) + '</span></button>');
      cards.push('<button class="genre-card" data-genre="' + escapeHtml(genre) + '" type="button" style="--genre-a:' + info.a + ';--genre-b:' + info.b + '"><span class="genre-card-icon">' + info.icon + '</span><span class="genre-card-title">' + escapeHtml(genre) + '<span class="genre-card-count">' + count + " jeux</span></span></button>");
    });
    els.sideGenres.innerHTML = side.join("");
    els.genreCards.innerHTML = cards.join("");
    updateGenrePills();
  }

  function currentGames() {
    let list = state.games.slice();
    if (state.genre) list = list.filter(function (game) { return game.genre === state.genre; });
    if (state.favoritesOnly || state.view === "favorites") list = list.filter(function (game) { return state.favorites.indexOf(game.id) !== -1; });
    if (state.view === "recent") {
      const rank = new Map(state.recent.map(function (id, index) { return [id, index]; }));
      list = list.filter(function (game) { return rank.has(game.id); }).sort(function (a, b) { return rank.get(a.id) - rank.get(b.id); });
    }
    if (state.search) {
      const query = state.search.toLocaleLowerCase("fr");
      list = list.filter(function (game) {
        return (game.title + " " + game.id + " " + game.genre + " " + game.description).toLocaleLowerCase("fr").includes(query);
      });
    }
    if (state.sort === "za") list.sort(function (a, b) { return b.title.localeCompare(a.title, "fr"); });
    else if (state.sort === "genre") list.sort(function (a, b) { return a.genre.localeCompare(b.genre, "fr") || a.title.localeCompare(b.title, "fr"); });
    else if (state.sort === "random") {
      if (!state.randomOrder.length) state.randomOrder = shuffle(state.games.map(function (game) { return game.id; }));
      const order = new Map(state.randomOrder.map(function (id, index) { return [id, index]; }));
      list.sort(function (a, b) { return order.get(a.id) - order.get(b.id); });
    } else if (state.view !== "recent") list.sort(function (a, b) { return a.title.localeCompare(b.title, "fr"); });
    return list;
  }

  function cardMarkup(game, index) {
    const palette = paletteFor(game);
    const favorite = state.favorites.indexOf(game.id) !== -1;
    const recent = state.recent.indexOf(game.id) !== -1;
    return '<button class="game-card" data-id="' + escapeHtml(game.id) + '" type="button" aria-label="Ouvrir ' + escapeHtml(game.title) + '">' +
      '<span class="game-art" style="--art-a:' + palette.a + ';--art-b:' + palette.b + '">' +
      '<span class="game-symbol">' + palette.icon + '</span><span class="game-index">' + String(index + 1).padStart(3, "0") + "</span>" +
      '<span class="game-art-name">' + shortTitle(game) + "</span>" +
      (recent ? '<span class="game-badge">RÉCENT</span>' : "") +
      '<span class="favorite-mini ' + (favorite ? "is-favorite" : "") + '" data-favorite="' + escapeHtml(game.id) + '" role="button" tabindex="0" aria-label="' + (favorite ? "Retirer des favoris" : "Ajouter aux favoris") + '" aria-pressed="' + favorite + '">' + (favorite ? "♥" : "♡") + "</span>" +
      '</span><span class="game-card-meta"><span><span class="game-card-title">' + escapeHtml(game.title) + '</span><span class="game-card-genre">' + escapeHtml(game.genre) + "</span></span></span></button>";
  }

  function renderLibrary() {
    const list = currentGames();
    const total = list.length;
    const currentGenre = state.genre;
    let title = "Tous les jeux";
    let eyebrow = "TA COLLECTION COMPLÈTE";
    let location = state.view === "home" ? "ACCUEIL" : "BIBLIOTHÈQUE";
    if (state.view === "favorites" || state.favoritesOnly) { title = "Mes favoris"; eyebrow = "TES JEUX ENREGISTRÉS"; location = "FAVORIS"; }
    else if (state.view === "recent") { title = "Récemment joués"; eyebrow = "REPRENDS TA PARTIE"; location = "RÉCENTS"; }
    else if (currentGenre) { title = currentGenre; eyebrow = "COLLECTION PAR GENRE"; location = currentGenre.toLocaleUpperCase("fr"); }
    else if (state.search) { title = "Résultats de recherche"; eyebrow = "JEUX CORRESPONDANTS"; location = "RECHERCHE"; }
    els.libraryTitle.textContent = title;
    els.libraryEyebrow.textContent = eyebrow;
    els.currentLocation.textContent = location;
    els.resultsCount.innerHTML = '<strong>' + total + "</strong> " + (total === 1 ? "jeu trouvé" : "jeux trouvés") + (currentGenre ? " dans " + escapeHtml(currentGenre) : "");
    els.gameGrid.innerHTML = list.map(cardMarkup).join("");
    els.emptyState.hidden = total !== 0;
    els.gameGrid.hidden = total === 0;
    els.favoritesFilter.classList.toggle("is-active", state.favoritesOnly || state.view === "favorites");
    updateGenrePills();
  }

  function renderRecent() {
    const ids = state.recent.slice(0, 5);
    const games = ids.map(getGame).filter(Boolean);
    els.recentHeading.textContent = games.length ? "Reprendre une partie" : "À toi de jouer";
    if (!games.length) {
      const picks = FEATURED_IDS.map(getGame).filter(Boolean).slice(0, 4);
      els.recentRow.innerHTML = '<div class="recent-placeholder"><span>✦</span><span>Les jeux que tu lances apparaîtront ici. Pour commencer, essaie un de ces favoris.</span></div>' +
        picks.map(function (game) { return recentMarkup(game); }).join("");
    } else {
      els.recentRow.innerHTML = games.map(recentMarkup).join("");
    }
  }

  function recentMarkup(game) {
    const palette = paletteFor(game);
    return '<button class="recent-card" data-id="' + escapeHtml(game.id) + '" type="button"><span class="recent-thumb" style="background:linear-gradient(145deg,' + palette.a + ',' + palette.b + ')"><span>' + palette.icon + "</span></span><span class=\"recent-copy\"><strong>" + escapeHtml(game.title) + "</strong><small>" + escapeHtml(game.genre) + "</small></span></button>";
  }

  function renderHero() {
    const featured = FEATURED_IDS.map(getGame).filter(Boolean);
    if (!featured.length) return;
    state.heroIndex = state.heroIndex % featured.length;
    const game = featured[state.heroIndex];
    const palette = paletteFor(game);
    els.heroKicker.textContent = "SÉLECTION PLAYROOM · " + palette.short;
    els.heroTitle.innerHTML = "À l’affiche<br><em>" + escapeHtml(game.title) + ".</em>";
    els.heroDescription.textContent = game.description + " Choisis ton prochain défi et lance-toi.";
    els.heroGenre.textContent = escapeHtml(game.genre).toLocaleUpperCase("fr");
    els.heroSymbol.textContent = palette.icon;
    els.heroCoverTitle.innerHTML = shortTitle(game, 4);
    els.heroCover.style.background = "linear-gradient(150deg," + palette.a + ", " + palette.b + ")";
    els.heroPlayLabel.textContent = "Voir le jeu";
    els.heroPlay.dataset.id = game.id;
    els.heroPagination.innerHTML = featured.map(function (item, index) {
      return '<button class="hero-dot ' + (index === state.heroIndex ? "is-active" : "") + '" type="button" data-hero="' + index + '" aria-label="Jeu mis en avant : ' + escapeHtml(item.title) + '"></button>';
    }).join("");
  }

  function renderCounts() {
    const total = state.games.length;
    els.navCount.textContent = total;
    els.sidebarTotal.textContent = total + " jeux prêts";
    $("footer-count").textContent = total + " JEUX";
  }

  function setView(view) {
    state.view = view;
    state.favoritesOnly = view === "favorites";
    if (view === "home" || view === "all" || view === "favorites" || view === "recent") state.genre = "";
    document.querySelectorAll(".side-nav [data-view]").forEach(function (button) {
      button.classList.toggle("is-active", button.dataset.view === view);
    });
    renderGenres();
    renderLibrary();
    if (view !== "home") $("library-section").scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setGenre(genre) {
    state.genre = genre || "";
    state.view = "all";
    state.favoritesOnly = false;
    document.querySelectorAll(".side-nav [data-view]").forEach(function (button) { button.classList.toggle("is-active", button.dataset.view === "all" && !state.genre); });
    renderGenres();
    renderLibrary();
    $("library-section").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function showDetails(game) {
    if (!game) return;
    state.selectedGame = game;
    const palette = paletteFor(game);
    els.modalCover.style.setProperty("--art-a", palette.a);
    els.modalCover.style.setProperty("--art-b", palette.b);
    els.modalCover.style.background = "linear-gradient(145deg," + palette.a + "," + palette.b + ")";
    els.modalCoverSymbol.textContent = palette.icon;
    els.modalCoverTitle.innerHTML = shortTitle(game, 5);
    els.modalGenre.textContent = game.genre.toLocaleUpperCase("fr");
    els.modalTitle.textContent = game.title;
    els.modalDescription.textContent = game.description;
    els.modalFile.textContent = "Fichier de jeu · " + game.path;
    const favorite = state.favorites.indexOf(game.id) !== -1;
    els.modalFavorite.classList.toggle("is-favorite", favorite);
    els.modalFavorite.textContent = favorite ? "♥ Dans tes favoris" : "♡ Ajouter aux favoris";
    els.detailsBackdrop.hidden = false;
    els.detailsModal.focus();
  }

  function closeDetails() {
    els.detailsBackdrop.hidden = true;
    state.selectedGame = null;
  }

  function toggleFavorite(id) {
    const index = state.favorites.indexOf(id);
    if (index === -1) state.favorites.unshift(id);
    else state.favorites.splice(index, 1);
    state.favorites = state.favorites.slice(0, 352);
    saveStorage(STORAGE.favorites, state.favorites);
    renderLibrary();
    renderRecent();
    if (state.selectedGame && state.selectedGame.id === id) {
      const isFavorite = state.favorites.indexOf(id) !== -1;
      els.modalFavorite.classList.toggle("is-favorite", isFavorite);
      els.modalFavorite.textContent = isFavorite ? "♥ Dans tes favoris" : "♡ Ajouter aux favoris";
    }
    toast(index === -1 ? "Ajouté à tes favoris" : "Retiré de tes favoris");
  }

  function recordRecent(game) {
    state.recent = [game.id].concat(state.recent.filter(function (id) { return id !== game.id; })).slice(0, 20);
    saveStorage(STORAGE.recent, state.recent);
    renderRecent();
  }

  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () { els.toast.classList.remove("is-visible"); }, 2600);
  }

  function githubFallback(game) {
    return "https://github.com/TwiZzy841/Offline-HTML-Games-Pack/blob/master/" + game.path;
  }

  async function playGame(game) {
    if (!game) return;
    const localPath = encodeURI(game.path);
    try {
      const response = await fetch(localPath, { method: "HEAD", cache: "no-store" });
      if (response.ok) {
        recordRecent(game);
        closeDetails();
        $("player-title").textContent = game.title;
        $("player-genre").textContent = game.genre;
        els.gameFrame.src = localPath;
        els.player.hidden = false;
        return;
      }
    } catch (error) {
      /* A local file may be opened without a server; use the repository fallback below. */
    }
    toast("Le jeu n’est pas chargé dans cet aperçu. Ouverture de sa fiche dans le dépôt.");
    recordRecent(game);
    window.open(githubFallback(game), "_blank", "noopener,noreferrer");
  }

  function chooseRandom() {
    const list = currentGames();
    const pool = list.length ? list : state.games;
    const game = pool[Math.floor(Math.random() * pool.length)];
    if (game) showDetails(game);
  }

  function shuffle(items) {
    const output = items.slice();
    for (let i = output.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const value = output[i];
      output[i] = output[j];
      output[j] = value;
    }
    return output;
  }

  function syncSearch(value) {
    state.search = value.trim();
    if (els.quickSearch.value !== value) els.quickSearch.value = value;
    if (els.librarySearch.value !== value) els.librarySearch.value = value;
    renderLibrary();
  }

  function bindEvents() {
    document.addEventListener("click", function (event) {
      const viewButton = event.target.closest("[data-view]");
      if (viewButton) { event.preventDefault(); setView(viewButton.dataset.view); return; }
      const genreButton = event.target.closest("[data-genre]");
      if (genreButton) { setGenre(genreButton.dataset.genre); return; }
      const heroDot = event.target.closest("[data-hero]");
      if (heroDot) { state.heroIndex = Number(heroDot.dataset.hero); renderHero(); return; }
      const favoriteButton = event.target.closest("[data-favorite]");
      if (favoriteButton) { event.stopPropagation(); toggleFavorite(favoriteButton.dataset.favorite); return; }
      const gameButton = event.target.closest("[data-id]");
      if (gameButton) { showDetails(getGame(gameButton.dataset.id)); return; }
    });

    els.quickSearch.addEventListener("input", function (event) { syncSearch(event.target.value); });
    els.librarySearch.addEventListener("input", function (event) { syncSearch(event.target.value); });
    els.sortSelect.addEventListener("change", function (event) {
      state.sort = event.target.value;
      state.randomOrder = state.sort === "random" ? shuffle(state.games.map(function (game) { return game.id; })) : [];
      renderLibrary();
    });
    els.favoritesFilter.addEventListener("click", function () {
      state.favoritesOnly = !state.favoritesOnly;
      state.view = state.favoritesOnly ? "favorites" : "all";
      state.genre = "";
      renderLibrary();
    });
    $("random-button").addEventListener("click", chooseRandom);
    $("hero-browse").addEventListener("click", function () { setView("all"); });
    $("hero-play").addEventListener("click", function (event) { showDetails(getGame(event.currentTarget.dataset.id)); });
    $("see-recent").addEventListener("click", function () { setView("recent"); });
    $("details-close").addEventListener("click", closeDetails);
    els.detailsBackdrop.addEventListener("click", function (event) { if (event.target === els.detailsBackdrop) closeDetails(); });
    $("modal-play").addEventListener("click", function () { playGame(state.selectedGame); });
    els.modalFavorite.addEventListener("click", function () { if (state.selectedGame) toggleFavorite(state.selectedGame.id); });
    $("player-exit").addEventListener("click", closePlayer);
    $("player-fullscreen").addEventListener("click", function () {
      const target = els.gameFrame;
      if (target.requestFullscreen) target.requestFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    });
    $("clear-filters").addEventListener("click", function () {
      state.genre = "";
      state.search = "";
      state.view = "all";
      state.favoritesOnly = false;
      els.quickSearch.value = "";
      els.librarySearch.value = "";
      renderGenres();
      renderLibrary();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        if (!els.player.hidden) closePlayer();
        else if (!els.detailsBackdrop.hidden) closeDetails();
        return;
      }
      if (event.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        event.preventDefault();
        els.quickSearch.focus();
      }
      const cards = Array.prototype.slice.call(els.gameGrid.querySelectorAll(".game-card"));
      const currentIndex = cards.indexOf(document.activeElement);
      if (currentIndex < 0 || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const columns = Math.max(1, Math.round(els.gameGrid.clientWidth / cards[0].getBoundingClientRect().width));
      const offset = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" ? -columns : columns;
      cards[Math.max(0, Math.min(cards.length - 1, currentIndex + offset))].focus();
    });
  }

  function closePlayer() {
    els.gameFrame.src = "about:blank";
    els.player.hidden = true;
  }

  async function init() {
    bindEvents();
    try {
      const response = await fetch("games.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Catalogue introuvable");
      const catalog = await response.json();
      state.games = catalog.games || [];
      state.genres = catalog.genres || Array.from(new Set(state.games.map(function (game) { return game.genre; })));
      renderCounts();
      renderGenres();
      renderHero();
      renderRecent();
      renderLibrary();
    } catch (error) {
      els.resultsCount.textContent = "Impossible de charger games.json.";
      els.emptyState.hidden = false;
      els.emptyState.innerHTML = "<div class=\"empty-icon\">!</div><h3>Catalogue indisponible</h3><p>Ouvre cette page avec un serveur local ou depuis la racine du dépôt.</p>";
    }
  }

  init();
}());
