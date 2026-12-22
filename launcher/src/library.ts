import { invoke, isTauri } from '@tauri-apps/api/core'
import source from './games.json'

export type Game = (typeof source)[number]
export type Library = {
  favorites: string[]
  recent: string[]
  installed: string[]
  folder: string | null
}
export const native = isTauri()
const covers = import.meta.glob<string>('./covers/*', {
  query: '?url',
  import: 'default',
  eager: true,
})
export const art = (game: Game) => covers['./covers/' + game.cover]
const first = [
  'polytrack',
  'subway-surfers-san-francisco',
  '1.8',
  'geometry-dash',
  'moto-x3m',
  'basketball-stars',
  'fnaf',
  'angry-birds',
  'slope',
  'drive-mad',
  'stickman-hook',
  'cookie-clicker',
  'plants-vs-zombies',
  'friday-night-funkin',
  'snow-rider',
  'fireboy-and-watergirl',
  'superhot',
  'retro-bowl',
  'level-devil',
  'monkey-mart',
]
export const compare = (a: Game, b: Game) =>
  a.title.localeCompare(b.title, 'fr', { numeric: true })
const rank = (game: Game) => {
  const pos = first.indexOf(game.file.replace(/\.html?$/, ''))
  return pos === -1 ? first.length : pos
}
export const games = [...source].sort(
  (a, b) => rank(a) - rank(b) || compare(a, b),
)
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
export const blank: Library = {
  favorites: [],
  recent: [],
  installed: [],
  folder: null,
}
export function read<T>(key: string, def: T): T {
  try {
    return JSON.parse(localStorage.getItem('arcade.' + key) ?? 'null') ?? def
  } catch {
    return def
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem('arcade.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export async function loadLibrary(): Promise<Library> {
  return native
    ? invoke('status')
    : { ...blank, favorites: read('favorites', []), recent: read('recent', []) }
}
export const chooseFolder = () => invoke<Library | null>('choose_folder')
export const star = (file: string, enabled: boolean) =>
  invoke<void>('favorite', { file, enabled })
export async function play(file: string, direct = false) {
  if (native) return invoke<string>('launch', { file, direct })
  const link = document.createElement('a')
  link.href = './offline/' + encodeURIComponent(file)
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.click()
}
