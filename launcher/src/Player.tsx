import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, Maximize, RotateCw } from 'lucide-react'
import { invoke } from '@tauri-apps/api/core'

export type Session = { url: string; title: string }

// The native Wry child occupies the area below this toolbar.
export default function Player({
  session,
  close,
}: {
  session: Session
  close: () => void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  function action(action: string) {
    invoke('game_action', { action }).catch((e) => setError(String(e)))
  }
  useEffect(() => {
    modal.current?.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const resize = () => action('resize')
    window.addEventListener('resize', resize)
    resize()
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('resize', resize)
    }
  }, [])
  return (
    <dialog className="game" ref={modal} onCancel={(e) => e.preventDefault()}>
      <div className="gameBar">
        <button onClick={close}>
          <ChevronLeft />
          Bibliothèque
        </button>
        <strong>{error || session.title}</strong>
        <button
          title="Relancer le jeu"
          aria-label="Relancer le jeu"
          onClick={() => action('reload')}
        >
          <RotateCw />
        </button>
        <button
          title="Plein écran"
          aria-label="Plein écran"
          onClick={() => action('fullscreen')}
        >
          <Maximize />
        </button>
      </div>
    </dialog>
  )
}
