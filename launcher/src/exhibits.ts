import type { Game } from './library'
const photos = import.meta.glob<string>('./gallery/*.jpg', {
  query: '?url',
  import: 'default',
  eager: true,
})
const models = import.meta.glob<string>('./gallery/*.glb', {
  query: '?url',
  import: 'default',
  eager: true,
})
const pieces = {
  velocity: ['Coupé de course', 47, 10, '#486689'],
  deck: ['Skateboard', 29, 11, '#126c78'],
  island: ['Île flottante', 37, 21, '#2c726c'],
  cube: ['Cube articulé', 36, 21, '#515989'],
  helmet: ['Casque de course', 26, 9, '#a35137'],
  court: ['Ballon de basket', 13, 12, '#974d33'],
  camera: ['Appareil argentique', 26, 16, '#624458'],
  sling: ['Lance-pierre', 35, 13, '#387781'],
  orbit: ['Gyroscope', 14, 19, '#2b7064'],
  pad: ['Manette sans fil', 19, 20, '#577294'],
  coins: ['Pièces étoilées', 12, 18, '#8e5a43'],
  castle: ['Forteresse', 22, 18, '#536675'],
  audio: ['Casque stéréo', 46, 14, '#7f6657'],
  north: ['Boussole', 19, 16, '#23675e'],
  crest: ['Bouclier royal', 26, 13, '#364767'],
  shop: ['Petit café', 24, 15, '#85584b'],
  aero: ['Avion de course', 36, 16, '#346d85'],
  spin: ['Tennis de table', 17, 11, '#365675'],
  dice: ['Dés', 18, 22, '#744351'],
  stick: ['Borne d’arcade', 22, 16, '#4e6284'],
} as const
export type Id = keyof typeof pieces
export const collection = Object.keys(pieces) as Id[]
export function piece(id: Id) {
  const [title, yaw, elev, color] = pieces[id]
  return {
    title,
    yaw,
    elev,
    color,
    src: models['./gallery/' + id + '.glb'],
    photo: photos['./gallery/' + id + '.jpg'],
  }
}
const genres: Record<string, Id> = {
  'Action & combat': 'crest',
  'Aventure & plateformes': 'north',
  'Arcade & adresse': 'stick',
  'Casse-têtes': 'cube',
  'Courses & conduite': 'velocity',
  'Jeux multijoueurs': 'pad',
  'Quiz & mots': 'dice',
  'Rythme & musique': 'audio',
  'Sandbox & création': 'island',
  'Simulation & gestion': 'shop',
  Sport: 'court',
  'Stratégie & défense': 'castle',
  'Horreur & survie': 'camera',
  'Idle & clicker': 'coins',
}
const special: [RegExp, Id][] = [
  [/subway|tanuki|snow rider|snow road/i, 'deck'],
  [/geometry|boxel|stack|big .*tower/i, 'cube'],
  [
    /moto|bike|super star car|kart|retro highway|free rider|retro bowl|football bros/i,
    'helmet',
  ],
  [/angry birds|burrito|archer|bow masters|stickman hook/i, 'sling'],
  [
    /slope|circloo|waves|helix|tunnel|death run|red ball|agar|tap road|space.*key/i,
    'orbit',
  ],
  [/flight|fly|planes|airship|crash landing|jetpack/i, 'aero'],
  [/tennis|ping pong/i, 'spin'],
  [/sniper|shooter|superhot|getaway|vex|1v1|time shooter/i, 'pad'],
  [/idle dice|bitlife/i, 'dice'],
  [/chess|war |knights/i, 'castle'],
  [/fireboy|temple run|tomb of|duck life|tiny fishing/i, 'north'],
  [/boxing|wrestle|karate/i, 'crest'],
  [/cluster rush|car drawing|rocket soccer/i, 'velocity'],
  [/2048 cupcakes|candy crush/i, 'shop'],
  [/tower defense|stick merge/i, 'castle'],
]
export const exhibit = (g: Game) =>
  special.find(([test]) => test.test(g.title))?.[1] ?? genres[g.genre] ?? 'pad'

const notes: Record<string, string> = {
  polytrack:
    'Enchaîne les virages, les sauts et les loopings. Sur la piste, chaque centième compte.',
  'geometry-dash':
    'Un seul geste pour sauter. Garde le rythme et trouve le bon moment pour franchir chaque obstacle.',
  'moto-x3m':
    'Prends de l’élan sur les rampes et retombe sur tes roues. Une figure réussie te fait gagner du temps.',
  'basketball-stars':
    'Dribble, contre et attaque le panier. Joue en solo ou défie un ami sur le même clavier.',
  fnaf: 'Garde un œil sur les caméras et surveille ta réserve d’énergie. Il faut tenir jusqu’à six heures du matin.',
  'angry-birds':
    'Ajuste ton tir et vise le point faible des constructions pour les faire tomber en un minimum de coups.',
  slope:
    'Pilote une bille lancée sur une piste sans fin. Évite les blocs rouges et reste dans la course.',
  'drive-mad':
    'Dose tes accélérations pour franchir les obstacles sans retourner ton véhicule.',
  'stickman-hook':
    'Accroche-toi, prends de l’élan et lâche prise au bon moment pour franchir la ligne d’arrivée.',
  'cookie-clicker':
    'Commence avec un biscuit. Quelques clics plus tard, tes premières boulangeries tournent toutes seules.',
  'plants-vs-zombies':
    'Plante tes premières lignes de défense avant que les zombies ne traversent le jardin.',
  'friday-night-funkin':
    'Suis les flèches et tiens le rythme pour remporter chaque duel musical.',
  'snow-rider':
    'Dévale la montagne en luge, entre les sapins et les rochers. Ramasse les cadeaux sur ton passage.',
  'fireboy-and-watergirl':
    'Coordonne les deux personnages pour ouvrir les passages et sortir du temple ensemble.',
  superhot:
    'Le temps avance quand tu bouges. Observe les trajectoires avant de faire ton prochain geste.',
  'retro-bowl':
    'Recrute ton équipe de football américain et prends les commandes de l’attaque sur le terrain.',
  'level-devil':
    'Le sol se dérobe et les pièges changent de place. Même à deux pas de la sortie, reste sur tes gardes.',
  'monkey-mart':
    'Cultive des fruits, garnis les étals et embauche du renfort pour agrandir ton magasin.',
  '2048':
    'Fais glisser les tuiles et réunis les nombres identiques pour atteindre 2048.',
}
export function description(g: Game) {
  if (g.title.startsWith('Minecraft'))
    return 'Explore un monde de blocs, récolte des ressources et construis ton premier abri avant la tombée de la nuit.'
  if (g.title.startsWith('Subway Surfers'))
    return (
      'Faufile-toi entre les trains et cours sur les toits des wagons dans les rues de ' +
      g.title.slice(15) +
      '.'
    )
  return notes[g.file.replace(/\.html?$/, '')]
}
