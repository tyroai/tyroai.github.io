import * as React from "react"

/**
 * Sağ tık menüsü ve soru kutusu için PORTAL HEDEFİ.
 *
 * İkisi de `position: fixed` ile viewport koordinatına açılıyor ve
 * varsayılan olarak `document.body`ye portal ediliyor — tablo hücreleri
 * `overflow: hidden` bir kaydırıcının içinde olduğu için başka çare yok.
 *
 * Ama aynı ikisi MODAL bir panelin (Radix Sheet) içinden de açılıyor ve
 * orada body'ye portal etmek iki şeyi birden öldürüyor (ölçüldü, izole
 * harness):
 *
 * 1. Modal açıkken Radix `document.body`ye `pointer-events: none` koyuyor.
 *    Menü ÇİZİLİYOR ama tıklama altındaki arayüze geçiyor — kullanıcının
 *    bildirdiği hata buydu (`item: 0, behind: 1`).
 * 2. Radix'in odak tuzağı (FocusScope) panelin DIŞINDAKİ her odağı geri
 *    çekiyor. Soru kutusunun metin alanı odaklanamıyor, YAZILAMIYOR —
 *    yani menü tıklansa bile soru sorulamıyordu.
 *
 * İkisinin de sebebi aynı: DOM'da panelin dışında olmak. Çare hedefi
 * değiştirmek — panel kendi içinde bir çapa çiziyor ve bu bağlamla
 * duyuruyor. `position: fixed` viewport'a göre çözülmeye devam ediyor
 * (ölçüldü: beklenen left 40 / top 300, çıkan left 40 / top 300), çünkü
 * zincirde `transform`/`filter` taşıyan bir ata yok.
 *
 * Sağlayıcısı olmayan yerde (Sabit Giderler'in tabloları) `document.body`
 * döner, yani orada tek piksel değişmez.
 */
const OverlayHostContext = React.createContext<HTMLElement | null>(null)

export function useOverlayHost(): HTMLElement | null {
  const host = React.useContext(OverlayHostContext)
  return host ?? (typeof document === "undefined" ? null : document.body)
}

/** Çocuklarını sarar ve sonlarına portal çapasını çizer. */
export function OverlayHostProvider({ children }: { children: React.ReactNode }) {
  const [host, setHost] = React.useState<HTMLElement | null>(null)
  return (
    <OverlayHostContext.Provider value={host}>
      {children}
      {/* `display: contents` — çapa bir kutu üretmez, yani panelin flex
          düzenine boşluk ya da satır eklemez. */}
      <div ref={setHost} className="contents" />
    </OverlayHostContext.Provider>
  )
}
