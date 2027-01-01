// "Nasıl okunur?": her sayfa kendini anlatır. Sayfa başına en çok 4 ışık, her biri en çok 12 sözcük. Hedefler `data-light` adları (KONTRAT.md).
import { go } from "@tyro/ui"
import { loose } from "../pages/Campaign.model.js"
import { campaigns, nextHoliday, team } from "./index.js"

const card = (id) => document.querySelector(`[data-light="kisi-${id}"]`)
const union = (l) => { const x = Math.min(...l.map((r) => r.left)), y = Math.min(...l.map((r) => r.top)); return { left: x, top: y, width: Math.max(...l.map((r) => r.right)) - x, height: Math.max(...l.map((r) => r.bottom)) - y } }
/** Duvarda birbirine en yakın duran güncel, eski ve eksik kart: üçünü birden alan en dar ışık. Biri hiç yoksa (herkes güncel) kalanlar */
function trio() {
  const at = (s) => team().filter((p) => p.status === s).map((p) => card(p.id)?.getBoundingClientRect()).filter((r) => r?.width), [A, B, C] = ["guncel", "eski", "eksik"].map(at), any = (l) => (l.length ? l : [null])
  let best = null
  for (const c of any(C)) for (const b of any(B)) for (const a of any(A)) { const l = [a, b, c].filter(Boolean); if (!l.length) return null; const u = union(l), s = u.width + u.height; if (!best || s < best.s) best = { ...u, s } }
  return best
}
/** İşlevle verilen hedef kendiliğinden görünüme kaymaz: ekranın dışında kalıyorsa sahneyi ona getir */
const shown = (f) => () => { const r = f(), v = document.querySelector(".ty-view"); if (r && v && v.scrollHeight > v.clientHeight && (r.top < 90 || r.top + r.height > innerHeight - 150)) v.scrollTop += r.top + r.height / 2 - innerHeight / 2; return f() }
const live = (phase) => campaigns().find((c) => c.phase === phase)?.id
const TOUR = {
  masa: () => [
    { at: "ad", text: "Adını yaz, masadaki her yüzey birlikte değişir." },
    { at: "paletler", text: "Bir damla seç, renk bütün masaya yayılır." },
    { at: "muhur", text: "Her değişiklik mühürde bir çatlak açar." },
    { at: "muhurle", text: "Mühürle: küre balmumuna iner, yeni hâlin yayına çıkar." },
  ],
  imza: () => [
    { at: "saglik", text: "Yerinden çıkan dilim bozuk; dokun, yerine otursun." },
    { at: "imza", text: "Solu gündüz, sağı gece. Bir satıra dokun, orada düzelt." },
    { at: "tasarimlar", text: "Şeritlerden birini çek, pencereye bırak." },
    { at: "kopyala", text: "Kopyala, posta programına yapıştır." },
  ],
  kartvizit: () => [
    { at: "kart", text: "Kartı tut, ışığın altında çevir." },
    { at: "kart-rafi", text: "Tasarım seç, kart havada yenisine döner." },
    { at: "kart-kalan", text: "Basılı desteden kalan; dokun, ne zaman biter gör." },
    { at: "kart-indir", text: "Baskı dosyası ve rehber kartı burada." },
  ],
  sosyal: () => [
    { at: "yuzeyler", text: "Dört görsel, tek eserden. Birine dokun, yerinde gör." },
    { at: "sanatlar", text: "Sanatı değiştir, dördü birden yenilensin." },
    { at: "zar", text: "Zarı at, aynı sanattan yeni bir eser çıksın." },
    { at: "gorsel-indir", text: "Dördü tek pakette iner." },
  ],
  ekip: () => [
    { at: shown(trio), text: "Renkli kart güncel, gri eski, yırtık eksik." },
    { at: "yayilim", text: "Yokuş, son sürümün ekibe gün gün yayılması." },
    { at: "kure", text: "Küreyi kartlara dokundur; değdiği kişi yayına çıkar." },
    { at: "ekip-muhurle", text: "Hazır olan herkesi tek dokunuşta mühürle." },
  ],
  kampanya: (phone) => {
    const now = live("live"), next = live("planned"), cut = loose()[0], feast = nextHoliday()
    return [
      now && { at: `afis-${now}`, text: phone ? "Boyu yayında kaldığı gün, eni ulaştığı kişi." : "Eni yayında kaldığı gün, boyu ulaştığı kişi." },
      cut && { at: `kopmayan-${cut.id}`, text: "Makas: biten afişi hâlâ taşıyan imzalar." },
      next && { at: `afis-${next}`, text: "Gelecek afişi tut, kaydır; tarihi değişsin." },
      feast && !feast.campaign && { at: "bayram", text: `${feast.days} gün sonra bayram; dokun, afişi yerine asılsın.` },
    ]
  },
  marka: () => [
    { at: "paletler", text: "Bir renge dokun, seçili şirket onu giysin." },
    { at: "isaret", text: "Her işaret bir şirket; tut, başka renge taşı.", round: 99 },
    { at: "perde", text: "Solda yayındaki, sağda yeni hâlin; küreyi çek." },
    { at: "zorunlu", text: "Buradaki alanlar herkesin imzasında zorunlu." },
  ],
}
/** Sayfanın turu; ilk adım açık merceği ve süzgeci kapatır ki anlatılan her şey görünsün */
export const tourOf = (page, phone) => (TOUR[page]?.(phone) ?? []).filter(Boolean).map((s, i) => ({ id: `tur-${page}-${i}`, ...s, ...(i ? null : { before: () => go(page) }) }))
