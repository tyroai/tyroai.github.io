/**
 * Pencere ve panel açılınca odağın nereye gideceği. Radix ilk odaklanabilir öğeye gider; o öğe
 * arama kutusuysa dokunmatikte ekran klavyesi kendiliğinden açılıp panelin yarısını örtüyordu.
 * Dokunmatikte odak yüzeyin kendisine konur (odak tuzağı ve ekran okuyucu yine panelin içinde);
 * kişi yazmak isterse kutuya dokunur. Farede ve klavyede eski davranış sürer.
 * Çağıran kendi `onOpenAutoFocus`unda `preventDefault` dediyse ona dokunulmaz.
 */
export function withTouchOpenFocus(onOpenAutoFocus) {
  return (event) => {
    onOpenAutoFocus?.(event)
    if (event.defaultPrevented) return
    if (typeof window === "undefined" || !window.matchMedia("(pointer: coarse)").matches) return
    event.preventDefault()
    event.currentTarget?.focus?.({ preventScroll: true })
  }
}
