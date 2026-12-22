import type { Game } from './library'
export function Name({ game }: { game: Game }) {
  if (game.file !== 'polytrack.html')
    return (
      <h1
        className={
          game.title.length > 25 ? 'long' : game.title.length > 13 ? 'mid' : ''
        }
      >
        {game.title}
      </h1>
    )
  return (
    <h1 className="racing" aria-label="PolyTrack">
      <svg
        viewBox="0 0 480 60"
        fill="currentColor"
        fillRule="evenodd"
        aria-hidden="true"
      >
        <g transform="translate(16 3) skewX(-15)">
          <path d="M0 53V0H39L48 9V28L39 37H15V53ZM15 12V25H33V12Z" />
          <path d="M53 9L62 0H93L102 9V44L93 53H62L53 44ZM68 12V41H87V12Z" />
          <path d="M108 0H123V40H152V53H108Z" />
          <path d="M140 0H157L168 20L179 0H196L175 34V53H160V34Z" />
          <path d="M201 0H253V10H233V53H221V10H196Z" />
          <path d="M258 0H296L304 8V26L296 34H292L306 53H292L278 34H270V53H258ZM270 10V24H292V10Z" />
          <path d="M311 53V9L320 0H350L359 9V53H347V36H323V53ZM323 10V26H347V10Z" />
          <path d="M365 9L374 0H410V11H377V42H410V53H374L365 44Z" />
          <path d="M416 0H428V21H433L450 0H464L443 26L465 53H449L433 32H428V53H416Z" />
        </g>
      </svg>
    </h1>
  )
}

export function Profile() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="portrait"
      stroke="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#5666a4" />
          <stop offset=".56" stopColor="#ffba9e" />
          <stop offset="1" stopColor="#555a86" />
        </linearGradient>
        <linearGradient id="hills" x2="0" y2="1">
          <stop stopColor="#615682" />
          <stop offset="1" stopColor="#152842" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H48V48H0Z" />
      <circle cx="30" cy="19" r="8" fill="#fff1d2" />
      <path
        d="M0 22L5 20L13 24L21 22L27 25L33 23L42 18L48 20V48H0Z"
        fill="#a57383"
      />
      <path d="M0 24L5 24L19 30L26 29L38 25L48 26V48H0Z" fill="url(#hills)" />
      <path d="M0 39L8 36L24 35L33 32L48 27V48H0Z" fill="#14293e" />
      <path
        d="M0 43L19 36L27 36L22 38L29 37L43 34L34 44L21 48H0Z"
        fill="#354566"
      />
    </svg>
  )
}
