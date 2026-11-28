import { useEffect, useReducer, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"

/**
 * Alıcı önerileri — iki katman: YEREL liste (posta + takvim, izni zaten
 * girişte) ve DİZİN araması (People API, izin gelince kendiliğinden açılır).
 *
 * ⚠️ **YEREL LİSTE YENİ İZİN İSTEMEZ.** Dizin araması (`/users?$filter=…`)
 * `User.ReadBasic.All` isterdi; bu liste `Mail.Read` + `Calendars.Read` ile
 * geliyor ve ikisi de posta/takvim panelleri için zaten girişte.
 *
 * ⚠️ **KAYNAK ÜÇ, SIRA BİLİNÇLİ** (2026-09-23, sahada bildirildi: *"kişiler
 * çok az çıkıyor, kendimi aratıyorum çıkmıyor"*). Liste bir tur yalnız
 * gönderilmiş öğelerin `to` alanı + gelen kutusunun `from` alanıydı, yani
 * yalnız DOĞRUDAN yazıştığın kişiler — bir e-postada CC'de beraber
 * durduğun, bir toplantıda yan yana oturduğun meslektaş hiç görünmüyordu.
 * Bugün: gönderilmiş öğelerin to + cc'si → gelen kutusunun from + to +
 * cc'si → takvimin düzenleyen + katılımcıları. Teams paylaşımı için
 * sonuncusu özellikle önemli: Teams'te yazıştığın kişi çoğu zaman
 * toplantıda gördüğün kişidir.
 *
 * ⚠️ **SEN DE LİSTEDESİN — BİR TUR DIŞARIDAYDIN.** Eski gerekçe "listenin
 * ilk satırını boşa harcamak"tı; ama öneri kutusu yalnız YAZILAN metne göre
 * eşleşme gösteriyor (en az 2 harf), yani kendi adını yazmayan kişi kendini
 * hiç görmüyor. Kendi adını yazan ise bulamayınca özelliği bozuk sanıyordu.
 * Listenin EN SONUNA eklenirsin.
 *
 * ⚠️ **SORGULAR PARALEL VE HER BİRİ EN İYİ ÇABA.** Biri düşerse ötekiler yine
 * liste üretir; hepsi düşerse öneri yok ama kutu ÇALIŞMAYA DEVAM EDER — tam
 * adres yazmak her zaman kabul ediliyor (`RecipientField`, `EMAIL_RE`).
 *
 * Sekme başına bir kez çekilir ve BELLEKTE kalır: adresler PII ve bu tarayıcı
 * paylaşılıyor olabilir (takvim/posta önbellekleriyle aynı kural); çıkışta
 * `clearRecentPeopleCache` siler (msal.js LOGOUT_SUCCESS zinciri).
 */
const TOP = 100
let cache = null
let inflight = null

/**
 * ⚠️ **`People.Read` GİRİŞ İSTEĞİNDE DEĞİL — BİLİNÇLİ.** People API (dizin
 * araması) bu izni istiyor ve kiracıda onaylı olup olmadığı koddan
 * görülemiyor. Onaysız bir kapsamı `loginRequest`e eklemek girişi herkes
 * için "Approval required" duvarına çevirirdi (deponun kuralı). Bu yüzden
 * arama YALNIZ SESSİZ deneniyor: onay yoksa `denied` döner, bu bayrak
 * kalkar ve oturum boyunca bir daha denenmez — kullanıcı hiçbir şey
 * görmez, yerel liste çalışmaya devam eder.
 *
 * ⚠️ **İZİN VERİLİNCE İKİ ADIM**: Entra'da `People.Read` (delegated) +
 * yönetici onayı, SONRA `msal.js`teki `loginRequest`e aynı satır. İkincisi
 * şart: oturumun hiç taşımadığı bir kapsam gizli iframe ile yenilenmeye
 * çalışılıyor ve üçüncü taraf çerez kuralları onu kesiyor.
 */
const PEOPLE_SCOPES = ["People.Read"]
let peopleDenied = false
const searchCache = new Map()

export function clearRecentPeopleCache() {
  cache = null
  inflight = null
  peopleDenied = false
  searchCache.clear()
}

/** `{name,address}` ekler; adres KÜÇÜK HARFLE tekilleştirilir. */
function collect(seen, addr) {
  const a = addr?.emailAddress ?? addr
  const email = a?.address
  if (!email || !email.includes("@")) return
  const key = email.toLowerCase()
  if (seen.has(key)) return
  seen.set(key, { name: a.name || email, address: email })
}

function collectAll(seen, list) {
  for (const r of list ?? []) collect(seen, r)
}

export function useRecentPeople(enabled = true) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [people, setPeople] = useState(() => cache ?? [])

  useEffect(() => {
    if (!enabled || cache || !isMsalConfigured || !account) return
    let alive = true
    inflight ??= (async () => {
      const [sent, inbox, events] = await Promise.all([
        graphGet(instance, account, {
          path: `/me/mailFolders/sentitems/messages?$select=toRecipients,ccRecipients&$top=${TOP}`,
          scopes: ["Mail.Read"],
        }),
        graphGet(instance, account, {
          path: `/me/mailFolders/inbox/messages?$select=from,toRecipients,ccRecipients&$top=${TOP}`,
          scopes: ["Mail.Read"],
        }),
        graphGet(instance, account, {
          path: `/me/events?$select=organizer,attendees&$top=${TOP}&$orderby=start/dateTime desc`,
          scopes: ["Calendars.Read"],
        }),
      ])
      const ready = (r) => r.status === STATUS.ready
      if (!ready(sent) && !ready(inbox) && !ready(events)) {
        inflight = null
        return []
      }
      const seen = new Map()
      if (ready(sent)) {
        for (const m of sent.data?.value ?? []) {
          collectAll(seen, m?.toRecipients)
          collectAll(seen, m?.ccRecipients)
        }
      }
      if (ready(inbox)) {
        for (const m of inbox.data?.value ?? []) {
          collect(seen, m?.from)
          collectAll(seen, m?.toRecipients)
          collectAll(seen, m?.ccRecipients)
        }
      }
      if (ready(events)) {
        for (const e of events.data?.value ?? []) {
          collect(seen, e?.organizer)
          // Toplantı odaları ("resource") kişi değil; Teams'te de posta
          // alıcısı olarak da anlamsız.
          collectAll(
            seen,
            (e?.attendees ?? []).filter((a) => a?.type !== "resource"),
          )
        }
      }
      // Sen EN SONDA: kendi adını yazan kişi kendini bulsun, ama aynı harfle
      // başlayan bir meslektaşın önüne geçme.
      const me = account.username || ""
      const meKey = me.toLowerCase()
      if (me.includes("@")) {
        const mine = seen.get(meKey)
        seen.delete(meKey)
        seen.set(meKey, mine ?? { name: account.name || me, address: me })
      }
      cache = [...seen.values()]
      return cache
    })()
    inflight.then((list) => {
      if (alive) setPeople(list)
    })
    return () => {
      alive = false
    }
  }, [enabled, account, instance])

  return people
}

