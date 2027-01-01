/** Kutlama konfetisi günde bir kez: son patladığı gün tarayıcıda tutulur. */
export const BURST_KEY = "tyro-cel-burst"

export const dayStamp = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export const shouldBurst = (stored: string | null, today: string): boolean => stored !== today

type Store = Pick<Storage, "getItem" | "setItem"> | null

/** Bugün henüz patlamadı mı; depo yoksa (gizli sekme) patlamaz. */
export function burstDue(storage: Store, now: Date): boolean {
  if (!storage) return false
  try {
    return shouldBurst(storage.getItem(BURST_KEY), dayStamp(now))
  } catch {
    return false
  }
}

/** Bugünü işaretler: aynı gün bir daha patlamaz. */
export function markBurst(storage: Store, now: Date): void {
  try {
    storage?.setItem(BURST_KEY, dayStamp(now))
  } catch {
    // depo dolu ya da kapalı: sonraki açılışta yeniden dener
  }
}

/** Parçaların yönü ve rengi: tohumlu, her açılışta aynı (test edilebilir, titremez). */
export function burstPieces(count: number, colors: string[]) {
  return Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + ((i / count) * 2 - 1) * 1.25 + Math.sin(i * 12.9) * 0.12
    const dist = 70 + ((i * 37) % 60)
    return {
      dx: Math.round(Math.cos(a) * dist),
      dy: Math.round(Math.sin(a) * dist),
      r: ((i * 83) % 360) - 180,
      color: colors[i % colors.length] ?? "#f6c54a",
      delay: (i % 5) * 18,
      round: i % 3 === 0,
    }
  })
}
