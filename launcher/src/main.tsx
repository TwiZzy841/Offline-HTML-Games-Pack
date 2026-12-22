import { useEffect, useRef, useState, Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import {
  Heart,
  Search,
  Settings,
  Download,
  Play,
  Shuffle,
  ChevronRight,
  ChevronLeft,
  FolderOpen,
  Pause,
  X,
  Gamepad2,
  CircleCheck,
  Orbit,
  Maximize2,
  Minimize2,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react'
import {
  games,
  art,
  loadLibrary,
  blank,
  normalize,
  read,
  save,
  native,
  chooseFolder,
  star,
  play,
  type Game,
} from './library'
import Cartridge from './Cartridge'
import Backups from './Backups'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './style.css'

class SafeArt extends Component<{ children: ReactNode; cover: string }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  render() {
    return this.state.broken ? (
      <img src={this.props.cover} className="still" />
    ) : (
      this.props.children
    )
  }
}
const tabs = ['Jeux', 'Favoris', 'Récents', 'Installés']
const label = (n: number) => n + ' jeu' + (n > 1 ? 'x' : '')
const genres = [...new Set(games.map((g) => g.genre))].sort()
function App() {
  const [lib, setLib] = useState(blank)
  const [ready, setReady] = useState(!native)
  const [tab, go] = useState(0)
  const [query, search] = useState('')
  const [genre, filter] = useState('')
  const [pick, select] = useState('')
  const [panel, setPanel] = useState('')
  const [notice, info] = useState('')
  const [working, busy] = useState(false)
  const [progress, report] = useState('')
  const [direct, mode] = useState(() => read('direct', false))
  const [motion, animate] = useState(() =>
    read('motion', !matchMedia('(prefers-reduced-motion: reduce)').matches),
  )
  const [full, setFull] = useState(false)
  const [clock, time] = useState(new Date())
  const [playing, setPlaying] = useState('')
  const rail = useRef<HTMLDivElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const running = useRef(false)
  const launching = useRef(false)
  const installed = (g: Game) => !native || lib.installed.includes(g.file)
  const favorite = (g: Game) => lib.favorites.includes(g.file)
  const shown = games.filter(
    (g) =>
      (!genre || g.genre === genre) &&
      normalize(g.title + ' ' + g.file).includes(normalize(query)) &&
      [true, favorite(g), lib.recent.includes(g.file), installed(g)][tab],
  )
  if (tab === 2)
    shown.sort(
      (a, b) => lib.recent.indexOf(a.file) - lib.recent.indexOf(b.file),
    )
  const index = Math.max(
    0,
    shown.findIndex((g) => g.file === pick),
  )
  const game = shown[index]
  const total = lib.installed.length
  function change(delta: number) {
    if (shown.length)
      select(shown[(index + delta + shown.length) % shown.length].file)
  }
  function reset(n: number) {
    go(n)
    search('')
    filter('')
    select('')
    setPanel('')
  }
  function error(e: unknown) {
    info(String(e))
    setPanel('')
  }
  async function refresh() {
    try {
      const data = await loadLibrary()
      setLib(data)
      setReady(true)
      return data
    } catch (e) {
      error(e)
    }
  }
  async function install(file?: string) {
    if (running.current) return
    running.current = true
    busy(true)
    info('')
    report('Connexion à GitHub…')
    save('paused', false)
    try {
      await invoke('install', { file: file ?? null })
      report('')
      info(file ? 'Jeu installé. Tu peux jouer.' : 'Bibliothèque à jour.')
    } catch (e) {
      report('')
      info(String(e))
    } finally {
      running.current = false
      busy(false)
      await refresh()
    }
  }
  async function toggle(g: Game) {
    try {
      const on = !favorite(g)
      if (native) await star(g.file, on)
      const favorites = on
        ? [g.file, ...lib.favorites]
        : lib.favorites.filter((f) => f !== g.file)
      if (!native) save('favorites', favorites)
      setLib((old) => ({ ...old, favorites }))
    } catch (e) {
      error(e)
    }
  }
  async function start(g: Game) {
    if (!g || playing || launching.current || !ready) return
    if (!installed(g)) {
      if (working) setPanel('downloads')
      else install(g.file)
      return
    }
    launching.current = true
    info('')
    try {
      await play(g.file, direct)
      if (native) setPlaying(g.title)
      const recent = [g.file, ...lib.recent.filter((f) => f !== g.file)]
      if (!native) save('recent', recent)
      setLib((old) => ({ ...old, recent }))
    } catch (e) {
      error(String(e) + ' · Essaie l’autre mode de lecture dans les réglages.')
    } finally {
      launching.current = false
    }
  }
  useEffect(() => {
    let alive = true
    const stop = native
      ? [
          listen<string>('install-progress', (e) => report(e.payload)),
          listen<string>('pack-ready', (e) =>
            setLib((old) =>
              old.installed.includes(e.payload)
                ? old
                : { ...old, installed: [...old.installed, e.payload] },
            ),
          ),
        ]
      : []
    refresh().then((data) => {
      if (
        alive &&
        native &&
        data &&
        data.installed.length < games.length &&
        !read('paused', false)
      )
        install()
    })
    const timer = setInterval(() => time(new Date()), 15000)
    const screen = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', screen)
    return () => {
      alive = false
      clearInterval(timer)
      document.removeEventListener('fullscreenchange', screen)
      stop.forEach((p) => p.then((f) => f()).catch(() => {}))
    }
  }, [])
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(
      () =>
        invoke<boolean>('game_active')
          .then((active) => {
            if (!active) setPlaying('')
          })
          .catch(() => setPlaying('')),
      850,
    )
    return () => clearInterval(timer)
  }, [playing])
  useEffect(() => {
    if (panel) modal.current?.showModal()
    else modal.current?.close()
  }, [panel])
  useEffect(() => {
    const el = rail.current
    if (el)
      el.scrollTo({
        left: Math.max(
          0,
          (el.children[index] as HTMLElement)?.offsetLeft - el.offsetLeft - 8,
        ),
        behavior: motion ? 'smooth' : 'instant',
      })
  }, [game?.file, index, motion])
  const input = useRef<(key: string) => void>(() => {})
  input.current = (key) => {
    if (key === 'Escape') {
      setPanel('')
      return
    }
    if (panel || playing) return
    if (key === 'ArrowRight') change(1)
    if (key === 'ArrowLeft') change(-1)
    if (key === 'Enter' && game) start(game)
    if (key === '/' || key === 'ArrowDown') setPanel('library')
    if (key === 'f' && game) toggle(game)
    if (key === 'next') reset((tab + 1) % tabs.length)
    if (key === 'prev') reset((tab + tabs.length - 1) % tabs.length)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || modal.current?.open) return
      if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return
      if (['ArrowRight', 'ArrowLeft', 'ArrowDown', '/'].includes(e.key))
        e.preventDefault()
      input.current(e.key)
    }
    window.addEventListener('keydown', key)
    let last = ''
    const poll = setInterval(() => {
      if (!document.hasFocus()) return
      const pad = navigator.getGamepads?.().find(Boolean)
      if (!pad) return
      const b = (i: number) => pad.buttons[i]?.pressed
      const k =
        b(14) || pad.axes[0] < -0.6
          ? 'ArrowLeft'
          : b(15) || pad.axes[0] > 0.6
            ? 'ArrowRight'
            : b(0)
              ? 'Enter'
              : b(1)
                ? 'Escape'
                : b(3)
                  ? 'f'
                  : b(4)
                    ? 'prev'
                    : b(5)
                      ? 'next'
                      : ''
      if (k && last !== k) input.current(k)
      last = k
    }, 80)
    return () => {
      clearInterval(poll)
      window.removeEventListener('keydown', key)
    }
  }, [])
  const playingNow = game && installed(game)
  return (
    <main className={motion ? '' : 'reduced'}>
      <header>
        <div className="brand">
          <Orbit />
          ARCADE
        </div>
        <nav>
          {tabs.map((t, i) => (
            <button key={t} aria-current={tab === i} onClick={() => reset(i)}>
              {t}
            </button>
          ))}
        </nav>
        <div className="utilities">
          <button title="Rechercher un jeu" onClick={() => setPanel('library')}>
            <Search />
          </button>
          {native && (
            <button
              title="Téléchargements"
              className={working ? 'pulse' : ''}
              onClick={() => setPanel('downloads')}
            >
              <Download />
            </button>
          )}
          <button title="Réglages" onClick={() => setPanel('settings')}>
            <Settings />
          </button>
          <button
            title="Plein écran"
            onClick={() => {
              ;(full
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
              ).catch(error)
            }}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
          <time>
            {clock.toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </time>
        </div>
      </header>
      {notice && (
        <button className="notice" role="status" onClick={() => info('')}>
          {notice}
          <X />
        </button>
      )}
      {game ? (
        <>
          <section className="shelf">
            <div className="rail" ref={rail}>
              {shown.map((g) => (
                <button
                  key={g.file}
                  tabIndex={g === game ? 0 : -1}
                  className={g === game ? 'selected' : ''}
                  aria-label={g.title}
                  title={g.title}
                  onClick={(e) => {
                    e.currentTarget.blur()
                    if (g === game) start(g)
                    else select(g.file)
                  }}
                >
                  <img src={art(g)} alt="" loading="lazy" />
                  {favorite(g) && <Heart fill="white" />}
                </button>
              ))}
            </div>
            <button
              className="all"
              title="Toute la collection"
              onClick={() => setPanel('library')}
            >
              <SlidersHorizontal />
            </button>
          </section>
          <section className="hero">
            <div className="copy" key={game.file}>
              <div className="category">
                <Gamepad2 />
                {game.genre}
              </div>
              <h1
                className={
                  game.title.length > 24
                    ? 'long'
                    : game.title.length > 12
                      ? 'medium'
                      : ''
                }
              >
                {game.title}
              </h1>
              <div className="state">
                {playingNow ? (
                  <>
                    <CircleCheck />
                    Disponible hors ligne
                  </>
                ) : (
                  <>
                    <Download />À installer
                  </>
                )}
              </div>
              <div className="actions">
                <button
                  className="play"
                  disabled={!ready || !!playing}
                  onClick={() => start(game)}
                >
                  {playingNow ? <Play fill="currentColor" /> : <Download />}
                  {playing
                    ? 'En cours'
                    : playingNow
                      ? 'Jouer'
                      : working
                        ? 'Téléchargements'
                        : 'Installer'}
                </button>
                <button
                  title="Favori"
                  aria-pressed={favorite(game)}
                  onClick={() => toggle(game)}
                >
                  <Heart fill={favorite(game) ? 'currentColor' : 'none'} />
                </button>
                <button
                  title="Jeu au hasard"
                  onClick={() =>
                    change(1 + Math.floor(Math.random() * (shown.length - 1)))
                  }
                >
                  <Shuffle />
                </button>
              </div>
            </div>
            {!playing && (
              <SafeArt cover={art(game)}>
                <Cartridge cover={art(game)} motion={motion} />
              </SafeArt>
            )}
          </section>
          <footer>
            <div className="step">
              <button title="Précédent" onClick={() => change(-1)}>
                <ChevronLeft />
              </button>
              <button title="Suivant" onClick={() => change(1)}>
                <ChevronRight />
              </button>
              <span>
                {String(index + 1).padStart(2, '0')} <em>/ {shown.length}</em>
              </span>
            </div>
            {working && (
              <button
                className="progress"
                onClick={() => setPanel('downloads')}
              >
                <Download />
                {progress} · {total}/352
              </button>
            )}
            <button className="collection" onClick={() => setPanel('library')}>
              Collection <span>{label(shown.length)}</span>
              <ChevronRight />
            </button>
          </footer>
        </>
      ) : (
        <div className="empty">
          <h2>
            {genre || query
              ? 'Aucun résultat'
              : tab === 1
                ? 'Aucun favori'
                : tab === 2
                  ? 'Aucune partie récente'
                  : 'Aucun jeu installé'}
          </h2>
          <button className="play" onClick={() => reset(0)}>
            Voir les jeux
          </button>
        </div>
      )}
      <dialog
        ref={modal}
        onCancel={() => setPanel('')}
        onClick={(e) => {
          if (e.target === modal.current) setPanel('')
        }}
      >
        <div className="inside">
          <div className="top">
            <h2>
              {panel === 'library'
                ? 'Collection'
                : panel === 'downloads'
                  ? 'Téléchargements'
                  : 'Réglages'}
            </h2>
            <button onClick={() => setPanel('')} title="Fermer">
              <X />
            </button>
          </div>
          {panel === 'library' && (
            <>
              <div className="filters">
                <input
                  autoFocus
                  placeholder="Rechercher un jeu…"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label="Genre"
                  value={genre}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">Tous les genres</option>
                  {genres.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="grid">
                {shown.map((g) => (
                  <button
                    key={g.file}
                    onClick={() => {
                      select(g.file)
                      search('')
                      setPanel('')
                    }}
                  >
                    <img loading="lazy" src={art(g)} alt="" />
                    {g.title}
                  </button>
                ))}
              </div>
              {!shown.length && <p>Aucun résultat dans cette sélection.</p>}
            </>
          )}
          {panel === 'downloads' && (
            <>
              <h3>{total} / 352 jeux installés</h3>
              <progress max={352} value={total} />
              <p>
                {progress ||
                  'Les jeux déjà installés sont conservés. Une installation complète occupe environ 5,7 Go.'}
              </p>
              {total < 352 && (
                <button
                  onClick={() => {
                    if (working) {
                      save('paused', true)
                      invoke('pause_install').catch(error)
                    } else install()
                  }}
                >
                  {working ? (
                    <>
                      <Pause />
                      Pause
                    </>
                  ) : (
                    <>
                      <Download />
                      Télécharger les jeux manquants
                    </>
                  )}
                </button>
              )}
            </>
          )}
          {panel === 'settings' && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={motion}
                  onChange={() => {
                    animate(!motion)
                    save('motion', !motion)
                  }}
                />
                Animations de la cartouche
              </label>
              {native && (
                <label>
                  <input
                    type="checkbox"
                    checked={direct}
                    onChange={() => {
                      mode(!direct)
                      save('direct', !direct)
                    }}
                  />
                  Mode de compatibilité · Ouvrir le fichier local directement
                </label>
              )}
              <p>
                Flèches pour naviguer, Entrée pour jouer, F pour les favoris.
                Manette Xbox · croix directionnelle, A pour jouer, Y pour les
                favoris et LB/RB pour les onglets.
              </p>
            </>
          )}
          {native && panel !== 'library' && (
            <>
              <h3>Dossier des jeux</h3>
              <p>
                {lib.folder ||
                  'Installation dans les données locales de Windows'}
              </p>
              <div className="folder">
                <button
                  disabled={working}
                  onClick={async () => {
                    try {
                      const data = await chooseFolder()
                      if (data) setLib(data)
                    } catch (e) {
                      error(e)
                    }
                  }}
                >
                  <FolderOpen />
                  Choisir
                </button>
                <button onClick={refresh}>
                  <RotateCw />
                  Actualiser
                </button>
              </div>
              {working && (
                <small>
                  Mets le téléchargement en pause pour changer de dossier.
                </small>
              )}
            </>
          )}
          {native && panel === 'settings' && game && <Backups game={game} />}
        </div>
      </dialog>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
