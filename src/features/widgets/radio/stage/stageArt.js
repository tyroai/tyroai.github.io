import { createArtBag, hashIndex } from "./stageModel"

const ART = [
  ["mona-headphones", 50, 50],
  ["red-club", 50, 52],
  ["istanbul-ferry", 50, 50],
  ["disco-crowd", 50, 37],
  ["orange-club", 50, 50],
  ["dj-cat", 50, 53],
  ["cassette-man", 50, 0],
  ["spring-hill", 100, 50],
  ["moon-road", 50, 30],
  ["butterfly", 50, 28],
  ["pastel-cat", 40, 50],
  ["statue-orb", 100, 50],
  ["night-cat", 49, 50],
  ["gold-face", 49, 50],
  ["light-beam", 49, 50],
  ["glow-couple", 50, 58],
  ["starry-couple", 50, 100],
  ["starry-tree", 50, 70],
  ["statue-visor", 100, 50],
  ["rug-cat", 44, 46],
  ["coast-train", 30, 50],
  ["coast-road", 35, 50],
  ["pink-hills", 50, 50],
  ["rocket-glow", 50, 55],
  ["mist-embrace", 45, 40],
  ["galaxy-flower", 40, 50],
  ["sea-ripples", 50, 56],
  ["swirl-tree", 50, 55],
  ["starry-lake", 65, 50],
  ["sunset-boat", 45, 60],
  ["acoustic-sunset", 50, 50],
  ["acoustic-teal", 0, 50],
]

const BASE = `${import.meta.env?.BASE_URL ?? "/"}tyro-stage/`
export const STAGE_ART = ART.map(([n, x, y]) => ({ src: `${BASE}${n}.webp`, pos: `${x}% ${y}%` }))

const bag = createArtBag(STAGE_ART)

export function nextStageArt() {
  const art = bag.next()
  const upcoming = bag.peek()
  if (upcoming && typeof Image !== "undefined") new Image().src = upcoming.src
  return art
}

export function stationFallbackArt(station) {
  return STAGE_ART[hashIndex(station?.id ?? station?.name, STAGE_ART.length)]
}
