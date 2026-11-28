import { useEffect } from "react"
import { useAccess } from "@/hooks/useAccess"
import { useConfig } from "@/hooks/useConfig"
import { isMsalConfigured } from "@/lib/msal"
import { loadChatSession } from "@/lib/chatSession"
import { WARM_START } from "@/lib/warmStartPolicy"
import { sameAgentName } from "@/lib/agentName"
import { prewarmTransport, prewarmConversation, getWarmTimings, markWarmEligible } from "@/lib/warmStart"

/**
 * Sohbeti kullanıcı açmadan ÖNCE ısıtır. Kendi çizmez.
 *
 * `DashboardLayout`ta mount edilir — sayfada DEĞİL, çünkü kullanıcı nereye
 * düşerse düşsün (bir gider tablosuna, bir sefer kartına) ısınma başlamalı;
 * `FreightAutoRefresh` ile aynı gerekçe ve aynı yer.
 *
 * Politika (kim · hangi asistan · açık mı) yukarıdaki `WARM_START`ta;
 * burada yalnız onu UYGULAYAN kod var. Mekanizma ise `warmStart.js`te —
 * üçü ayrı, çünkü "ısıtma nasıl yapılır" ile "kime yapılır" bağımsız
 * sorular ve biri değişince öteki okunmamalı.
 */

export function WarmStart() {
  const access = useAccess()
  const { agents } = useConfig()
  const enabled =
    isMsalConfigured &&
    WARM_START.enabled &&
    // `personId !== null` her dalda şart: kütükte tanınmayan bir oturum
    // zaten uygulamaya giremiyor (`canEnterApp`), ama ısıtma o kapıdan
    // bağımsız bir modül — kendi şartını kendisi yazmalı.
    access.personId !== null &&
    (WARM_START.audience === "*"
      ? true
      : WARM_START.audience === "admins"
        ? access.isAdmin
        : WARM_START.audience.includes(access.personId))

  useEffect(() => {
    if (!enabled) return
    // AŞAMA 1 — taşıma. Ajanla konuşulmaz, tur harcanmaz; bu yüzden
    // katalogun yüklenmesini de beklemez.
    prewarmTransport()
  }, [enabled])

  useEffect(() => {
    if (!enabled || !agents?.length) return
    // AŞAMA 2 — konuşma. Katalog geldikten SONRA: `agentId` (schemaName)
    // Dataverse'ten geliyor ve seed satırlarında sahte ("agent-id").
    // Kapı ARTIK KULLANICININ SEÇİMİ: `agents` ConfigProvider'dan geliyor ve
    // /settings'te işaretli olanları, kullanıcının koyduğu SIRAYLA taşıyor.
    // Elle yazılmış bir ad listesi, kullanıcı bir asistanı açıp kapattığında
    // sessizce yanlış listeyi ısıtırdı.
    const selected =
      WARM_START.agents === "*"
        ? agents
        : agents.filter((a) => WARM_START.agents.some((n) => sameAgentName(n, a.name)))
    const targets = selected.slice(0, WARM_START.maxAgents)
    for (const agent of targets) {
      // Kayıtlı oturum yüzünden açılış ısıtması atlansa bile asistan yedek
      // ısıtmaya UYGUN: o oturumda sorulan ilk sorudan sonra bir sonraki
      // "Yeni sohbet" hazır başlasın (bkz. warmStart.js → YEDEK ISITMA).
      markWarmEligible(agent.agentId)
      // ⚠️ KAYITLI OTURUM VARSA ISITMA YOK. `resumeConversation` var olan
      // konuşmaya HİÇ AĞ İSTEĞİ YAPMADAN bağlanıyor ve ChatScreen kayıtlı
      // olanı tercih ediyor; ısıtmak ASLA DEVRALINMAYACAK ikinci bir konuşma
      // açardı. Konuşma açmak bir yan etkidir, bedelsiz sanılmamalı.
      //
      // ⚠️ "Orada kazanılacak bir şey yok" DEĞİL — bu bir zamanlar burada
      // yazıyordu ve ÖLÇÜLMEMİŞTİ. 2026-09-08'de bakıldı: saatler sonra
      // devam eden konuşmalarda MCP başlatması bazen tekrar oluyor (init=3-4),
      // bazen hiç olmuyor (init=0). Yani devralınan kayıtlı konuşmanın MCP'si
      // her zaman sıcak değil. Hangi koşulda soğuduğu (aradaki süre? sunucu
      // tarafı oturum ömrü?) BİLİNMİYOR; ölçülmeden değiştirmek, bugünkü
      // israfı başka bir israfla değiştirmek olur.
      if (loadChatSession(agent.id)?.conversationId) continue
      prewarmConversation(agent.agentId)
    }

    if (import.meta.env.DEV) {
      if (targets.length === 0) {
        console.warn(
          "[warmStart] Isıtılacak asistan yok — /settings'te hiçbir asistan" +
            " etkin değil ya da WARM_START.agents listesi eşleşmiyor.",
        )
      } else if (selected.length > targets.length) {
        // Sessiz kısıtlama YAZILIR: "hepsi ısındı" sanmak, ölçümü ve
        // beklentiyi birden yanıltırdı.
        console.info(
          `[warmStart] ${selected.length} asistan etkin, ilk ${targets.length} tanesi` +
            ` ısıtılıyor (WARM_START.maxAgents).`,
        )
      }
    }
  }, [enabled, agents])

  // Ölçüm dökümü (AŞAMA 0). Konsola YAZILIR, ekrana değil: bu bir teşhis
  // aracı ve kullanıcı arayüzünde yeri yok. Yeşil nokta zaten durumu
  // söylüyor; buradaki rakamlar "hangi saniye nereye gitti" sorusu için.
  useEffect(() => {
    if (!enabled) return
    const id = window.setInterval(() => {
      const t = getWarmTimings()
      if (t.sdkMs == null) return
      window.clearInterval(id)
      console.info("[warmStart] fazlar (ms):", t)
    }, 500)
    return () => window.clearInterval(id)
  }, [enabled])

  return null
}
