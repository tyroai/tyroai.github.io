import { useCallback, useEffect, useState } from "react"

// Gözcü son ~600 px'in üstüne biner (eksi pay): liste bitmeden yeni parça hazır olur.
const REACH = { height: 600, marginTop: -600, pointerEvents: "none" }

/** İlk çizimde ve her büyümede eklenen satır sayısı. */
export const LIST_STEP = 60

/**
 * Uzun seçim listesini kaydırdıkça büyütür: önce `LIST_STEP` satır, sonun ~600 px yakınına
 * gelinince bir parça daha. Gözcü (`sentinel`) son satırların üstüne binen görünmez bir şerit;
 * IntersectionObserver kaydıran atanın kırpmasını hesaba katar, bu yüzden kaydırıcıyı bilmesi
 * gerekmez (masaüstü listesi de telefon çekmecesi de aynı). `resetKey` değişince (arama, yeniden
 * açılış) baştan. `need`: görünmesi gereken satır sayısı (klavyeyle sona gidilmesi gibi).
 */
export function useGrowingList({ total, resetKey, enabled = true, need = 0 }) {
  const [state, setState] = useState({ key: resetKey, limit: LIST_STEP })
  // Anahtar değişince sınır çizim sırasında sıfırlanır: eski uzun liste bir kare bile çizilmez.
  const current = state.key === resetKey ? state : { key: resetKey, limit: LIST_STEP }
  if (current !== state) setState(current)
  const limit = Math.min(total, Math.max(current.limit, need))
  const more = limit < total

  // Ref durum olarak: çekmece içeriği (portal) bir sonraki çizimde gelir, gözcü o an izlenir.
  const [node, setNode] = useState(null)
  const grow = useCallback(
    () => setState((s) => (s.key === resetKey ? { ...s, limit: s.limit + LIST_STEP } : s)),
    [resetKey],
  )
  // Her büyümede gözcü yeniden izlenir: hâlâ görünüyorsa (kaydırma çubuğu dibe çekildi) yine büyür.
  useEffect(() => {
    const el = node
    if (!enabled || !more || !el || typeof IntersectionObserver === "undefined") return undefined
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) grow()
    })
    io.observe(el)
    return () => io.disconnect()
  }, [enabled, more, limit, grow, node])

  const sentinel = more ? <div ref={setNode} aria-hidden="true" style={REACH} /> : null
  return { limit, sentinel }
}
