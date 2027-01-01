const LIST_PX = 240
const ROAD2_PX = 260
const ROAD3_PX = 340
const ROAD4_PX = 480

export function horizonTier(width, size, narrowScreen = false) {
  if (size !== "mini") {
    if (width >= ROAD4_PX) return "road4"
    if (!narrowScreen && width >= ROAD3_PX) return "road3"
    if (!narrowScreen && size === "big" && width >= ROAD2_PX) return "road2"
  }
  return width >= LIST_PX ? "stack" : "compact"
}

export const roadColumns = (tier) => ({ road2: 2, road3: 3, road4: 4 })[tier] ?? 0
