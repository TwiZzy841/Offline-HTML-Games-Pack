import {
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  useMemo,
  lazy,
  Suspense,
} from 'react'
import { createRoot } from 'react-dom/client'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { gsap } from 'gsap'
import {
  Heart,
  Search,
  Settings,
  Download,
  Shuffle,
  ChevronRight,
  ChevronLeft,
  FolderOpen,
  Pause,
  X,
  Gamepad2,
  CircleCheck,
  Maximize2,
  Minimize2,
  RotateCw,
  Ellipsis,
  Box,
  Clock3,
  ArrowDown,
  ListStart,
  LayoutGrid,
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
  compare,
  type Game,
} from './library'
import { exhibit, piece, description } from './exhibits'
import { Name, Profile } from './Identity'
import Backups from './Backups'
import './style.css'

const Viewer = lazy(() => import('./Viewer'))
const tabs = ['Jeux', 'Bibliothèque', 'Favoris']
const label = (n: number) => n + ' jeu' + (n > 1 ? 'x' : '')
const genres = [...new Set(games.map((g) => g.genre))].sort()
const titles: Record<string, string> = {
  downloads: 'Téléchargements',
  settings: 'Paramètres',
  profile: 'Profil local',
  more: 'Options du jeu',
}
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

  const single = useRef(false)
  const [sort, order] = useState('alpha')
  const [queued, priority] = useState('')
  const [profile, rename] = useState(() => read('name', 'Joueur'))
  const [missing, setMissing] = useState('')
  const searchField = useRef<HTMLInputElement>(null)
  const [scroll, setScroll] = useState(0)
  const gallery = useRef<HTMLDivElement>(null)
  const last = useRef(0)
  const carousel = useMemo(() => {
    const recent = lib.recent
      .map((file) => games.find((g) => g.file === file))
      .filter((g): g is Game => !!g)
    return recent.concat(games.filter((g) => !recent.includes(g)))
  }, [lib.recent])
  const index = Math.max(
    0,
    carousel.findIndex((g) => g.file === pick),
  )
  const game = carousel[index]
  const room = exhibit(game)
  const scene = piece(room)
  const total = lib.installed.length
  const shown = useMemo(() => {
    const q = normalize(query)
    const result = carousel.filter(
      (g) =>
        (!genre || g.genre === genre) &&
        (tab !== 2 || favorite(g)) &&
        (sort !== 'local' || installed(g)) &&
        (sort !== 'recent' || lib.recent.includes(g.file)) &&
        (!q || normalize(g.title + ' ' + g.file).includes(q)),
    )
    if (sort !== 'recent') result.sort(compare)
    return result
  }, [carousel, query, genre, tab, sort, lib])
  function change(delta: number) {
    const i = (index + delta + carousel.length) % carousel.length
    select(carousel[i].file)
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur()
  }
  function openTab(n: number, mode = 'alpha', type = '') {
    go(n)
    search('')
    filter(type)
    order(mode)
    setPanel('')
    setScroll(0)
    if (gallery.current) gallery.current.scrollTop = 0
  }
  function find() {
    openTab(1)
    requestAnimationFrame(() => searchField.current?.focus())
  }
  function show(g: Game) {
    select(g.file)
    go(0)
    setPanel('')
  }
  function randomGame() {
    const list = (tab ? shown : games).filter((g) => g.file !== game.file)
    if (list.length) show(list[Math.floor(Math.random() * list.length)])
    else if (shown.length) show(shown[0])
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
    single.current = !!file
    busy(true)
    priority(file || '')
    setMissing('')
    info('')
    report('Connexion à GitHub…')
    save('paused', false)
    try {
      await invoke('install', { file: file ?? null })
      report('')
      info(file ? 'Jeu installé. Tu peux jouer.' : 'Bibliothèque à jour.')
    } catch (e) {
      report('')
      setMissing(String(e))
      info(String(e))
    } finally {
      running.current = false
      priority('')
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
      if (working) {
        if (queued === g.file || progress.includes(g.file) || single.current)
          setPanel('downloads')
        else
          try {
            await invoke('prioritize', { file: g.file })
            priority(g.file)
            info(g.title + ' passera après le fichier en cours.')
          } catch (e) {
            error(e)
          }
      } else install(g.file)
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
    if (panel) {
      if (!modal.current?.open) modal.current?.showModal()
      modal.current?.scrollTo(0, 0)
    } else modal.current?.close()
  }, [panel])

  useLayoutEffect(() => {
    const track = rail.current
    if (!track) return
    const move = (animate: boolean) => {
      const el = track.children[index] as HTMLElement
      const x = -el.offsetLeft
      gsap.to(track, {
        x,
        duration: animate ? 0.38 : 0,
        ease: 'power3.out',
        overwrite: true,
      })
    }
    move(motion && Math.abs(index - last.current) < 10)
    last.current = index
    const resize = () => move(false)
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      gsap.killTweensOf(track)
    }
  }, [index, motion, tab])
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => info(''), 8000)
    return () => clearTimeout(t)
  }, [notice])
  useEffect(() => {
    if (queued && lib.installed.includes(queued)) {
      info(
        (games.find((g) => g.file === queued)?.title || 'Ton jeu') +
          ' est prêt.',
      )
      priority('')
    }
  }, [queued, lib.installed])
  const input = useRef<(key: string, pad?: boolean) => void>(() => {})
  input.current = (key, pad = false) => {
    if (key === 'Escape') {
      if (panel) setPanel('')
      else if (tab) openTab(0)
      return
    }
    const active = document.activeElement
    if (panel) {
      if (!pad) return
      if (panel === 'viewer' && key.startsWith('Arrow')) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key }))
        return
      }
      if (key === 'Enter' && active instanceof HTMLButtonElement) active.click()
      if (key.startsWith('Arrow')) {
        const list = Array.from(
          modal.current!.querySelectorAll<HTMLElement>('button:enabled,input'),
        )
        const direction = ['ArrowRight', 'ArrowDown'].includes(key) ? 1 : -1
        list[
          (list.indexOf(active as HTMLElement) + direction + list.length) %
            list.length
        ]?.focus()
      }
      return
    }
    if (key === 'next' || key === 'prev')
      return openTab(
        (tab + (key === 'next' ? 1 : tabs.length - 1)) % tabs.length,
      )
    if (key === '/') return find()
    if (tab) {
      const grid = gallery.current
      const cards = Array.from(grid?.querySelectorAll('button') ?? [])
      const pos = cards.indexOf(active as HTMLButtonElement)
      const columns = grid
        ? getComputedStyle(grid).gridTemplateColumns.split(' ').length
        : 1
      const delta: Record<string, number> = {
        ArrowDown: columns,
        ArrowUp: -columns,
        ArrowRight: 1,
        ArrowLeft: -1,
      }
      if (key in delta) {
        const i =
          pos < 0
            ? 0
            : Math.min(cards.length - 1, Math.max(0, pos + delta[key]))
        cards[i]?.focus()
      }
      if (pad && key === 'Enter') (cards[pos] || cards[0])?.click()
      if (key === 'f' && pos >= 0) toggle(shown[pos])
      return
    }
    if (key === 'ArrowRight') change(1)
    if (key === 'ArrowLeft') change(-1)
    if (key === 'ArrowDown') openTab(1)
    if (key === 'ArrowUp') setPanel('more')
    if (key === 'Enter') start(game)
    if (key === 'f') toggle(game)
    if (key === 'v') setPanel('viewer')
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || modal.current?.open) return
      if (
        e.target instanceof HTMLSelectElement ||
        (e.target instanceof HTMLInputElement &&
          !['Escape', 'ArrowDown'].includes(e.key))
      )
        return
      if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return
      if (e.key.startsWith('Arrow') || e.key === '/') e.preventDefault()
      input.current(e.key)
    }
    window.addEventListener('keydown', key)
    let last = '',
      next = 0
    const poll = setInterval(() => {
      if (!document.hasFocus()) return
      const pad = navigator.getGamepads?.().find(Boolean)
      if (!pad) {
        last = ''
        return
      }
      const b = (i: number) => pad.buttons[i]?.pressed
      const k =
        b(14) || pad.axes[0] < -0.6
          ? 'ArrowLeft'
          : b(15) || pad.axes[0] > 0.6
            ? 'ArrowRight'
            : b(12) || pad.axes[1] < -0.6
              ? 'ArrowUp'
              : b(13) || pad.axes[1] > 0.6
                ? 'ArrowDown'
                : b(0)
                  ? 'Enter'
                  : b(1)
                    ? 'Escape'
                    : b(2)
                      ? 'v'
                      : b(3)
                        ? 'f'
                        : b(4)
                          ? 'prev'
                          : b(5)
                            ? 'next'
                            : ''
      if (
        k &&
        (last !== k || (k.startsWith('Arrow') && performance.now() > next))
      ) {
        input.current(k, true)
        next = performance.now() + (last === k ? 125 : 430)
      }
      last = k
    }, 60)
    return () => {
      clearInterval(poll)
      window.removeEventListener('keydown', key)
    }
  }, [])
  const current = installed(game)
  const waiting =
    working && (queued === game.file || progress.includes(game.file))
  const synopsis = description(game)
  const close = () => setPanel('')
  const name = profile.trim() || 'Joueur'
  const recent = lib.recent.length > 0
  const details = native
    ? current
      ? 'Installé'
      : waiting
        ? 'Téléchargement'
        : 'À installer'
    : 'Hors ligne'
  const quickStart = playing
    ? 'Jeu en cours'
    : !ready
      ? 'Vérification…'
      : current
        ? 'Jouer'
        : waiting
          ? 'Suivi'
          : working
            ? 'Installer en priorité'
            : 'Installer'
  return (
    <main className={(motion ? '' : 'reduced ') + (tab ? 'catalog' : 'home')}>
      <div className="backdrop" aria-hidden="true">
        <img key={room} src={scene.photo} alt="" />
      </div>
      <header>
        <nav>
          {tabs.map((t, i) => (
            <button key={t} aria-current={i === tab} onClick={() => openTab(i)}>
              {t}
            </button>
          ))}
        </nav>
        <div className="utilities">
          <button title="Rechercher un jeu" onClick={find}>
            <Search />
          </button>
          {native && (
            <button
              title="Téléchargements"
              className={working ? 'active' : ''}
              onClick={() => setPanel('downloads')}
            >
              <Download />
            </button>
          )}
          <button title="Paramètres" onClick={() => setPanel('settings')}>
            <Settings />
          </button>
          <button
            title={name}
            className="user"
            onClick={() => setPanel('profile')}
          >
            <Profile />
          </button>
          <time>
            {clock.toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </time>
        </div>
      </header>
      {tab === 0 ? (
        <div className="landing">
          <section
            className="shelf"
            aria-label="Sélection de jeux"
            onWheel={(e) => {
              const wheel =
                Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
              if (Math.abs(wheel) > 6 && performance.now() - scroll > 190) {
                change(Math.sign(wheel))
                setScroll(performance.now())
              }
            }}
          >
            <div className="filmstrip">
              <div className="rail" ref={rail}>
                {carousel.map((g) => (
                  <button
                    key={g.file}
                    tabIndex={g === game ? 0 : -1}
                    className={g === game ? 'selected' : ''}
                    aria-current={g === game}
                    aria-label={g.title}
                    title={g.title}
                    onClick={(e) => {
                      e.currentTarget.blur()
                      if (g === game) start(g)
                      else select(g.file)
                    }}
                  >
                    <img src={art(g)} alt="" loading="lazy" draggable="false" />
                    {favorite(g) && <Heart fill="white" />}
                  </button>
                ))}
              </div>
            </div>
            <span className="caption" key={game.file}>
              {game.title}
            </span>
            <button
              className="prev"
              title="Jeu précédent"
              onClick={() => change(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="next"
              title="Jeu suivant"
              onClick={() => change(1)}
            >
              <ChevronRight />
            </button>
          </section>
          <section className="hero">
            <div key={game.file} className="copy">
              <Name game={game} />
              <div className="meta">
                <Gamepad2 />
                <button onClick={() => openTab(1, 'alpha', game.genre)}>
                  {game.genre}
                </button>
                <i />
                {details}
              </div>
              {synopsis && <p>{synopsis}</p>}
            </div>
            <div className="actions">
              <button
                className="play"
                disabled={!!playing || !ready}
                onClick={() => start(game)}
              >
                {!current &&
                  (working && !waiting ? <ListStart /> : <Download />)}
                {quickStart}
              </button>
              <button
                className="circle"
                aria-pressed={favorite(game)}
                title={
                  favorite(game) ? 'Retirer des favoris' : 'Ajouter aux favoris'
                }
                onClick={() => toggle(game)}
              >
                <Heart fill={favorite(game) ? 'currentColor' : 'none'} />
              </button>
              <button
                className="circle"
                title="Options du jeu"
                onClick={() => setPanel('more')}
              >
                <Ellipsis strokeWidth={2.6} />
              </button>
            </div>
          </section>
          <footer>
            {working ? (
              <button
                className="progress"
                onClick={() => setPanel('downloads')}
              >
                <Download /> {total} / {games.length} · {progress}
              </button>
            ) : (
              <button onClick={() => openTab(1, recent ? 'recent' : 'alpha')}>
                <span className="down">
                  <ArrowDown />
                </span>
                {recent ? 'Jeux récents' : 'Tous les jeux'}{' '}
                <span className="count">
                  {recent ? lib.recent.length : games.length}
                </span>
              </button>
            )}
            <button className="inspect" onClick={() => setPanel('viewer')}>
              <Box />
              Voir en 3D
            </button>
          </footer>
        </div>
      ) : (
        <section className="library">
          <div className="lib-top">
            <h2>
              {tab === 1 ? 'Ma collection' : 'Mes favoris'}{' '}
              <small>{label(shown.length)}</small>
            </h2>
            <button
              title="Jeu au hasard"
              disabled={!shown.length}
              onClick={randomGame}
            >
              <Shuffle />
            </button>
            <div className="find">
              <Search />
              <input
                ref={searchField}
                type="search"
                value={query}
                placeholder="Rechercher un jeu"
                onChange={(e) => {
                  search(e.target.value)
                  if (gallery.current) gallery.current.scrollTop = 0
                }}
              />
            </div>
            <select
              value={genre}
              aria-label="Genre"
              onChange={(e) => {
                filter(e.target.value)
                if (gallery.current) gallery.current.scrollTop = 0
              }}
            >
              <option value="">Tous les genres</option>
              {genres.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <select
              aria-label="Affichage"
              value={sort}
              onChange={(e) => {
                order(e.target.value)
                if (gallery.current) gallery.current.scrollTop = 0
              }}
            >
              <option value="alpha">De A à Z</option>
              <option value="recent">Récents</option>
              {native && <option value="local">Installés</option>}
            </select>
          </div>
          <div className="grid" ref={gallery}>
            {shown.map((g) => (
              <button key={g.file} title={g.title} onClick={() => show(g)}>
                <div>
                  <img loading="lazy" src={art(g)} alt="" />
                  {favorite(g) && <Heart fill="white" />}
                  {!installed(g) && <Download className="needs" />}
                </div>
                <span>{g.title}</span>
              </button>
            ))}
          </div>
          {!shown.length && (
            <div className="empty">
              <h2>
                {query || genre
                  ? 'Aucun résultat'
                  : tab === 2
                    ? 'Aucun favori'
                    : sort === 'recent'
                      ? 'Aucune partie récente'
                      : 'Aucun jeu installé'}
              </h2>
              {tab === 2 && !lib.favorites.length && (
                <p>Le cœur à côté de Jouer ajoute un jeu à tes favoris.</p>
              )}
              <button className="play" onClick={() => openTab(1)}>
                Voir les {games.length} jeux
              </button>
            </div>
          )}
        </section>
      )}
      {notice && !panel && (
        <button className="notice" role="status" onClick={() => info('')}>
          {notice}
          <X />
        </button>
      )}
      <dialog
        className={panel}
        ref={modal}
        onCancel={close}
        onClick={(e) => {
          if (e.target === modal.current) close()
        }}
      >
        {panel === 'viewer' ? (
          <Suspense fallback={<div className="loading">Chargement…</div>}>
            <Viewer initial={room} motion={motion} close={close} />
          </Suspense>
        ) : (
          <div className="inside">
            <div className="top">
              <h2>{titles[panel]}</h2>
              <button title="Fermer" onClick={close}>
                <X />
              </button>
            </div>
            {panel === 'more' && (
              <>
                <button onClick={() => setPanel('viewer')}>
                  <Box />
                  Galerie 3D
                </button>
                <button onClick={randomGame}>
                  <Shuffle />
                  Jeu au hasard
                </button>
                <button onClick={() => openTab(1, 'alpha', game.genre)}>
                  <LayoutGrid />
                  Autres jeux du même genre
                </button>
                <button onClick={() => openTab(1, 'recent')}>
                  <Clock3 />
                  Jeux récents
                </button>
                <button onClick={() => setPanel('settings')}>
                  <Settings />
                  Paramètres{native ? ' et sauvegardes' : ''}
                </button>
              </>
            )}
            {panel === 'profile' && (
              <>
                <label className="who">
                  <Profile />
                  <input
                    aria-label="Pseudo local"
                    placeholder="Joueur"
                    maxLength={24}
                    value={profile}
                    onChange={(e) => {
                      rename(e.target.value)
                      save('name', e.target.value)
                    }}
                  />
                </label>
                <button onClick={() => openTab(2)}>
                  <Heart />
                  {label(lib.favorites.length)} en favoris
                </button>
                <button onClick={() => openTab(1, 'recent')}>
                  <Clock3 />
                  Jeux récents
                </button>
                {lib.recent.slice(0, 4).map((file) => {
                  const g = games.find((g) => g.file === file)
                  return (
                    g && (
                      <button key={file} onClick={() => show(g)}>
                        <img className="mini" src={art(g)} alt="" />
                        {g.title}
                      </button>
                    )
                  )
                })}
              </>
            )}
            {panel === 'downloads' && (
              <>
                <h3>
                  {total} / {games.length} jeux installés
                </h3>
                <progress max={games.length} value={total} />
                <p>
                  {progress ||
                    missing ||
                    (total === games.length
                      ? 'Tous les jeux sont sur cet appareil.'
                      : 'L’installation complète occupe environ 5,7 Go. Chaque nouveau fichier est vérifié.')}
                </p>
                {queued && (
                  <p>
                    Priorité · {games.find((g) => g.file === queued)?.title}
                  </p>
                )}
                {total < games.length && (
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
                        Mettre en pause
                      </>
                    ) : (
                      <>
                        <Download />
                        Installer les jeux manquants
                      </>
                    )}
                  </button>
                )}
                <button onClick={() => openTab(1, 'local')}>
                  <CircleCheck />
                  Voir les jeux installés
                </button>
              </>
            )}
            {panel === 'settings' && (
              <>
                <button
                  onClick={() => {
                    ;(full
                      ? document.exitFullscreen()
                      : document.documentElement.requestFullscreen()
                    ).catch(error)
                  }}
                >
                  {full ? <Minimize2 /> : <Maximize2 />}
                  {full ? 'Quitter le plein écran' : 'Plein écran'}
                </button>
                <label>
                  Animations de l’interface
                  <input
                    type="checkbox"
                    checked={motion}
                    onChange={() => {
                      animate(!motion)
                      save('motion', !motion)
                    }}
                  />
                </label>
                {native && (
                  <label>
                    Mode de compatibilité
                    <input
                      type="checkbox"
                      checked={direct}
                      onChange={() => {
                        mode(!direct)
                        save('direct', !direct)
                      }}
                    />
                  </label>
                )}
                {native && (
                  <p>
                    Si un jeu reste sur un écran vide, ferme-le, change de mode
                    et relance-le. Le mode de compatibilité ouvre le fichier
                    local dans le lecteur intégré.
                  </p>
                )}
                <h3>Commandes</h3>
                <p>
                  Flèches gauche et droite pour naviguer, Entrée pour jouer, F
                  pour les favoris, V pour la 3D et / pour chercher. Échap pour
                  revenir.
                </p>
                <p>
                  Manette · A pour valider, B pour revenir, X pour la 3D, Y pour
                  les favoris et LB/RB pour les onglets.
                </p>
              </>
            )}
            {native && (panel === 'settings' || panel === 'downloads') && (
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
        )}
      </dialog>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