/**
 * Dizin araması — yazılan metne göre şirketin TAMAMINDA (People API,
 * `X-PeopleQuery-QuerySources: Mailbox,Directory`; başlık olmadan yalnız
 * posta kutusundan tanıdıkların döner — Learn, "Types of results included").
 *
 * ⚠️ **SONUÇ DURUMDA DEĞİL, MODÜL ÖNBELLEĞİNDE.** Efektin içinde senkron
 * `setState` `react-hooks/set-state-in-effect`e takılıyor (bu depoda bir kez
 * deploy kapısını düşürdü); render sonucu önbellekten okur, efekt yalnız
 * istek dönünce bir sayacı artırır.
 *
 * ⚠️ 250 ms bekler: her harfte bir istek, "pınar" yazan kişi için beş istek
 * demekti. Aynı sorgu ikinci kez istenmez.
 */
export function usePeopleSearch(query, enabled = true) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [, bump] = useReducer((n) => n + 1, 0)
  const q = String(query || "").trim()
  const key = q.toLocaleLowerCase("tr")
  const active = enabled && q.length >= 2 && isMsalConfigured && !!account

  useEffect(() => {
    if (!active || peopleDenied || searchCache.has(key)) return
    let alive = true
    const timer = setTimeout(async () => {
      const res = await graphGet(instance, account, {
        path:
          `/me/people?$search=${encodeURIComponent(`"${q}"`)}&$top=8` +
          `&$select=displayName,scoredEmailAddresses,userPrincipalName,personType`,
        scopes: PEOPLE_SCOPES,
        headers: { "X-PeopleQuery-QuerySources": "Mailbox,Directory" },
      })
      if (res.status === STATUS.denied) {
        peopleDenied = true
        return
      }
      const list = []
      if (res.status === STATUS.ready) {
        for (const p of res.data?.value ?? []) {
          if (p?.personType?.class && p.personType.class !== "Person") continue
          const address = p?.scoredEmailAddresses?.[0]?.address || p?.userPrincipalName
          if (!address || !address.includes("@")) continue
          list.push({ name: p.displayName || address, address })
        }
      }
      // Hata da önbelleğe girer (boş liste): aynı sorguyu her render'da
      // yeniden denemek, bozuk bir bağlantıda istek fırtınası demekti.
      searchCache.set(key, list)
      if (alive) bump()
    }, 250)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [active, key, q, instance, account])

  return active ? searchCache.get(key) ?? [] : []
}
