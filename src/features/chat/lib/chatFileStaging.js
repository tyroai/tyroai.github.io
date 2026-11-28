// Sohbete eklenen görselin bir kopyası görevliden (`api/tyro` › chat-file, ADR 0016) tyro
// ortamındaki tyro_ChatFile tablosuna yüklenir (kaydın sahibi yine kişinin kendisi) ve kaydın kimliği mesaja iliştirilir. Neden:
// Copilot Studio sohbete eklenen dosyayı bir MCP aracına geçiremiyor; HR MCP dosyayı bu
// kimlikle tablodan okuyup ERP'deki masraf kaydına ekler (`attach_expense_receipt`) ve
// kaydı siler. Ayrıntı: docs/features/sohbet-ozellikler.md › Masraf fişi.

import { causeNoteLazy } from "@/lib/errorCause"
import { notify } from "@/lib/notify"
import { audienceAllows } from "@/lib/audience"
import { sameCatalogName } from "@/lib/agentName"
import { tyroCall } from "@/lib/tyroService"
import { ensureMsalInitialized, msalInstance } from "@/lib/msal"

export const CHAT_FILE_STAGING = {
  // Kitle: herkes. Daraltmak gerekirse adres listesi yazılır (["ad@tyrotech.example"]).
  audience: "*",
  // Masraf aracını taşıyan asistanlar — katalog GUID'i ortamlar arasında değiştiği için adla.
  agents: ["tyroOffice"],
  timeoutMs: 20000,
}

export function stagingEnabledFor(agent, upn, policy = CHAT_FILE_STAGING) {
  // Katalog adı önekli ("TYRO Office") ya da öneksiz ("Office") olabilir.
  return (
    policy.agents.some((n) => sameCatalogName(n, agent?.name)) &&
    audienceAllows(policy.audience, { upn })
  )
}

// Asistanın göreceği metin: kullanıcının yazdığı + her dosya için bir satır.
// Biçim HR MCP talimatlarıyla (instructions.md) sözleşmedir; değişirse ikisi birden değişir.
export function withFileMarkers(text, staged) {
  if (!staged?.length) return text
  const lines = staged.map((f) => `[Ekli dosya: ${f.name} · dosya_id=${f.id}]`)
  return [text, lines.join("\n")].filter(Boolean).join("\n\n")
}

export function dataUrlToBytes(dataUrl) {
  const bin = atob(
    String(dataUrl || "")
      .split(",")
      .pop(),
  )
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

// HTTP başlığı yalnız Latin-1 taşır; "fiş.jpg" fetch'i patlatırdı. Asıl ad kaydın
// tyro_name kolonunda durur, başlıktaki ad yalnız dosya kolonunun etiketi.
export function asciiFileName(name) {
  const ascii = String(name || "")
    .replace(/ı/g, "i")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7E]/g, "_")
  return ascii.trim() || "dosya"
}

// Bir dosya = görevliye tek istek (kayıt + dosya). Yükleme düşerse kayıt boş kalabilir;
// HR MCP boş kaydı kullanmaz, gece temizliği (2 gün) siler.
const defaultCall = (input) => tyroCall("chat-file", input)

// `attachments`: filesToAttachments çıktısı ({ name, contentType, contentUrl: data-URI }).
// Başarısız dosya atlanır; dönen `failed` kullanıcıya söylenir, mesaj yine gider.
export async function stageAttachments(attachments, deps = {}) {
  const { call = defaultCall } = deps
  if (!attachments?.length) return { staged: [], failed: 0 }
  let firstError = null
  const results = await Promise.all(
    attachments.map(async (a) => {
      try {
        const out = await call({
          name: a.name,
          contentType: a.contentType,
          base64: String(a.contentUrl || "")
            .split(",")
            .pop(),
        })
        return out?.id ? { id: out.id, name: a.name } : null
      } catch (err) {
        firstError ??= err
        return null
      }
    }),
  )
  const staged = results.filter(Boolean)
  const failed = attachments.length - staged.length
  // `error`: ilk düşen dosyanın hatası; ekranda neden cümlesi ve kod için (`textWithStagedFiles`).
  return { staged, failed, ...(failed && firstError && { error: firstError }) }
}

// ChatScreen'in tek çağrısı: asistan ya da kullanıcı kapsam dışıysa metin aynen döner.
// Hazırlanamayan dosyada mesaj yine gider (görsel asistana ulaşır), yalnız ERP'ye
// eklenemeyeceği söylenir.
export async function textWithStagedFiles(text, attachments, agent, t) {
  if (!attachments?.length) return text
  await ensureMsalInitialized()
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!stagingEnabledFor(agent, account?.username)) return text
  const { staged, failed, error } = await stageAttachments(attachments)
  if (failed) {
    notify.warning(t("chat.attach.stageFailed"), {
      description: error && (await causeNoteLazy(t, "dataverse", error)),
    })
  }
  return withFileMarkers(text, staged)
}
