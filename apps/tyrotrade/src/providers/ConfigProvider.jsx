import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useIsAuthenticated } from "@azure/msal-react"
import { seedAgents, seedAiApps, seedBusinessApps } from "@/data/seedConfig"
import { isMsalConfigured } from "@/lib/msal"
import {
  readHidden,
  pendingHiddenSeed,
  markHiddenSeedApplied,
  writeHidden,
  applyVisibility,
  readOrder,
  writeOrder,
  applyOrder,
} from "@/lib/visibility"
import { hoistDefaultAgent } from "@/lib/surfaceAgent"
import * as dv from "@/lib/dataverse"
import { filterAgentsByTyro, useTyroAgentAccess } from "@/lib/tyroAgentAccess"

const STORAGE_KEY = "tyrotrade-config-v1"
const COLLECTIONS = ["agents", "aiApps", "businessApps"]

export const ConfigContext = createContext(null)

function readCache() {
  if (typeof window === "undefined") {
    return { agents: seedAgents, aiApps: seedAiApps, businessApps: seedBusinessApps }
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { agents: seedAgents, aiApps: seedAiApps, businessApps: seedBusinessApps }
    const parsed = JSON.parse(raw)
    return {
      // `logo` alanı ajanlarda eski Copilot Studio ikonlarını taşıyordu;
      // okurken düşürülür, yoksa çekim kaldırılsa bile ekranda kalırdı.
      agents: Array.isArray(parsed.agents)
        ? parsed.agents.map((a) => ({ ...a, logo: null }))
        : seedAgents,
      aiApps: Array.isArray(parsed.aiApps) ? parsed.aiApps : seedAiApps,
      businessApps: Array.isArray(parsed.businessApps) ? parsed.businessApps : seedBusinessApps,
    }
  } catch {
    return { agents: seedAgents, aiApps: seedAiApps, businessApps: seedBusinessApps }
  }
}

function writeCache(state) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        agents: state.agents,
        aiApps: state.aiApps,
        businessApps: state.businessApps,
      }),
    )
  } catch {
    /* quota / privacy mode — fail silently */
  }
}

// Business key for a launcher item within a collection. The collection already
// fixes the type, so name (normalized) is the per-collection half of the server's
// tyro_NameTypeKey (name + type) alternate key.
const nameKey = (x) => (x.name ?? "").trim().toLowerCase()

// Reconcile a fresh Dataverse snapshot with current local state:
// - carry forward any cached logo (tyro_logo is a file column not returned inline),
//   matching by id first then by business name (covers a local row whose id was
//   reconciled to a server GUID under the no-crypto makeId fallback path).
// - SUNUCU LİSTESİ TEK DOĞRUDUR: başarılı bir çekimden sonra yerel satır
//   KORUNMAZ.
//
//   ⚠️ Eskiden GUID olmayan id'li satırlar "yerel eklenmiş" sayılıp
//   korunuyordu ("optimistic add"). O varsayım ARTIK YOK: katalog SALT
//   OKUNUR (bkz. CLAUDE.md), ConfigProvider'da `upsert`/`remove`/`reset`
//   yok, yani korunacak yerel satır da yok. Dalın tek işlevi SEED'i
//   diriltmekti: seed id'leri (`tyroTrader`, `tyroHR`) GUID değil ve
//   katalogdaki adla birebir eşleşmediklerinde (yeniden adlandırma, boşluk
//   farkı, katalogda hiç olmayan bir seed satırı) `tyrotrade-config-v1`
//   içinde SÜRESİZ yaşıyorlardı. Sonuç sahada görüldü: kullanıcı
//   dashboard'da olmayan bir asistanı ve eski açıklamayı görüyor, üstelik
//   seed satırının `agentId`'si BOŞ olduğu için ChatScreen mock dalına
//   düşüp ne sorulursa sorulsun `description`'ı cevap diye basıyor.
function mergeServerData(prev, data) {
  const merged = {}
  for (const key of COLLECTIONS) {
    const serverList = data[key] || []
    const prevList = prev[key] || []
    const prevById = new Map(prevList.map((x) => [x.id, x]))
    const prevByName = new Map(prevList.map((x) => [nameKey(x), x]))
    const withLogos = serverList.map((row) => {
      // Agent'larda logo taşımıyoruz: oradaki tek logo kaynağı kaldırılan
      // Copilot Studio çekimiydi, ve taşımaya devam etseydik o resimler
      // localStorage'da süresiz yaşar, katalog ikonu hiç görünmezdi.
      if (key === "agents") return row
      const cached = prevById.get(row.id) || prevByName.get(nameKey(row))
      return cached?.logo ? { ...row, logo: cached.logo } : row
    })
    merged[key] = withLogos
  }
  return merged
}

