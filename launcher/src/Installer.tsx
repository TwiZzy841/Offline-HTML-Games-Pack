import { useEffect, useRef, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { Download, Pause } from 'lucide-react'
import { games, read, save } from './library'

export default function Installer({
  count,
  refresh,
}: {
  count: number
  refresh: () => void
}) {
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')
  const update = useRef(refresh)
  update.current = refresh
  async function start() {
    setRunning(true)
    setMessage('Préparation du téléchargement…')
    save('paused', false)
    try {
      await invoke('install')
      setMessage('')
    } catch (e) {
      setMessage(String(e))
    } finally {
      update.current()
      setRunning(false)
    }
  }
  useEffect(() => {
    let mounted = true
    const listeners = [
      listen<string>('install-progress', (e) => setMessage(e.payload)),
      listen('pack-ready', () => update.current()),
    ]
    Promise.allSettled(listeners).then(() => {
      if (mounted && count < games.length && !read('paused', false)) start()
    })
    return () => {
      mounted = false
      listeners.forEach((l) => l.then((stop) => stop()).catch(() => {}))
    }
  }, [])
  if (!running && count === games.length) return null
  return (
    <section className="install">
      <Download />
      <div>
        <strong>
          {count} / {games.length} jeux installés
        </strong>
        <small role="status">
          {message ||
            'Installation depuis GitHub · Jusqu’à 4,25 Go à télécharger'}
        </small>
      </div>
      <progress value={count} max={games.length} />
      <button
        onClick={() => {
          if (!running) {
            start()
            return
          }
          save('paused', true)
          invoke('pause_install').catch((e) => setMessage(String(e)))
        }}
      >
        {running ? (
          <>
            <Pause />
            Pause
          </>
        ) : (
          <>
            <Download />
            Reprendre
          </>
        )}
      </button>
    </section>
  )
}
