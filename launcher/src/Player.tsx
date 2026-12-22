import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, Maximize, RotateCw } from 'lucide-react'

export type Session = { url: string; title: string }

export default function Player({
  session,
  close,
}: {
  session: Session
  close: () => void
}) {
  const frame = useRef<HTMLIFrameElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const [revision, restart] = useState(0)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    modal.current?.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])
  return (
    <dialog className="game" ref={modal} onCancel={(e) => e.preventDefault()}>
      <div className="gameBar">
        <button onClick={close}>
          <ChevronLeft />
          Bibliothèque
        </button>
        <strong>{session.title}</strong>
        <button
          title="Relancer le jeu"
          aria-label="Relancer le jeu"
          onClick={() => {
            setLoading(true)
            restart((n) => n + 1)
          }}
        >
          <RotateCw />
        </button>
        <button
          title="Plein écran"
          aria-label="Plein écran"
          onClick={() =>
            frame.current
              ?.requestFullscreen()
              .catch(() => modal.current?.requestFullscreen())
          }
        >
          <Maximize />
        </button>
      </div>
      {loading && <p>Chargement du jeu…</p>}
      <iframe
        key={revision}
        ref={frame}
        title={session.title}
        src={session.url}
        allow="autoplay; fullscreen; gamepad"
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-downloads allow-modals"
        onLoad={() => {
          setLoading(false)
          frame.current?.focus()
        }}
      />
    </dialog>
  )
}