export function ConfigProvider({ children }) {
  // Data lives in `state`; transient status (loading/error/source) is kept separate
  // so a loading flip doesn't churn the localStorage write or re-render every consumer.
  const [state, setState] = useState(readCache)
  const [status, setStatus] = useState({ loading: false, error: null, source: "local" })
  const isAuthed = useIsAuthenticated()
  const useDataverse = isMsalConfigured && isAuthed

  // ASİSTAN KİLİDİ YOK (2026-08-29, istek üzerine). Bir zamanlar "TYRO
  // Trader" yalnızca Fatih TYROoğlu / Kerem Aydın'a (transitif) bağlı
  // çalışanlara açıktı; kural Entra manager zincirinden okunuyordu ve tek
  // arıza noktası `User.Read.All` tenant consent'iydi — verilmediğinde
  // KURALA UYAN herkes de kilitli kalıyordu. Kilit kalktı: uygulamaya
  // girebilen (App.jsx'teki `canEnterApp` kapısı — kütükte eşleşen kişi)
  // herkes katalogdaki her asistanı görür ve açar. Kapı artık TEK yerde,
  // uygulamanın girişinde.

  // Fetch from Dataverse when authenticated; fall back to cached/seed on failure.
  useEffect(() => {
    if (!useDataverse) return
    let cancelled = false
    // Flagged by react-hooks/set-state-in-effect only since the CRUD writers
    // (which also called setStatus) were removed and every call site now sits
    // in this effect. Raising a loading flag as an async fetch starts is the
    // pattern the rule exists to allow — it runs once per auth flip, and the
    // resulting render is the spinner the user is meant to see.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus((s) => ({ ...s, loading: true, error: null }))
    dv.fetchAllItems()
      .then((data) => {
        if (cancelled) return
        // Merge rather than replace — preserve cached logos and local-only rows.
        // Merge sırasında, ikonu HENÜZ olmayan (cache'te logosu bulunmayan)
        // agent'ların schemaName'lerini topla — yalnızca onlar için ikon çekeriz.
        setState((prev) => mergeServerData(prev, data))
        setStatus({ loading: false, error: null, source: "dataverse" })
        // Agent avatarları Copilot Studio'nun `bot` tablosundan ÇEKİLMİYOR
        // (2026-08-13, istek üzerine). Gösterilen şey katalogda seçilmiş
        // ikondur — /settings'te görünen ikonun ta kendisi — ve o dashboard
        // kartlarında, sohbetteki asistan seçicisinde ve mesaj avatarlarında
        // aynı kalır.
      })
      .catch((err) => {
        if (cancelled) return
        console.warn("[Dataverse] fetch failed, using cached/seed:", err.message)
        // Kod ile birlikte taşınır: arayüz "ne oldu"yu değil "ne yapmalı"yı
        // söylemek zorunda ve o kararı ancak koddan verebilir (bkz.
        // dataverse.js › DV_SESSION_EXPIRED). Ham mesaj teknik ayrıntı
        // bloğunda kalır, manşette değil.
        setStatus({
          loading: false,
          error: { code: err.code ?? null, message: err.message },
          source: "local",
        })
      })
    return () => {
      cancelled = true
    }
  }, [useDataverse])

  // Persist local cache so the next session sees the same data offline.
  useEffect(() => {
    writeCache(state)
  }, [state])

  // Local-only visibility preference. Deliberately separate from `state`:
  // it must never ride along into the Dataverse cache or a write.
  const [hidden, setHidden] = useState(readHidden)

  const [order, setOrder] = useState(readOrder)

  const setOrderFor = useCallback((collection, ids) => {
    setOrder((prev) => {
      const next = { ...prev, [collection]: ids.map(String) }
      writeOrder(next)
      return next
    })
  }, [])

  const setHiddenFor = useCallback((collection, ids) => {
    setHidden((prev) => {
      const next = { ...prev, [collection]: [...new Set(ids.map(String))] }
      writeHidden(next)
      return next
    })
  }, [])

  // Agents outside the allowlist ship switched off: this is a trade-operations
  // app, and the catalog it consumes carries the whole company's assistants.
  // Runs once per browser — but only against an AUTHORITATIVE catalog. On a
  // cold cache the first render holds the seedConfig placeholders, whose ids
  // exist in no Dataverse row; the previous version of this seed ran against
  // those, hid ids nothing carries, and burned its version marker — which is
  // why HR and Sales365 came back checked after a cache clear. Signed-out /
  // mock sessions ARE their own authority: there seedConfig is the catalog.
  useEffect(() => {
    if (isMsalConfigured && status.source !== "dataverse") return
    const seed = pendingHiddenSeed(state.agents)
    if (!seed) return
    if (seed.length) {
      // The catalog arrives asynchronously, so this can't be folded into the
      // useState initialiser. It runs once per browser and then never again,
      // so the cascading-render the rule guards against can't accumulate.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHidden((prev) => {
        const next = { ...prev, agents: [...new Set([...prev.agents, ...seed])] }
        writeHidden(next)
        return next
      })
    }
    markHiddenSeedApplied()
  }, [state.agents, status.source])

  // Görünürlük süzgeci BURADA uygulanır, `state`'te değil: cache ve Dataverse
  // okuması ham katalogla çalışmaya devam eder, yalnızca tüketicilere verilen
  // görünüm kısalır. /settings seçim listesi ham listeyi (`allAgents` /
  // `allBusinessApps`) okur, çünkü gizlenmiş olanı da işaretli olmayan hâliyle
  // göstermesi gerekir.
  /* Kullanıcının kendi sırası VARSA ona dokunulmaz; YOKSA uygulamanın
     varsayılan asistanı (TYRO Trader) başa alınır. Sıra katalogdan
     geldiğinde hangi asistanın varsayılan olacağını tyro launcher'ının
     satır sırası belirliyordu. */
  const orderedAgents = useMemo(
    () =>
      order.agents?.length
        ? applyOrder(state.agents, order.agents)
        : hoistDefaultAgent(state.agents),
    [state.agents, order.agents],
  )
  const orderedBusinessApps = useMemo(
    () => applyOrder(state.businessApps, order.businessApps),
    [state.businessApps, order.businessApps],
  )
  // Kişinin tyro'da yetkili olduğu asistanlar (tyroTrader / tyroOffice); bkz. tyroAgentAccess.js.
  const tyroApps = useTyroAgentAccess(useDataverse)
  const visibleAgents = useMemo(
    () => filterAgentsByTyro(applyVisibility(orderedAgents, hidden.agents), tyroApps),
    [orderedAgents, hidden.agents, tyroApps],
  )
  const visibleBusinessApps = useMemo(
    () => applyVisibility(orderedBusinessApps, hidden.businessApps),
    [orderedBusinessApps, hidden.businessApps],
  )

  const value = useMemo(
    () => ({
      // /settings'te işaretli bırakılan agent'lar, seçilen sırayla.
      agents: visibleAgents,
      // Ham katalog — /settings seçim listesi ve localStorage envanteri bunu
      // okur (gizlenmiş olanı da işaretsiz göstermesi gerekiyor).
      allAgents: orderedAgents,
      allBusinessApps: orderedBusinessApps,
      aiApps: state.aiApps,
      businessApps: visibleBusinessApps,
      hidden,
      setHiddenFor,
      order,
      setOrderFor,
      loading: status.loading,
      error: status.error,
      source: status.source,
      // Bilinmeyen ya da /settings'te gizlenmiş bir id (elle yazılan
      // /chat?agent=…) listenin ilkine düşer — sohbet asistansız açılamaz.
      getAgent: (id) => visibleAgents.find((a) => a.id === id) ?? visibleAgents[0],
    }),
    [
      state,
      orderedAgents,
      orderedBusinessApps,
      visibleAgents,
      visibleBusinessApps,
      hidden,
      setHiddenFor,
      order,
      setOrderFor,
      status,
    ],
  )

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
}
