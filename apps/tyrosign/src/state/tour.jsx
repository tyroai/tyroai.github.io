// "Nasıl okunur?": her sayfa kendini anlatır. Sayfa başına en çok 4 ışık, her biri en çok 12 sözcük. Hedefler `data-light` adları (KONTRAT.md).
import { go } from "@tyro/ui"
import { loose } from "../pages/Campaign.model.js"
import { campaigns, nextHoliday } from "./index.js"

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
    { at: "duzenle", text: "Düzenle: imzada bir yere dokun, orada yaz." },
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
    { at: "ozet", before: () => go("ekip", { gorunum: "kisiler" }), text: "Kimin imzası güncel, kiminki eski; kutuya dokun, yalnız onlar kalsın." },
    { at: () => document.querySelector('.sge [data-light^="kisi-"]')?.getBoundingClientRect() ?? null, text: "Kişiye dokun: imzası, eksiği ve tek düğmesi açılır." },
    { at: "ekip-muhurle", text: "Bilgisi tamam olan herkesi tek dokunuşta güncelle." },
    { at: "gorunum", text: "Aynı ekip: liste, yaka kartları ya da birimler." },
  ],
  kampanya: () => {
    const now = live("live"), next = live("planned"), cut = loose()[0], feast = nextHoliday()
    return [
      now && { at: `afis-${now}`, before: () => go("kampanya", { gorunum: "takvim" }), text: "Çubuk, afişin imzalarda kaldığı günler." },
      cut && { at: `kopmayan-${cut.id}`, text: "Bu afiş bitti ama bazı imzalarda duruyor; buradan yenile." },
      next && { at: `afis-${next}`, text: "Gelecek afişi tut, kaydır; tarihi değişsin." },
      feast && !feast.campaign && feast.days <= 90 && { at: "bayram", text: `${feast.days} gün sonra bayram; dokun, afişi hazırlansın.` },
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
export const tourOf = (page) => (TOUR[page]?.() ?? []).filter(Boolean).map((s, i) => ({ id: `tur-${page}-${i}`, ...s, ...(i || s.before ? null : { before: () => go(page) }) }))
