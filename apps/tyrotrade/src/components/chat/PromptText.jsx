import { Fragment } from "react"

/**
 * İstem metnini çizer ve `[köşeli parantez]` yer tutucularını işaretler.
 *
 * Kullanıcının doldurması gereken yeri görmesi gerekiyor: düz metinde
 * `[proje no]` cümlenin parçası gibi okunuyor ve ancak composer'a düştükten
 * sonra fark ediliyordu. Hafif bir marka tonu, "burayı sen yazacaksın"
 * demenin en sessiz yolu — kutu ya da çerçeve, kart listesini gürültüye
 * çevirirdi.
 *
 * Köşeli parantezler KORUNUR: composer'a giden metin birebir aynı ve ilk yer
 * tutucuyu seçen kod da onları arıyor (bkz. `chatBus.requestFocusComposer`).
 */
export function PromptText({ text }) {
  const parts = String(text ?? "").split(/(\[[^\]]+\])/g)
  return (
    <>
      {parts.map((part, i) =>
        /^\[[^\]]+\]$/.test(part) ? (
          <span
            key={i}
            className="rounded bg-brand/10 px-1 font-medium text-brand-ink"
          >
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}
