import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphPost, STATUS } from "@/lib/graph"
import { FILES_SCOPES } from "@/hooks/useDriveItems"

/**
 * Dosyanın BÜYÜK önizlemesi — gömülebilir bir sayfa adresi.
 *
 * Hover kartı küçük resim (`useDriveThumbnail`) kullanıyor: tek bir GET,
 * belirteçsiz çizilen bir görsel — bir hover için doğru maliyet. Ama küçük
 * resim tek karedir ve 800px'e sığdırılmıştır; bir sözleşmenin metnini
 * okumaya yetmez. Büyütünce Graph'ın `/preview` ucuna geçiyoruz: Office
 * Online'ın kendi görüntüleyicisini döndürüyor — sayfalanabilir,
 * yakınlaştırılabilir, keskin.
 *
 * Neden hover'da bu kullanılmıyor: POST istiyor, iframe gerektiriyor ve dış
 * bir sayfayı yüklüyor. Kullanıcının bilerek bastığı bir düğme bunu hak
 * ediyor, imlecin bir satırın üstünden geçmesi etmiyor.
 *
 * `getUrl` KISA ÖMÜRLÜDÜR, bu yüzden önbellek zaman aşımlıdır: aynı dosyayı
 * on dakika sonra yeniden açan kullanıcı ölü bir adres yerine yeni bir adres
 * alır.
 *
 * Her dosya önizlenemez (.zip, bilinmeyen türler). Uç o durumda hata döner ve
 * burada `unavailable` olur — çağıran küçük resme ve "tarayıcıda aç"a düşer.
 */

const TTL_MS = 4 * 60 * 1000
const cache = new Map() // `driveId::itemId` -> { at, state }
const inflight = new Set()

const LOADING = { status: "loading", url: null }
const UNAVAILABLE = { status: "unavailable", url: null }

/**
 * Bayat kaydı SİLER ve elde kalanı söyler. Tazelik kontrolü yalnızca etkinin
 * içinde yapılır: `Date.now()` render sırasında saf değildir ve aynı çizimde
 * iki farklı cevap üretebilir. Render yalnızca önbelleği okur.
 */
function takeFresh(key) {
  const hit = cache.get(key)
  if (!hit) return null
  if (Date.now() - hit.at >= TTL_MS) {
    cache.delete(key)
    return null
  }
  return hit.state
}

/**
 * Çıkışta çağrılır (bkz. `src/lib/msal.js`): adresler kısa ömürlü olsa da
 * hangi dosyalara bakıldığının kaydını aynı tarayıcıya giren başka bir
 * kullanıcıya bırakmayız.
 */
export function clearPreviewCache() {
  cache.clear()
  inflight.clear()
}

export function useDrivePreview(driveId, itemId, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = driveId && itemId ? `${driveId}::${itemId}` : ""
  // Durum modül önbelleğindedir, bileşende değil: sayaç yalnızca cevap
  // geldiğinde yeniden çizim tetikler. `useState`i etkinin İÇİNDEN eşzamanlı
  // çağırmak zincirleme render demek — aynı sonucu doğuran ucuz yol bu.
  const [, bump] = useState(0)

  useEffect(() => {
    if (!enabled || !key || !isMsalConfigured || !account) return
    if (takeFresh(key) || inflight.has(key)) return
    let cancelled = false
    inflight.add(key)
    ;(async () => {
      // Gövde boş: sayfa ve yakınlaştırma parametreleri var ama varsayılan
      // görünüm (ilk sayfa, sığdır) tam olarak istenen şey.
      const res = await graphPost(instance, account, {
        path: `/drives/${driveId}/items/${itemId}/preview`,
        scopes: FILES_SCOPES,
        body: {},
      })
      inflight.delete(key)
      // `postUrl` yolu BİLİNÇLİ olarak kullanılmıyor: form POST'u ile bir
      // iframe'e yazmak gerekir ve yalnızca bazı eski türlerde `getUrl`
      // gelmiyor. Onlar küçük resim + "tarayıcıda aç" ile karşılanıyor.
      const url = res.status === STATUS.ready ? (res.data?.getUrl ?? null) : null
      cache.set(key, { at: Date.now(), state: url ? { status: "ready", url } : UNAVAILABLE })
      if (!cancelled) bump((n) => n + 1)
    })()
    return () => {
      cancelled = true
    }
  }, [enabled, key, driveId, itemId, account, instance])

  if (!enabled || !key) return LOADING
  if (!isMsalConfigured || !account) return UNAVAILABLE
  return cache.get(key)?.state ?? LOADING
}
