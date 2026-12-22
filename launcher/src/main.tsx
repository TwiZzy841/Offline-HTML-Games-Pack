import Installer from './Installer'
import { useEffect, useRef, useState, useMemo, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { gsap } from 'gsap'
import {
  LibraryBig,
  Heart,
  History,
  Search,
  Settings,
  X,
  Play,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  ArrowDownWideNarrow,
  ChevronDown,
  Joystick,
  Swords,
  Gamepad2,
  Car,
  Trophy,
  Puzzle,
  Footprints,
  Users,
  Ghost,
  Blocks,
  Music,
  Brain,
  MousePointerClick,
  Factory,
  Castle,
  FolderOpen,
  Check,
  Sparkles,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './style.css'
import Player, { type Session } from './Player'
import { invoke } from '@tauri-apps/api/core'
import Cartridge from './Cartridge'
import Backups from './Backups'
import {
  art,
  games,
  native,
  star,
  play,
  chooseFolder,
  read,
  save,
  loadLibrary,
  blank,
  compare,
  normalize,
  type Game,
} from './library'
import logo from '../icon.svg?inline'

const tabs = ['Bibliothèque', 'Favoris', 'Récents']
const tabIcons = [LibraryBig, Heart, History]
const genres = [
  ['Tous', LayoutGrid],
  ['Arcade', Joystick],
  ['Action', Swords],
  ['Courses', Car],
  ['Sport', Trophy],
  ['Aventure', Footprints],
  ['Casse-têtes', Puzzle],
  ['Horreur', Ghost],
  ['Sandbox', Blocks],
  ['Simulation', Factory],
  ['Stratégie', Castle],
  ['Multijoueurs', Users],
  ['Rythme', Music],
  ['Quiz', Brain],
  ['Idle', MousePointerClick],
] as const
const randomIndex = (size: number, except: number) =>
  (except + 1 + Math.floor(Math.random() * (size - 1))) % size

function App() {
  const [tab, setTab] = useState(0)
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('Tous')
  const [sort, setSort] = useState(0)
  const [list, setList] = useState(() => read('list', false))
  const [motion, setMotion] = useState(() =>
    read('motion', !matchMedia('(prefers-reduced-motion: reduce)').matches),
  )
  const [session, setSession] = useState<Session | null>(null)
  const [onlyLocal, setOnlyLocal] = useState(false)
  const [lib, setLib] = useState(blank)
  const [ready, setReady] = useState(!native)
  const [pick, setPick] = useState('')
  const [notice, setNotice] = useState('')
  const [problem, setProblem] = useState('')
  const [configOpen, setConfigOpen] = useState(false)
  const [edges, setEdges] = useState({ left: false, right: false })
  const search = useRef<HTMLInputElement>(null)
  const settings = useRef<HTMLDialogElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLDivElement>(null)
  const playButton = useRef<HTMLButtonElement>(null)
  const installed = useMemo(() => new Set(lib.installed), [lib.installed])
  const favorites = useMemo(() => new Set(lib.favorites), [lib.favorites])
  const visible = useMemo(() => {
    const term = normalize(query)
    const result = games.filter(
      (g) =>
        (tab === 0 ||
          (tab === 1 ? favorites.has(g.file) : lib.recent.includes(g.file))) &&
        (!onlyLocal || installed.has(g.file)) &&
        (genre === 'Tous' ||
          g.genre.toLowerCase().includes(genre.toLowerCase())) &&
        (normalize(g.title).includes(term) ||
          normalize(g.file.replace(/\.html?$/, '')).includes(term)),
    )
    if (sort)
      result.sort((a, b) => (sort === 1 ? compare(a, b) : compare(b, a)))
    else if (tab === 2)
      result.sort(
        (a, b) => lib.recent.indexOf(a.file) - lib.recent.indexOf(b.file),
      )
    return result
  }, [tab, query, genre, sort, onlyLocal, installed, favorites, lib.recent])
  const index = Math.max(
    0,
    visible.findIndex((g) => g.file === pick),
  )
  const current = visible[index]
  const scroll = () =>
    window.scrollTo({ top: 0, behavior: motion ? 'smooth' : 'instant' })
  function show(game: Game, focus = false) {
    setPick(game.file)
    if (focus) {
      scroll()
      playButton.current?.focus({ preventScroll: true })
    }
  }
  function step(delta: number) {
    if (current)
      show(visible[(index + delta + visible.length) % visible.length])
  }
  function reset(next = tab) {
    setTab(next)
    setGenre('Tous')
    setQuery('')
    setPick('')
    setSort(0)
    if (
      next === tab &&
      (genre !== 'Tous' || query || onlyLocal) &&
      !visible.length
    )
      setOnlyLocal(false)
    chips.current?.scrollTo(0, 0)
    scroll()
  }
  function refresh() {
    loadLibrary()
      .then((data) => {
        setOnlyLocal(
          native &&
            data.installed.length > 0 &&
            data.installed.length < games.length,
        )
        setLib(data)
        setReady(true)
        setProblem('')
      })
      .catch((e) => {
        setNotice(String(e))
        setProblem(String(e))
      })
  }
  async function folder() {
    try {
      const data = await chooseFolder()
      if (data) {
        setOnlyLocal(
          native &&
            data.installed.length > 0 &&
            data.installed.length < games.length,
        )
        setLib(data)
        setReady(true)
        setProblem('')
      }
    } catch (e) {
      setProblem(String(e))
    }
  }
  function remember(key: 'favorites' | 'recent', values: string[]) {
    setLib((old) => ({ ...old, [key]: values }))
    if (!native && !save(key, values))
      setNotice('Stockage local bloqué. Modifications temporaires.')
  }
  async function favorite(g: Game) {
    const file = g.file,
      on = !favorites.has(file)
    try {
      if (native) await star(file, on)
      remember(
        'favorites',
        on ? [file, ...lib.favorites] : lib.favorites.filter((f) => f !== file),
      )
    } catch (e) {
      setNotice(String(e))
    }
  }
  async function launch() {
    if (!current || !ready) return
    try {
      if (native && !installed.has(current.file)) {
        setProblem('Fichier introuvable — ' + current.file)
        settings.current?.showModal()
        return
      }
      const url = await play(current.file)
      if (url) setSession({ url, title: current.title })
      remember('recent', [
        current.file,
        ...lib.recent.filter((f) => f !== current.file),
      ])
    } catch (e) {
      setProblem(String(e))
      settings.current?.showModal()
    }
  }
  function measure() {
    const el = chips.current!
    setEdges({
      left: el.scrollLeft > 2,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
    })
  }
  useEffect(() => {
    refresh()
    const ro = new ResizeObserver(measure)
    ro.observe(chips.current!)
    document.fonts.ready.then(measure)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(''), 3700)
    return () => clearTimeout(timeout)
  }, [notice])
  useEffect(() => {
    if (!motion || !hero.current) return
    const anim = gsap.fromTo(
      hero.current,
      { opacity: 0.35, x: -10 },
      { opacity: 1, x: 0, duration: 0.32, clearProps: 'all' },
    )
    return () => {
      anim.kill()
    }
  }, [current, motion])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        session ||
        settings.current?.open ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      if (e.key === 'Escape') {
        setQuery('')
        search.current?.blur()
        return
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return
      if (e.key === '/') {
        e.preventDefault()
        search.current?.focus()
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        step(e.key === 'ArrowRight' ? 1 : -1)
        scroll()
      }
      if (e.key === 'Enter' && e.target === document.body) launch()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function heart(g: Game) {
    const on = favorites.has(g.file)
    const text =
      (on ? 'Retirer des favoris — ' : 'Ajouter aux favoris — ') + g.title
    return (
      <button
        className="heart"
        disabled={!ready}
        aria-pressed={on}
        title={text}
        aria-label={text}
        onClick={() => favorite(g)}
      >
        <Heart fill={on ? 'currentColor' : 'none'} />
      </button>
    )
  }
  const title = current?.title ?? ''
  const count = visible.length
  const dotsStart = Math.max(0, Math.min(index - 2, count - 5))
  const activeFilter = query || genre !== 'Tous' || onlyLocal
  return (
    <>
      {session && (
        <Player
          session={session}
          close={() => {
            setSession(null)
            invoke('close_game').catch((e) => setNotice(String(e)))
          }}
        />
      )}
      <header>
        <div className="shell bar">
          <button
            className="brand"
            onClick={() => reset(0)}
            aria-label="Offline Arcade 3D, accueil"
          >
            <img src={logo} alt="" />
            ARCADE<span>3D</span>
          </button>
          <nav>
            {tabs.map((name, i) => {
              const Icon = tabIcons[i]
              return (
                <button
                  key={name}
                  aria-current={tab === i ? 'page' : undefined}
                  onClick={() => reset(i)}
                >
                  <Icon />
                  {name}
                </button>
              )
            })}
          </nav>
          <div className="tools">
            <label className="search">
              <Search />
              <input
                ref={search}
                type="text"
                aria-label="Rechercher un jeu"
                placeholder="Rechercher un jeu…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPick('')
                  window.scrollTo(0, 0)
                }}
              />
              {query ? (
                <button aria-label="Effacer" onClick={() => setQuery('')}>
                  <X />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </label>
            <button
              className="settings"
              title="Réglages"
              aria-label="Réglages"
              onClick={() => {
                setProblem('')
                settings.current?.showModal()
              }}
            >
              <Settings />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        {native && ready && (
          <Installer count={installed.size} refresh={refresh} />
        )}
        {current && (
          <section className="hero" aria-label="Jeu sélectionné">
            <div className="intro">
              <div className="eyebrow">
                <Sparkles fill="currentColor" />
                {!pick && !activeFilter && tab === 0 && sort === 0
                  ? 'À la une'
                  : 'Sélection'}
              </div>
              <div ref={hero} aria-live="polite">
                <h1
                  style={
                    {
                      '--size':
                        title.length > 28
                          ? '3.5'
                          : title.length > 17
                            ? '4.2'
                            : title.length > 11
                              ? '5.2'
                              : '7.5',
                    } as CSSProperties
                  }
                >
                  {title}
                </h1>
                <div className="meta">
                  <Gamepad2 />
                  {current.genre}
                </div>
              </div>
              <div className="actions">
                <button
                  className="primary"
                  ref={playButton}
                  disabled={!ready}
                  onClick={launch}
                >
                  <Play fill="currentColor" />
                  Jouer
                </button>
                {heart(current)}
                <button
                  disabled={count < 2}
                  onClick={() => show(visible[randomIndex(count, index)])}
                  title="Jeu au hasard"
                  aria-label="Jeu au hasard"
                >
                  <Shuffle />
                </button>
              </div>
            </div>
            {!session && <Cartridge cover={art(current)} motion={motion} />}
            {count > 1 && (
              <>
                <div className="dots">
                  {visible.slice(dotsStart, dotsStart + 5).map((g) => (
                    <button
                      key={g.file}
                      aria-label={g.title}
                      title={g.title}
                      aria-pressed={g === current}
                      onClick={() => show(g)}
                    />
                  ))}
                </div>
                <div className="pager">
                  <button onClick={() => step(-1)} aria-label="Jeu précédent">
                    <ChevronLeft />
                  </button>
                  <button onClick={() => step(1)} aria-label="Jeu suivant">
                    <ChevronRight />
                  </button>
                </div>
              </>
            )}
          </section>
        )}
        <div className="heading">
          <h2>
            {query ? 'Résultats' : tab === 0 ? 'Tous les jeux' : tabs[tab]}
            <span>{count}</span>
          </h2>
          <div className="order">
            <label>
              <ArrowDownWideNarrow />
              <select
                aria-label="Trier les jeux"
                value={sort}
                onChange={(e) => {
                  setSort(+e.target.value)
                  setPick('')
                }}
              >
                <option value="0">
                  {tab === 2 ? 'Derniers joués' : 'Sélection'}
                </option>
                <option value="1">De A à Z</option>
                <option value="2">De Z à A</option>
              </select>
              <ChevronDown />
            </label>
            <div className="views">
              {[LayoutGrid, List].map((Icon, i) => (
                <button
                  key={i}
                  aria-label={i ? 'Liste' : 'Grille'}
                  aria-pressed={list === !!i}
                  onClick={() => {
                    setList(!!i)
                    save('list', !!i)
                  }}
                >
                  <Icon />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="filters">
          <div className="chips" ref={chips} onScroll={measure}>
            {genres.map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={genre === name}
                onClick={(e) => {
                  setGenre(name)
                  setPick('')
                  e.currentTarget.scrollIntoView({
                    block: 'nearest',
                    inline: 'nearest',
                    behavior: motion ? 'smooth' : 'instant',
                  })
                }}
              >
                <Icon />
                {name}
              </button>
            ))}
          </div>
          {[-1, 1].map(
            (n) =>
              (n < 0 ? edges.left : edges.right) && (
                <div key={n} className={n < 0 ? 'edge left' : 'edge'}>
                  <button
                    aria-label={n < 0 ? 'Genres précédents' : 'Genres suivants'}
                    onClick={() =>
                      chips.current?.scrollBy({
                        left: n * chips.current.clientWidth * 0.68,
                        behavior: motion ? 'smooth' : 'instant',
                      })
                    }
                  >
                    {n < 0 ? <ChevronLeft /> : <ChevronRight />}
                  </button>
                </div>
              ),
          )}
        </div>
        {count ? (
          <div className={list ? 'cards rows' : 'cards'}>
            {visible.map((g) => (
              <article key={g.file}>
                <button
                  className="tile"
                  onClick={() => show(g, true)}
                  aria-pressed={current === g}
                >
                  <div className="art">
                    <img loading="lazy" decoding="async" alt="" src={art(g)} />
                  </div>
                  <div className="info">
                    <strong>{g.title}</strong>
                    <small>{g.genre}</small>
                  </div>
                </button>
                {heart(g)}
              </article>
            ))}
          </div>
        ) : (
          <section className="empty">
            {activeFilter ? <Search /> : tab === 1 ? <Heart /> : <History />}
            <h3>
              {activeFilter
                ? 'Aucun jeu trouvé'
                : tab === 1
                  ? 'Aucun favori pour le moment'
                  : 'Aucun jeu récent'}
            </h3>
            <p>
              {activeFilter
                ? 'Essaie un autre titre ou une autre catégorie.'
                : tab === 1
                  ? 'Clique sur un cœur pour retrouver un jeu ici.'
                  : 'Lance un jeu pour le retrouver ici.'}
            </p>
            <button onClick={() => reset(activeFilter ? tab : 0)}>
              {activeFilter ? 'Effacer les filtres' : 'Voir la bibliothèque'}
            </button>
          </section>
        )}
      </main>
      <dialog
        ref={settings}
        onToggle={(e) => setConfigOpen(e.currentTarget.open)}
        onClick={(e) => {
          if (e.target === settings.current) settings.current.close()
        }}
      >
        <div className="modal">
          <h2>
            <SlidersHorizontal />
            Réglages
            <button
              aria-label="Fermer"
              onClick={() => settings.current?.close()}
            >
              <X />
            </button>
          </h2>
          {problem && <p role="alert">{problem}</p>}
          <h3>Dossier des jeux</h3>
          {native ? (
            <>
              <p>
                {lib.folder ||
                  'Choisis le dossier offline ou son dossier parent.'}
              </p>
              <p>
                {installed.size} / {games.length} jeux détectés
              </p>
              <div className="folder">
                <button onClick={folder}>
                  <FolderOpen />
                  Choisir un dossier
                </button>
                <button aria-label="Actualiser le dossier" onClick={refresh}>
                  <RotateCw />
                </button>
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={onlyLocal}
                  onChange={(e) => {
                    setOnlyLocal(e.target.checked)
                    setPick('')
                  }}
                />
                Afficher uniquement les jeux présents
              </label>
            </>
          ) : (
            <p>
              Place le sélecteur à côté du dossier <b>offline</b>. Les jeux
              s’ouvrent dans un nouvel onglet. Ce navigateur conserve tes
              favoris et ton historique localement.
            </p>
          )}
          <label>
            <input
              type="checkbox"
              checked={motion}
              onChange={(e) => {
                setMotion(e.target.checked)
                save('motion', e.target.checked)
              }}
            />
            Animations de la cartouche
          </label>
          {native && configOpen && current && (
            <Backups key={current.file} game={current} />
          )}
          <h3>Commandes</h3>
          <p>
            Flèches ← et → pour changer de jeu, / pour rechercher. Fais glisser
            la cartouche pour la tourner en 3D.
          </p>
          <button className="primary" onClick={() => settings.current?.close()}>
            <Check />
            Terminé
          </button>
        </div>
      </dialog>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
