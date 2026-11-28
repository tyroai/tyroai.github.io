/**
 * Pano komutunun köprüsü (Kadran): sohbet çubuğu kadran kartının içinde, panonun yerleşimi ise
 * `HomeBoard`da. Pano, komut işleyicisini burada tutar (`BoardCommand bind`); karttaki çubuk
 * cümleyi önce buraya sorar ("piyasayı göster" kart ekler), komut değilse sohbete gider.
 */
let handler = null

/** İşleyiciyi kaydeder; kaldırıcı döner (yalnız kendi kaydını siler). */
export function setBoardCommand(fn) {
  handler = fn
  return () => {
    if (handler === fn) handler = null
  }
}

/** Cümle bir pano komutuysa uygular ve `true` döner. */
export const runBoardCommand = (text) => Boolean(handler?.(text))
