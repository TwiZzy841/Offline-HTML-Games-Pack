import { useEffect, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { Archive, Download } from 'lucide-react'
import type { Game } from './library'

type Backup = { id: number; name: string; saved: number }

export default function Backups({ game }: { game: Game }) {
  const [entries, setEntries] = useState<Backup[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const file = game.file
  function refresh() {
    invoke<Backup[]>('backups', { file })
      .then(setEntries)
      .catch((e) => setMessage(String(e)))
  }
  useEffect(refresh, [file])
  async function transfer(id?: number) {
    setBusy(true)
    setMessage('')
    try {
      if (
        await invoke<boolean>(id ? 'export_save' : 'import_save', { file, id })
      ) {
        refresh()
        setMessage(
          id
            ? 'Copie exportée. Importe-la depuis le jeu.'
            : 'Sauvegarde archivée.',
        )
      }
    } catch (e) {
      setMessage(String(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="backups">
      <h3>Sauvegardes · {game.title}</h3>
      <p>
        Si le jeu propose un export, archive son fichier ici (64 Mio maximum).
        Pour reprendre, exporte une copie puis importe-la dans le jeu.
      </p>
      <button disabled={busy} onClick={() => transfer()}>
        <Archive />
        Archiver un fichier
      </button>
      {message && <p role="status">{message}</p>}
      {entries.map((item) => (
        <button
          key={item.id}
          disabled={busy}
          title="Exporter une copie"
          onClick={() => transfer(item.id)}
        >
          <Download />
          <span>
            {item.name}
            <small>{new Date(item.saved * 1000).toLocaleString('fr-FR')}</small>
          </span>
        </button>
      ))}
    </section>
  )
}
