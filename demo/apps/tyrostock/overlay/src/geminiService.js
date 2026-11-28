// Demo: dış yapay zekâ API'si yerine yerel, kurallı yanıt üreticisi.
// Ağ yok, anahtar yok; yanıtlar ekrandaki (filtreli) stok verisinden hesaplanır.

let CTX = null;

// Veri bağlamı: uygulama her soruda çağırır; yapısal veriyi saklar, kısa metin özeti döner
export function buildDataContext(D, DW, fmtTon, fmt, fN, gRows) {
  CTX = { D, DW, fmtTon, fmt, fN, gRows: gRows || [] };
  if (!D || !D.s) return 'Veri yüklenmemiş.';
  return `Toplam stok ${fmtTon(D.s.totalQty)}, değer $${fmt(D.s.totalVal)}, ${D.s.facilityCount} tesis, ort. yaş ${D.s.avgAge} gün.`;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (a, b) => (b > 0 ? (a / b) * 100 : 0);

function products() {
  const m = {};
  for (const r of CTX.gRows) {
    const n = r[3] || 'Bilinmeyen';
    if (!m[n]) m[n] = { n, q: 0, v: 0, td: 0, crit: 0 };
    m[n].q += r[8]; m[n].v += r[8] * r[25]; m[n].td += r[8] * r[27];
    if (r[27] >= 365) m[n].crit += r[8];
  }
  return Object.values(m).map((x) => ({ ...x, a: x.q > 0 ? Math.round(x.td / x.q) : 0 }));
}

function crit() {
  let q180 = 0, q365 = 0, v365 = 0;
  for (const r of CTX.gRows) {
    if (r[27] >= 180) q180 += r[8];
    if (r[27] >= 365) { q365 += r[8]; v365 += r[8] * r[25]; }
  }
  return { q180, q365, v365 };
}

function summary() {
  const { D, fmtTon, fmt } = CTX;
  const s = D.s;
  const c = crit();
  const top = [...D.f].sort((a, b) => b.q - a.q).slice(0, 3);
  return `**Genel stok durumu**

- Toplam stok: **${fmtTon(s.totalQty)}**, değeri **$${fmt(s.totalVal)}**
- ${s.facilityCount} tesis, ${s.whCount} ambar, ${s.prodCount} aktif ürün
- Miktar ağırlıklı ortalama yaş: **${s.avgAge} gün**
- 180 gün üstü stok: **%${pct(c.q180, s.totalQty).toFixed(1)}** (${fmtTon(c.q180)})

En büyük üç tesis: ${top.map((f) => `${f.n} (${fmtTon(f.q)})`).join(', ')}.

Öneri: 180+ gün grubundaki stok, toplamın %${pct(c.q180, s.totalQty).toFixed(0)}'i. Bu oranı çeyrek sonuna kadar %${Math.max(5, Math.round(pct(c.q180, s.totalQty) * 0.7))}'in altına indirmek için en yaşlı tesislerde öncelikli satış planı öneririm.`;
}

function oldestFacility() {
  const { D, fmtTon, fmt } = CTX;
  const big = D.f.filter((f) => f.q > 0).sort((a, b) => b.a - a.a);
  if (big.length === 0) return 'Seçili filtrede tesis bulunamadı.';
  const w = big[0];
  const rows = CTX.gRows.filter((r) => r[9] === w.id);
  const pm = {};
  rows.forEach((r) => { const n = r[3]; if (!pm[n]) pm[n] = { n, q: 0, td: 0 }; pm[n].q += r[8]; pm[n].td += r[8] * r[27]; });
  const prods = Object.values(pm).map((p) => ({ ...p, a: Math.round(p.td / p.q) })).sort((a, b) => b.a - a.a).slice(0, 3);
  const best = big[big.length - 1];
  return `**En yaşlı tesis: ${w.n}**

- Ortalama yaş: **${w.a} gün** (en genç tesis ${best.n}: ${best.a} gün)
- Stok: **${fmtTon(w.q)}**, değeri $${fmt(w.v)}
- ${w.wc} ambar, ${w.pc} ürün

Yaşı en yüksek kalemler:
${prods.map((p) => `- ${p.n}: ${p.a} gün, ${fmtTon(p.q)}`).join('\n')}

Öneri: Bu tesisteki ilk iki kalem için fiyat revizyonu ve bölge müşterilerine öncelikli teklif; kalan stok için genç tesislere transfer yerine yerinde eritme daha ekonomik görünüyor.`;
}

function actions() {
  const { D, fmtTon, fmt } = CTX;
  const c = crit();
  const list = products().filter((p) => p.crit > 0).sort((a, b) => b.crit - a.crit).slice(0, 4);
  return `**Kritik stok için aksiyon önerileri**

- 365+ gün stok: **${fmtTon(c.q365)}** (değeri **$${fmt(c.v365)}**, toplamın %${pct(c.q365, D.s.totalQty).toFixed(1)}'i)
- 180+ gün stok: ${fmtTon(c.q180)}

Önceliklendirme:
${list.map((p, i) => `- ${i + 1}. ${p.n}: ${fmtTon(p.crit)} kritik, ort. ${p.a} gün`).join('\n')}

Önerilen adımlar:
- İlk iki kalem için 2 hafta içinde indirimli toplu satış teklifi
- Kalite kontrol: 365+ gün partilerde nem ve böcek analizi
- Trader bazında haftalık eritme hedefi ve takibi
- Yeni alımlarda bu kalemler için FIFO çıkış kuralının sıkılaştırılması`;
}

function countries() {
  const { DW, fmtTon, fmt } = CTX;
  const cs = [...(DW?.countries || [])].sort((a, b) => b.q - a.q);
  const tot = cs.reduce((s, c) => s + c.q, 0);
  return `**Ülke bazlı stok dağılımı**

${cs.map((c) => `- ${c.n}: **${fmtTon(c.q)}** (%${pct(c.q, tot).toFixed(1)}), $${fmt(c.v)}, ${c.fc} tesis, ort. ${c.a} gün`).join('\n')}

Yorum: Stoğun ağırlığı ${cs[0]?.n || '-'} tarafında. Yaş ortalaması en yüksek ülke ${[...cs].sort((a, b) => b.a - a.a)[0]?.n || '-'}; liman stoklarının devir hızı yakından izlenmeli.`;
}

function topProducts() {
  const { fmtTon, fmt } = CTX;
  const ps = products().sort((a, b) => b.q - a.q).slice(0, 6);
  return `**Stokta en çok bulunan ürünler**

${ps.map((p, i) => `- ${i + 1}. ${p.n}: **${fmtTon(p.q)}**, $${fmt(p.v)}, ort. ${p.a} gün`).join('\n')}

Not: Hububat kalemleri hacimde öne çıkıyor; değer tarafında bakliyat (nohut, mercimek) daha ağırlıklı.`;
}

function cities() {
  const { D, fmtTon } = CTX;
  const cs = [...D.ct].filter((c) => c.n !== 'Yurtdışı').sort((a, b) => b.q - a.q).slice(0, 6);
  return `**Türkiye şehir dağılımı**

${cs.map((c) => `- ${c.n}: **${fmtTon(c.q)}**, ${c.fc} tesis, ort. ${c.a} gün`).join('\n')}`;
}

// Soruya göre yanıt seç
export async function askGemini(_apiKey, messages) {
  await wait(700 + Math.random() * 600);
  if (!CTX || !CTX.D || !CTX.D.s || CTX.D.s.totalQty === 0) return 'Seçili filtrede stok verisi yok. Filtreyi genişletip tekrar sorabilirsiniz.';
  const q = String(messages[messages.length - 1]?.text || '').toLocaleLowerCase('tr-TR');
  if (/kritik|aksiyon|öneri|eritme|risk/.test(q)) return actions();
  if (/yaşlı|en eski|tesis/.test(q)) return oldestFacility();
  if (/ülke|dünya|yurtdışı|global/.test(q)) return countries();
  if (/şehir|türkiye|il\b/.test(q)) return cities();
  if (/ürün|kalem|madde/.test(q)) return topProducts();
  return summary();
}

export async function testGeminiKey() {
  return { ok: true };
}
