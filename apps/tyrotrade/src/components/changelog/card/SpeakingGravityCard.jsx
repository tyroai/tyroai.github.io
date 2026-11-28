import { SpeakingCore } from "./SpeakingCore"

/**
 * SES · ÇEKİM (`speakinggravity`) — Ses kartının imleç çekimli hâli
 * (2026-09-11, istek: *"bir tane daha bunun versiyonunu yapalım alternatif,
 * bu sefer orbu cursor gravity li yapalım; kesin gerekirse thinking orbsu
 * kullanalım; ve arkaplan ve kartın rengini seçili renk paletine göre
 * uyarlayalım kesinlikle"*).
 *
 * ⚠️ **`thinking-orbs` KULLANILMADI VE SEBEBİ ÖLÇÜLDÜ.** Sahada bulunan
 * `<ThinkingOrb gravity={{ sprite: macArrow }} />` örneği kurulu sürümde
 * (0.3.1) ÇALIŞMAZ: `ThinkingOrbProps` yalnız `state · size · theme ·
 * speed · paused · style` taşıyor ve "gravity"/"sprite" kelimeleri paketin
 * hiçbir dosyasında geçmiyor — npm'deki en yeni sürüm de 0.3.1. İkinci
 * engel yapısal: `OrbSize` tam olarak `64 | 20` (paket ikisini AYRI tasarım
 * olarak gönderiyor, ölçek çarpanı değil) ve bu kartın küresi 150 birim.
 * Yani paket ne özelliği ne de boyu verebiliyordu.
 *
 * ⚠️ **ÇEKİM "EĞİLME" DEĞİL, KUYU.** Ses kartının `lean` kipinde bütün
 * nokta alanı imlece doğru hafifçe eğilir; burada imlecin çevresinde YEREL
 * bir kuyu var: yakın noktalar imlece koşar, büyür ve parlar, uzaktakiler
 * hiç kımıldamaz. Ayrım bilinçli — iki kart aynı jeste iki farklı cevap
 * vermeseydi ikincisi birincinin kopyası olurdu.
 *
 * ⚠️ **KABUK PALET-BASKIN.** Ses kartı paleti sabit bir gece mavisinin
 * İÇİNE %12 karıştırıyor (o kartın kimliği lacivert). Burada zemin ve
 * mürekkep doğrudan paletin tonundan kuruluyor — istek "kesinlikle" o
 * yöndeydi. Koyuluk yine garanti: gerekçe `SpeakingVariants.css`te.
 */
const GRAVITY_DOT = { prop: "color", mix: 0, target: [0, 0, 0] }

export function SpeakingGravityCard(props) {
  return <SpeakingCore {...props} variant="gravity" orbMode="well" dot={GRAVITY_DOT} />
}
