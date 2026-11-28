// ════════════════════════════════════════════════════════════════════════════
// costLines — maliyet kalemlerinde çakışan kayıtların ayıklanması
// ────────────────────────────────────────────────────────────────────────────
// SOP Faz I madde 3 (mükerrer maliyet kalemi).
//
// Maliyet kalemleri önce ay bazında, sonra uzun bir tarih aralığı için tek satır
// olarak girildi (ör. 01.11.2026 – 30.06.2027). Aynı kalem ve aynı ay için birden
// fazla kayıt oluştu; hem Fiyat Yönetimi'nde mükerrer görünüyor hem de birim
// maliyet iki kez toplanıyordu.
//
// KURAL — "en son girilen veri en güncel veridir":
//   • Kayıtlar AY AY ele alınır. Anahtar: ürün + maliyet grubu (DAP rotası) +
//     maliyet kalemi + ay.
//   • Aynı anahtar için birden fazla kayıt varsa oluşturulma tarihi EN YENİ olan
//     geçerlidir (aktif/pasif ayrımı yapılmaz — en yeni kayıt kararı belirler).
//   • Yeni kaydın kapsamadığı aylarda eski kayıt geçerliliğini korur. Örnek: eski
//     kayıt Kasım–Haziran, yeni kayıt Ocak–Haziran ise Kasım ve Aralık için eski,
//     Ocak–Haziran için yeni kayıt kullanılır.
//   • ERP'deki eski kayıtlar silinmez — burada yalnızca OKUNAN liste süzülür,
//     ERP'ye hiçbir şey yazılmaz.
//
// Süzme sonucu: bir kaydın yalnızca kazandığı aylar kalır. Kayıt tamamen
// kazanıyorsa aynen döner; kısmen kazanıyorsa kazandığı ardışık ay aralıklarına
// göre KIRPILMIŞ kopyalara bölünür (başlangıç/bitiş tarihi daralır); hiç
// kazanmıyorsa düşer. Böylece Fiyat Yönetimi ve fiyat indeksi — ikisi de
// startDate..endDate aralığını aya açıyor — ek bir değişiklik olmadan tek veri
// görür.
//
// Saf fonksiyonlar: Dataverse/env'e bağımlı değil, node ile doğrudan test edilir.
// ════════════════════════════════════════════════════════════════════════════

const MAX_SPAN_MONTHS = 120   // bozuk veriye karşı üst sınır

const ymOf = (d) => {
  const m = /^(\d{4})-(\d{2})/.exec(String(d || ''))
  return m ? `${m[1]}-${m[2]}` : ''
}

const nextYm = (ym) => {
  let y = parseInt(ym.slice(0, 4), 10)
  let m = parseInt(ym.slice(5, 7), 10) + 1
  if (m > 12) { m = 1; y += 1 }
  return `${y}-${String(m).padStart(2, '0')}`
}

const lastDayIso = (ym) => {
  const y = parseInt(ym.slice(0, 4), 10)
  const m = parseInt(ym.slice(5, 7), 10)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${ym}-${String(last).padStart(2, '0')}T00:00:00Z`
}

const norm = (s) => String(s || '').trim().toLocaleLowerCase('tr-TR')

/** Kaydın kapsadığı aylar ('YYYY-MM'), artan sırada. Başlangıcı yoksa boş. */
export function monthsOfLine(line) {
  const startYm = ymOf(line && line.startDate)
  if (!startYm) return []
  const endYm = ymOf(line.endDate) || startYm
  const out = []
  let ym = startYm
  for (let i = 0; ym <= endYm && i < MAX_SPAN_MONTHS; i++) {
    out.push(ym)
    ym = nextYm(ym)
  }
  return out
}

/** ISO tarih-saat → epoch ms; geçersizse -Infinity (en eski sayılır) */
const stamp = (v) => {
  if (!v) return -Infinity
  const t = new Date(v).getTime()
  return Number.isNaN(t) ? -Infinity : t
}

/** a, b'den DAHA YENİ mi? Eşitlikte kimlik sırası belirler (deterministik). */
function isNewer(a, b) {
  const ta = stamp(a.createdAt)
  const tb = stamp(b.createdAt)
  if (ta !== tb) return ta > tb
  return String(a.id) > String(b.id)
}

/**
 * Çakışan kayıtları ayıklar. `createdAt` okunamıyorsa (ERP'de alan yok) kayıtlar
 * aynen döner — hangisinin yeni olduğu bilinmeden süzme yapılmaz.
 *
 * @param {Array<{id:string,itemId:string,costGroup?:string,costType?:string,
 *   startDate?:string|null,endDate?:string|null,createdAt?:string|null}>} lines
 * @returns {{ lines: Array, dropped: number, trimmed: number }}
 *   dropped: tamamen elenen kayıt sayısı, trimmed: aralığı daraltılan kayıt sayısı
 */
export function resolveCostLineOverlaps(lines) {
  const input = Array.isArray(lines) ? lines : []
  if (!input.some((l) => l && l.createdAt)) {
    return { lines: input, dropped: 0, trimmed: 0 }
  }

  // anahtar → ay → kazanan kayıt
  const winners = new Map()
  const monthsByLine = new Map()
  for (const l of input) {
    const months = monthsOfLine(l)
    monthsByLine.set(l, months)
    const base = `${String(l.itemId || '').trim()}||${norm(l.costGroup)}||${norm(l.costType)}`
    for (const ym of months) {
      const k = `${base}||${ym}`
      const cur = winners.get(k)
      if (!cur || isNewer(l, cur)) winners.set(k, l)
    }
  }

  const out = []
  let dropped = 0
  let trimmed = 0
  for (const l of input) {
    const months = monthsByLine.get(l) || []
    if (months.length === 0) { out.push(l); continue }   // tarihsiz kayda dokunma
    const base = `${String(l.itemId || '').trim()}||${norm(l.costGroup)}||${norm(l.costType)}`
    const won = months.filter((ym) => winners.get(`${base}||${ym}`) === l)
    if (won.length === months.length) { out.push(l); continue }
    if (won.length === 0) { dropped++; continue }

    // Kazanılan ayları ardışık aralıklara böl
    const runs = []
    let run = [won[0]]
    for (let i = 1; i < won.length; i++) {
      if (nextYm(won[i - 1]) === won[i]) run.push(won[i])
      else { runs.push(run); run = [won[i]] }
    }
    runs.push(run)

    const firstMonth = months[0]
    const lastMonth = months[months.length - 1]
    runs.forEach((r, i) => {
      const from = r[0]
      const to = r[r.length - 1]
      out.push({
        ...l,
        id: i === 0 ? l.id : `${l.id}~${i}`,
        startDate: from === firstMonth ? l.startDate : `${from}-01T00:00:00Z`,
        endDate: to === lastMonth ? l.endDate : lastDayIso(to),
        // ERP'deki gerçek aralık — ekranda "kırpıldı" bilgisi için
        trimmedFrom: { startDate: l.startDate || null, endDate: l.endDate || null },
      })
    })
    trimmed++
  }
  return { lines: out, dropped, trimmed }
}
