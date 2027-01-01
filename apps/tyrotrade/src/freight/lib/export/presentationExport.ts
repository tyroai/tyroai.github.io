import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import { formatDate } from "@/freight/lib/format";
import type { PnlCategoryNode, PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import { variancePctOf } from "@/freight/lib/selectors/fixedCostsPnl";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { groupByParent } from "@/freight/data/costCenterGroups";
import type { GuardedBrand } from "@/freight/lib/export/brandInk";
import { ORB_FAVICON, ORB_SYMBOL, WORD_SVG } from "@/freight/lib/export/tyroExportBrand";


export interface PresentationMeta {
  rawFrom: string;
  rawTo: string;
  companies: number;
  categories: number;
  centerTotal: number;
  scopedCenters: string[] | null;
  query: string;
  scopeLabel: string;
  showEmptyCenters: boolean;
  fetchedAt: number | null;
  preparedBy: string;
}

export interface PresentationInput {
  summary: PnlSummary;
  from: string;
  to: string;
  brand: GuardedBrand;
  singleMonth?: boolean;
  locale: string;
  t: (k: string, vars?: Record<string, string | number>) => string;
  nextSummary?: PnlSummary | null;
  forecastMonth?: string;
  meta: PresentationMeta;
}


export const esc = (s: string): string =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const MAX_TX_LINES = 100;

const clamp = (x: number): string => Math.max(0, Math.min(100, x)).toFixed(1);


function makeMoney(locale: string) {
  const loc = locale === "tr" ? "tr-TR" : "en-US";
  const fmt = new Intl.NumberFormat(loc, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const num = new Intl.NumberFormat(loc);
  const moneyHtml = (v: number): string => {
    const n = Math.round(v);
    const neg = n < 0;
    const inner = fmt
      .formatToParts(Math.abs(n))
      .filter((p) => p.type !== "currency" && !(p.type === "literal" && p.value.trim() === ""))
      .map((p) => esc(p.value))
      .join("");
    const g = neg ? "" : " gh";
    return `<span class="pr${g}">(</span>${inner}<span class="pr${g}">)</span>`;
  };
  const moneyText = (v: number): string => {
    const n = Math.round(v);
    return n < 0 ? `(${fmt.format(Math.abs(n))})` : fmt.format(n);
  };
  const pctHtml = (v: number | null): string => {
    if (v === null) return `<span class="dash">—</span>`;
    const n = Math.round(v);
    const g = n < 0 ? "" : " gh";
    return `<span class="pr${g}">(</span>${esc(String(Math.abs(n)))}<span class="u">%</span><span class="pr${g}">)</span>`;
  };
  return { fmt, num, moneyHtml, moneyText, pctHtml };
}

export function stamp(d: Date, locale: string): string {
  const time = new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  return `${formatDate(d.toISOString().slice(0, 10))} · ${time}`;
}

export const p2 = (n: number): string => String(n).padStart(2, "0");

export function presentationSpanLabel(
  from: string,
  to: string,
  locale: string,
  t: (k: string, vars?: Record<string, string | number>) => string,
  nextMonth?: string,
): string {
  const mon = (iso: string) => {
    const [y, m] = iso.split("-");
    const d = new Date(Number(y), Number(m) - 1, 1);
    const name = new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
      month: "short",
    }).format(d);
    return `${name.charAt(0).toLocaleUpperCase(locale)}${name.slice(1)} ${y.slice(2)}`;
  };
  const tick = (label: string) => label.replace(" ", "'");
  const a = mon(from);
  const b = mon(to);
  if (!nextMonth) return a === b ? a : `${a} - ${b}`;
  return t("fc.pres.fileNameSpan", {
    actual: a === b ? tick(b) : `${tick(a)} - ${tick(b)}`,
    forecast: tick(mon(nextMonth)),
  });
}

export function presentationFileName(
  from: string,
  to: string,
  locale: string,
  t: (k: string, vars?: Record<string, string | number>) => string,
  nextMonth?: string,
): string {
  return `${t("fc.pres.fileNameOrg")} ${presentationSpanLabel(from, to, locale, t, nextMonth)} ${t("fc.pres.fileName")}`
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}



export function documentCss(b: GuardedBrand): string {
  return `
:root{
  --brand:${b.brand}; --brand-2:${b.brand2}; --brand-ink:${b.brandInk}; --band-1:${b.band1};
  --lg1:${b.logo[0]}; --lg2:${b.logo[1]}; --lg3:${b.logo[2]}; --lg4:${b.logo[3]}; --lg5:${b.logo[4]};
  /* Mürekkep rampası — KAPALI LİSTE, beş adım, beyaz üstünde hesaplanmış. */
  --ink:#0B1220; --ink-2:#414651; --ink-3:#797D84; --ink-4:#91949B; --ink-5:#C9CBCE;
  /* İki çizgi ağırlığı, iki tane. */
  --rule:#E2E3E4; --rule-2:#C9CBCE;
  --plane-0:#FDFDFD; --plane-1:#F5F6F6; --plane-2:#EDEEEF;
  --paper:#FFFFFF; --ground:#E9ECF1;
  /* Marka dışında belgedeki TEK renk — ve yalnız farkta. */
  --pos:#0B6B3D; --neg:#A2231D;
  --meter:#91949B; --meter-track:#EDEEEF;
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px; --s8:64px;
  --sans:ui-sans-serif,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--ground);color:var(--ink);font:400 14px/1.5 var(--sans);
  font-variant-numeric:tabular-nums lining-nums;font-feature-settings:"tnum" 1,"lnum" 1;
  -webkit-font-smoothing:antialiased}
.doc{max-width:1120px;margin:0 auto;padding:0 0 var(--s8)}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.u{color:var(--ink-4);font-size:.82em}
.pr{font-size:1em}
.gh{visibility:hidden}
.dash{color:var(--ink-4)}

/* ── Kapak ── */
.masthead{background:var(--paper)}
.topRule{height:5px;background:linear-gradient(90deg,var(--band-1) 0%,var(--brand-2) 100%);
  -webkit-print-color-adjust:exact;print-color-adjust:exact}
.mast{padding:var(--s6) var(--s7) var(--s7)}
.brandbar{display:flex;align-items:center;gap:var(--s3);margin-bottom:var(--s7);flex-wrap:wrap}
.logo{width:34px;height:34px;display:block;flex:none}
.wordmark{font-size:19px;font-weight:600;letter-spacing:-.02em;line-height:1;color:var(--ink)}
.wordmark svg{height:1.4em;width:auto;display:block;margin-bottom:.25em}
.vrule{width:1px;height:16px;background:var(--rule-2);flex:none}
.tagline{font-size:11.5px;line-height:1.3;color:var(--ink-3)}
.org{margin:0 0 var(--s3);font-size:10.5px;font-weight:700;letter-spacing:.16em;
  text-transform:uppercase;color:var(--brand)}
.title{margin:0;font-size:44px;line-height:1.05;font-weight:600;letter-spacing:-.025em;
  color:var(--ink);max-width:22ch}
.subtitle{margin:var(--s3) 0 0;font-size:17px;line-height:1.4;color:var(--ink-2);max-width:54ch}
.lede{margin:var(--s4) 0 0;font-size:13.5px;line-height:1.65;color:var(--ink-3);max-width:66ch}
.eyebrow{margin:0 0 var(--s1);font-size:9.5px;font-weight:700;letter-spacing:.14em;
  text-transform:uppercase;color:var(--ink-3);line-height:1.3}
.paramsHd{margin-top:var(--s7)} .contentsHd{margin-top:var(--s6)}
.classif{margin:var(--s6) 0 0;text-align:right;font-size:9.5px;font-weight:700;
  letter-spacing:.14em;text-transform:uppercase;color:var(--ink-4)}

/* ── Parametreler ── */
.params{display:grid;grid-template-columns:repeat(4,1fr);margin:0;border-top:1px solid var(--rule-2)}
.params>div{padding:var(--s4) var(--s5) var(--s4) 0;border-bottom:1px solid var(--rule);min-width:0}
.params dt{margin:0 0 5px;font-size:9.5px;font-weight:700;letter-spacing:.13em;
  text-transform:uppercase;color:var(--ink-3)}
.params dd{margin:0;font-size:13px;font-weight:500;line-height:1.35;color:var(--ink);
  overflow-wrap:anywhere}
.params dd small{display:block;margin-top:3px;font-size:11px;font-weight:400;line-height:1.4;
  color:var(--ink-3)}
.params .w2{grid-column:span 2} .params .w4{grid-column:1/-1}
/* Vurgulu satır RENK taşımaz, 2px mürekkep çizgi taşır: renk sözlüğü kapalı. */
.params .flag{border-left:2px solid var(--ink);padding-left:var(--s3)}

/* ── İçindekiler ── */
/* ⚠️ IZGARA, çok-sütun akışı DEĞİL (2026-09-03, istek üzerine).
   Çok sütunlu CSS akışı satırları SÜTUN SÜTUN dolduruyor ama göz soldan
   sağa okuyor: liste 01,02,03 | 04,07,11,12 | 05,06,08… diye görünüyor
   ve sıralama kırık sanılıyordu. Üstelik üst merkez grupları tek li
   olduğu için sütun boyları hiç eşitlenmiyordu.
   Izgarada akış SATIR SATIR: numara sırası neyse ekranda da o, ve her
   hücre aynı yükseklikte hizalanıyor. Grup satırı tüm satırı kaplar
   (grid-column:1/-1), yoksa başlığı bir hücreye sıkışıp altındaki
   merkezlerden kopardı. */
.contents ol{list-style:none;margin:0;padding:0;display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--s6)}
.contents li.grp{grid-column:1/-1}
.contents li{break-inside:avoid;-webkit-column-break-inside:avoid;border-bottom:1px solid var(--rule)}
.contents a{display:flex;align-items:baseline;gap:var(--s3);padding:7px 0;min-width:0;
  color:var(--ink-2);text-decoration:none;font-size:12px;font-weight:500}
.contents a:hover{color:var(--ink)}
.contents .no{flex:none;color:var(--brand);font-weight:600}
.contents .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Grup sayacı: adın hemen yanında, bir kademe soluk — kaç merkezi
   topladığını söyler, numarayı gölgelemez. */
.contents .grpn{margin-left:6px;font-weight:500;color:var(--ink-4)}
/* Ust merkez: baslik + kendi merkezleri TEK li icinde (bkz. contents
   uretimi). Baslik bir bolum degil, o yuzden bagi ve numarasi yok;
   tiklanabilir gorunmemesi icin anchor degil span. */
.contents li.grp{border-bottom:0}
.contents .gh{display:flex;align-items:baseline;gap:var(--s3);padding:7px 0;min-width:0;
  border-bottom:1px solid var(--rule);font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:var(--ink-2)}
.contents .gh .no{visibility:hidden}
.contents .gh .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.contents ol.sub{list-style:none;margin:0;padding:0;columns:auto}
.contents ol.sub li:last-child{border-bottom:0}
.contents ol.sub .nm{padding-left:var(--s3)}
.contents ol.sub .nm::before{content:"—";margin-right:6px;color:var(--ink-4,var(--ink-3))}

/* ── Sayfa ── */
.sheet{background:var(--paper);padding:var(--s6) var(--s7);margin-top:14px}
.sheet__head{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--s4);
  padding-bottom:var(--s4);border-bottom:2px solid var(--ink);margin-bottom:var(--s5)}
.sheet__id{display:flex;align-items:baseline;gap:var(--s4);min-width:0}
.sheet__no{flex:none;min-width:44px;font-size:26px;line-height:1;font-weight:600;
  letter-spacing:-.02em;color:var(--brand)}
.sheet h2{margin:0;font-size:22px;line-height:1.2;font-weight:600;letter-spacing:-.015em;
  color:var(--ink);overflow-wrap:anywhere}
.verdict{margin:5px 0 0;font-size:13.5px;line-height:1.4;color:var(--ink-2);font-weight:500}
.verdict.pos{color:var(--pos)} .verdict.neg{color:var(--neg)}
.backtop{flex:none;font-size:11px;color:var(--ink-3);text-decoration:none;
  border-bottom:1px solid var(--rule)}
.backtop:hover{color:var(--ink);border-bottom-color:var(--ink-2)}

/* ── Gösterge bandı ── */
.takeaway{margin:0 0 var(--s4);font-size:15px;line-height:1.35;font-weight:600;
  letter-spacing:-.008em;color:var(--ink);max-width:72ch}
.figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));
  border-top:1px solid var(--rule-2);border-bottom:1px solid var(--rule);margin:0 0 var(--s6)}
.fig{padding:var(--s5);border-left:1px solid var(--rule);min-width:0}
.fig:first-child{border-left:0;padding-left:0}
.fig__l{margin:0 0 var(--s2);font-size:9.5px;font-weight:700;letter-spacing:.13em;
  text-transform:uppercase;color:var(--ink-3);line-height:1.3;min-height:25px}
.fig__v{margin:0;font-size:27px;line-height:1.1;font-weight:600;letter-spacing:-.02em;
  color:var(--ink);white-space:nowrap}
.fig--pos .fig__v{color:var(--pos)} .fig--neg .fig__v{color:var(--neg)}
.fig__g{font-size:.62em;margin-right:.24em;vertical-align:.10em}
.fig__c{margin:var(--s2) 0 0;font-size:11px;line-height:1.4;color:var(--ink-3);overflow-wrap:anywhere}
/* Ölçer bir MİKTAR gösterir, bir YARGI değil: nötr mürekkep, asla pos/neg. */
.meter{margin-top:10px;height:3px;background:var(--meter-track);
  -webkit-print-color-adjust:exact;print-color-adjust:exact}
.meter>span{display:block;height:100%;background:var(--meter);
  -webkit-print-color-adjust:exact;print-color-adjust:exact}

/* ── Tablolar ── */
.tblwrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
.tblwrap:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:720px}
.tbl--center{min-width:560px}
.tbl th{padding:0 var(--s4) 9px;text-align:right;vertical-align:bottom;font-size:9.5px;
  font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3);
  border-bottom:1.5px solid var(--ink);white-space:nowrap}
.tbl td{padding:9px var(--s4);text-align:right;border-bottom:1px solid var(--rule);
  white-space:nowrap;color:var(--ink)}
.tbl .fn{font-size:.8em;font-weight:400;margin-left:2px}
.tbl .idx{width:42px;padding-left:0;padding-right:var(--s2);text-align:right;color:var(--ink-3);
  font-weight:500;font-size:11px}
.tbl th.name,.tbl td.name{text-align:left;padding:9px var(--s4) 9px 0}
.tbl td.name,.tbl tbody th.name{white-space:normal;font-weight:500;color:var(--ink-2);
  font-size:12.5px;letter-spacing:0;text-transform:none;border-bottom:1px solid var(--rule)}
.tbl thead th.name{font-size:9.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;
  color:var(--ink-3);border-bottom:1.5px solid var(--ink)}
.tbl th.name a,.tbl td.name a{color:inherit;text-decoration:none;border-bottom:1px solid var(--rule-2)}
.tbl th.name a:hover,.tbl td.name a:hover{color:var(--ink);border-bottom-color:var(--ink)}
/* Tek dikey çizgi: solunda OLGU, sağında YARGI. */
.tbl .rule{border-left:1px solid var(--rule)}
.tbl tbody tr:last-child td,.tbl tbody tr:last-child th{border-bottom:1px solid var(--rule-2)}
.tbl tfoot td,.tbl tfoot th{padding-top:11px;padding-bottom:11px;border-top:0;
  border-bottom:3px double var(--ink-2);font-weight:600;font-size:14.5px;color:var(--ink)}
.tbl tfoot th.name{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;
  color:var(--ink)}
.tbl .pos{color:var(--pos)} .tbl .neg{color:var(--neg)}
/* ── Üst merkez (REGIONAL DESKS) ve alt merkezleri ──────────────────────────
   Kademeyi YENİ RENK değil ağırlık, harf aralığı ve girinti anlatır —
   belgenin geri kalanı da böyle. Grup satırı üstüne ince bir çizgi alır
   ki listede nerede başladığı bakışta görünsün; çocuklarının adı içeri
   girer ve bir tire ile bağlanır. Yazdırmada grup başlığı tek başına
   sayfa sonunda kalmasın diye çocuklarıyla birlikte tutulur. */
.tbl--summary tbody tr.grp>*{border-top:1px solid var(--rule-2);padding-top:11px}
.tbl--summary tbody tr.grp th.name{font-weight:700;letter-spacing:.08em;text-transform:uppercase;
  color:var(--ink)}
.tbl--summary tbody tr.grp td{font-weight:600;color:var(--ink)}
.tbl--summary tbody tr.grp th.name .cnt{display:inline-block;margin-left:7px;padding:1px 5px;
  border:1px solid var(--rule-2);border-radius:8px;font-size:9px;font-weight:600;
  letter-spacing:.04em;color:var(--ink-3);vertical-align:1px}
.tbl--summary tbody tr.sub th.name{padding-left:var(--s5)}
.tbl--summary tbody tr.sub th.name::before{content:"—";margin-right:7px;color:var(--ink-3)}

/* -- Kategorinin altindaki acilir fis detayi ---------------------------
   Detay satiri tablonun ICINDE, kategorinin hemen altinda. Hucre
   dolgusu sifirlanir ki acilir blok kategori etiketiyle hizalansin;
   kapaliyken satir neredeyse gorunmez kalsin diye ust cizgisi yok. */
tr.txr>td{padding:0;border-bottom:1px solid var(--rule)}
tr.txr details[open]>summary{margin-bottom:2px}
details.drill{margin:0}
/* İMZA EKRANIN İMZASI. Ekrandaki ağaçta (PnlGroupTable) bir kademeyi
   chevron açıyor: kapalıyken -90 derece, açıkken 0. Belge de aynı şekli
   konuşuyor — metinsel bir artı/eksi işareti, ekranda hiçbir yerde
   olmayan ikinci bir dil kurmuştu.
   Hizalama baseline DEĞİL center: 12px chevron ile 9.5px kaş metnini
   taban çizgisinden hizalamak kaşı gereksiz uzatıyordu. */
details.drill>summary{list-style:none;cursor:pointer;display:flex;align-items:center;
  gap:var(--s2);padding:5px 6px 6px;margin:0 -6px;border-radius:4px;
  font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;
  font-weight:700;color:var(--ink-3);transition:background-color .12s,color .12s}
details.drill>summary::-webkit-details-marker{display:none}
/* TEK ŞEKİL, İKİ AÇI: ikinci bir glif basılmaz, chevron döner. */
.drill__i{flex:none;display:block;width:11px;height:11px;color:var(--ink-4);
  transform:rotate(-90deg);transition:transform .15s}
details.drill[open]>summary .drill__i{transform:rotate(0deg)}
details.drill>summary:hover{color:var(--ink);background:var(--plane-1)}
details.drill>summary:hover .drill__i{color:var(--ink-2)}
details.drill[open]>summary .drill__t{color:var(--ink-2)}
details.drill>summary:focus-visible{background:var(--plane-1);color:var(--ink);
  outline:1.5px solid var(--brand);outline-offset:-2px}
/* Sayaç, özet tablosunun kendi hapının aynısı: belgede zaten bir
   "kaç tane" idiyomu var, ikincisi icat edilmiyor. */
.drill__n{flex:none;padding:1px 6px;border:1px solid var(--rule-2);border-radius:8px;
  font-size:9px;line-height:1.4;font-weight:600;letter-spacing:.04em;text-transform:none;
  color:var(--ink-3)}
.tbl--tx{font-size:10.5px;margin:0 0 var(--s3)}
.tbl--tx th{padding:0 var(--s3) 6px;font-size:8.5px}
.tbl--tx td{padding:5px var(--s3);border-bottom:1px solid var(--rule)}
.tbl--tx tbody tr:last-child td{border-bottom:0}
/* Hizalama KOLON KONUMUNDAN gelir, hucre sinifindan degil: bu tablo
   belgenin en kalabalik yeri ve her sinif adi hareket basina tekrar
   ederdi. 1-2 tarih/fis (sola, nowrap), 3-5 metin (sola, tasarsa ...),
   6 tutar (saga, varsayilan). */
.tbl--tx th:nth-child(-n+2),.tbl--tx td:nth-child(-n+2){text-align:left;white-space:nowrap;
  color:var(--ink-3)}
.tbl--tx th:nth-child(n+3):nth-child(-n+5),.tbl--tx td:nth-child(n+3):nth-child(-n+5){
  text-align:left;padding-left:0;padding-right:var(--s3);font-weight:400;color:var(--ink-2)}
/* Uzun metin satiri sismesin: belge sabit genislikte ve tasan bir hucre
   tabloyu yatay kaydirma kuyusuna sokardi. */
.tbl--tx td:nth-child(n+3):nth-child(-n+5){max-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
/* ── TUTARA GÖRE SIRALAMA — BETİKSİZ ────────────────────────────────
   Kuyu İKİ gövde taşır (azalan ve artan) ve tutar başlığı bir etikettir:
   tıklamak gizli onay kutusunu çevirir, CSS de görünen
   gövdeyi değiştirir. JavaScript YOK — belgenin sözleşmesi bozulmadı ve
   betiği çalıştırmayan bir görüntüleyicide sıra en azından varsayılan
   (azalan) hâliyle doğru kalır, boş bir düğme kalmaz.

   ⚠️ Onay kutusu tablonun KARDEŞİ olmak zorunda (kardeş seçicisi yalnız
   ileriye çalışıyor) ve tablonun İÇİNE konamaz — input geçerli bir tablo
   çocuğu değil. Bu yüzden details içinde, tablodan ÖNCE duruyor.
   Görsel olarak gizli ama ODAKLANABİLİR bırakıldı (display:none klavye
   erişimini de öldürürdü); label ile eşleştiği için Space ile de
   çevriliyor.

   ⚠️ BU YORUM ŞABLON LİTERALİNİN İÇİNDE: ters tırnak YAZILMAZ, dizeyi
   bitirir ve TS1005 verir (CLAUDE.md'de kayıtlı, üçüncü kez düşüldü). */
.sortbox{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;
  clip:rect(0 0 0 0);white-space:nowrap;border:0}
.tbl--tx tbody.asc{display:none}
.sortbox:checked ~ .tbl--tx tbody.desc{display:none}
.sortbox:checked ~ .tbl--tx tbody.asc{display:table-row-group}
/* ⚠️ HÜCRENİN DOLGUSU ETİKETE TAŞINIR — dolgu EKLENMEZ.
   Etiket display:inline ve 10px yüksekliğindeydi: tıklama hedefi çıplak
   metindi ve hücrenin imleci auto dönüyordu. Bildirilen "el imleci
   çıkmıyor" hatası tam olarak buydu (ölçüldü: 53x10 px). Dolgu etikete
   geçince etiket hücrenin tamamını kaplar; hedef de, hover zemini de,
   imleç de hücre kadar olur.
   ⚠️ Bu yüzden BASKI BLOĞUNDA da dolgu etikete verilir: th.sortthin
   padding:0ı (0,2,1) baskıdaki .tbl th{padding} kuralını (0,1,1)
   özgüllükte geçiyor, yani orada hücreye dolgu yazmak hiçbir şey yapmaz. */
.tbl--tx th.sortth{padding:0;cursor:pointer}
.sortlab{display:flex;align-items:center;justify-content:flex-end;gap:5px;
  padding:0 var(--s3) 6px;cursor:pointer;user-select:none;-webkit-user-select:none;
  border-radius:4px;transition:background-color .12s,color .12s}
/* Chevron SOLDA: sağa yaslı bir kolonda rakam kenarını bozmasın —
   ekrandaki flex-row-reverse kuralının sonucu da aynı. */
.sortlab .chev{flex:none;display:block;width:9px;height:9px;color:var(--ink-4);
  transition:transform .15s,color .12s}
.sortbox:checked ~ .tbl--tx .sortlab .chev{transform:rotate(180deg)}
.sortlab:hover{background:var(--plane-1);color:var(--ink)}
.sortlab:hover .chev{color:var(--brand)}
/* ⚠️ HALKA YALNIZ KLAVYEDE ve İÇERİDE. Eskisi 2px kalınlıkta ve hücrenin
   2px DIŞINDAydı: komşu başlığa ve tablonun mürekkep çizgisine değen sert
   bir dikdörtgen bırakıyordu. Artık düzlem zemini + 1.5px içeri halka,
   yani odak bir kaza değil bir durum gibi okunuyor. */
.sortbox:focus-visible ~ .tbl--tx .sortlab{background:var(--plane-1);color:var(--ink);
  outline:1.5px solid var(--brand);outline-offset:-2px}
.sortbox:focus-visible ~ .tbl--tx .sortlab .chev{color:var(--brand)}
/* ── ANA SATIRDAKİ AÇ/KAPA OKU ──────────────────────────────────────
   Detayın kaşı artık AYRI BİR SATIR değil: ok, ana satırın adının
   sağında duruyor (istek üzerine, 2026-09-04). Ayrı kaş satırı tabloyu
   ikiye böler gibi okunuyordu ve "hangi satırın detayı" sorusunu
   satırın kendisinden okumak mümkün değildi.

   BETİKSİZ: gizli bir onay kutusu + etiket; detay satırını CSS gösterir.
   ⚠️ Seçici DOĞRUDAN ÇOCUK yolunu kullanır (tr > * > .expbox:checked):
   detay satırının içinde İÇ İÇE tablolar var ve serbest bir torun
   araması, dıştaki satırı da eşleştirip yanlış satırı açardı.
   ⚠️ @supports: :has desteklemeyen bir görüntüleyicide detay satırları
   GİZLENMEZ — açık gelirler. Kapanamayan bir detay, hiç açılamayan
   detaydan iyidir. */
.expbox{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;
  clip:rect(0 0 0 0);white-space:nowrap;border:0}
/* Ad + ok TEK satır kutusu: hiza flex'ten gelir, vertical-align sihirli
   sayısından değil (o sayı yazı tipi metriklerine göre kayıyor ve ok
   metnin altında kalıyordu). Hedef adın TAMAMI — ok yalnız "detayı var"
   işaretidir. */
.exp{display:inline-flex;align-items:center;gap:7px;border-radius:5px;
  margin:-2px -5px;padding:2px 5px;cursor:pointer;
  transition:background-color .12s,color .12s}
.exp:hover{background:var(--plane-1)}
.exp:hover .expn{color:var(--ink)}
.exp:hover .chev{color:var(--brand)}
.exp .chev{display:block;width:10px;height:10px;flex:none;color:var(--ink-4);
  transform:rotate(-90deg);transition:transform .15s}
.expbox:checked ~ .exp .chev{transform:rotate(0deg)}
.expbox:focus-visible ~ .exp{outline:1.5px solid var(--brand);outline-offset:-1px;
  background:var(--plane-1)}
.expbox:focus-visible ~ .exp .chev{color:var(--brand)}
tr.det>td{padding:0 0 var(--s3);border-bottom:1px solid var(--rule)}
@supports selector(:has(*)){
  tr.det{display:none}
  tr:has(> * > .expbox:checked)+tr.det{display:table-row}
}
.drill__more{margin:0 0 var(--s3);font-size:10px;color:var(--ink-3)}
/* Öngörü detayında İKİ kuyu alt alta (planlanan + gerçekleşen); hangisinin
   hangisi olduğunu bu kaş söyler. caption kullanılamazdı: caption-side bottom,
   yani etiket tablonun ALTINA düşer ve ikinci tablonun başlığı gibi okunurdu.
   ⚠️ Bu blok bir ŞABLON LİTERALİ: yorumlara TERS TIRNAK YAZILMAZ (CLAUDE.md
   — bu tuzağa beşinci düşüş). */
.drill__lab{margin:0 0 4px;font-size:9.5px;letter-spacing:.09em;text-transform:uppercase;
  font-weight:600;color:var(--ink-3)}
.drill__lab+table{margin-bottom:var(--s3)}
caption{caption-side:bottom;text-align:left;padding-top:10px;font-size:10.5px;line-height:1.5;
  color:var(--ink-3)}
.fnote{margin:6px 0 0;font-size:10.5px;line-height:1.5;color:var(--ink-3)}
.controw{display:none}
.nodata{margin:0;padding:var(--s4) 0 var(--s4) var(--s4);border-left:2px solid var(--rule-2);
  font-size:12.5px;line-height:1.6;color:var(--ink-3);max-width:66ch}

/* ── Sayfa üstü (yalnız baskıda) ── */
.runhead{display:none}

/* ── Künye ── */
.colophon{margin-top:14px;background:var(--paper);padding:var(--s6) var(--s7);
  border-top:3px solid var(--ink);display:grid;grid-template-columns:1fr auto;gap:var(--s6);
  align-items:start}
.cnote{margin:var(--s3) 0 0;font-size:10.5px;line-height:1.6;color:var(--ink-3);max-width:78ch}
.legend{margin:0;display:flex;flex-wrap:wrap;gap:var(--s4);font-size:10.5px;color:var(--ink-3)}
.legend span{display:inline-flex;align-items:center;gap:6px}
.sw{width:9px;height:9px;border-radius:2px;display:inline-block;
  -webkit-print-color-adjust:exact;print-color-adjust:exact}
.sw.p{background:var(--pos)} .sw.n{background:var(--neg)}
.colophon__sig{text-align:right}
/* Marka + ad tek satır. Sağa yaslı künyede 'justify-content:flex-end'
   ikisini bir arada tutar; telefonda blok sola dönünce 'flex-start'. */
.colophon__brand{margin:0 0 6px;display:flex;align-items:center;gap:7px;justify-content:flex-end}
.colophon__sig .mark{width:18px;height:18px;color:var(--brand);flex:none}
.colophon__sig .wordmark{font-size:15px;line-height:1}
.colophon__sig p{margin:0;font-size:10.5px;line-height:1.6;color:var(--ink-3)}

@media (max-width:720px){
  .mast{padding:var(--s5) var(--s4) var(--s6)}
  .title{font-size:29px} .subtitle{font-size:15px} .lede{font-size:13px}
  .params{grid-template-columns:1fr}
  .params>div{padding:var(--s3) 0}
  .params .w2,.params .w4{grid-column:auto}
  .contents ol{grid-template-columns:minmax(0,1fr)}
  .brandbar{gap:var(--s2)} .tagline{flex-basis:100%}
  .classif{text-align:left}
  .sheet{padding:var(--s5) var(--s4)}
  .figs{grid-template-columns:repeat(2,1fr)}
  .fig{padding:var(--s4)}
  .fig:nth-child(odd){border-left:0;padding-left:0}
  .fig:nth-child(n+3){border-top:1px solid var(--rule)}
  .fig__v{font-size:22px} .fig__l{min-height:0}
  .tbl{font-size:12px;min-width:640px}
  .tbl--center{min-width:480px}
  .tbl th,.tbl td{padding:8px 10px}
  .tbl .idx{width:34px}
  .colophon{grid-template-columns:1fr;padding:var(--s5) var(--s4)}
  .colophon__sig{text-align:left}
  .colophon__brand{justify-content:flex-start}
}

@page{size:A4 landscape;margin:12mm 14mm}
@media print{
  body{background:#fff}
  .doc{max-width:none;padding:0}
  .backtop{display:none!important}
  .masthead{break-after:page}
  .mast{padding:0}
  .topRule{height:4px}
  .title{font-size:32px}
  .lede{font-size:12px;margin-top:var(--s3)}
  .paramsHd{margin-top:var(--s5)}
  .params{grid-template-columns:repeat(5,1fr)}
  .params>div{padding:var(--s3) var(--s4) var(--s3) 0}
  .contentsHd{margin-top:var(--s5)}
  .contents ol{grid-template-columns:repeat(3,minmax(0,1fr));column-gap:var(--s5)}
  .contents a{padding:5px 0;font-size:10px}
  .classif{margin-top:var(--s4)}
  .sheet{padding:0;margin:0;break-inside:avoid;break-after:page}
  /* 20+ merkezde özet bir sayfaya sığmaz: kırılmasına İZİN VERİLİR ve
     başlık satırı her sayfada tekrarlar. */
  .sheet--summary{break-inside:auto}
  .sheet:last-of-type{break-after:auto}
  .runhead{display:flex;align-items:center;gap:var(--s2);padding-bottom:6px;margin-bottom:var(--s4);
    border-bottom:1px solid var(--rule);font-size:9px;letter-spacing:.1em;text-transform:uppercase;
    color:var(--ink-3)}
  .runhead .mark{width:12px;height:12px;color:var(--brand);flex:none}
  .runhead__c{margin-left:auto;color:var(--ink-4)}
  .runhead__no{margin-left:var(--s4);font-weight:700;color:var(--ink)}
  .sheet--summary > .runhead{display:none}
  .sheet--summary .controw{display:table-row}
  .controw th{text-align:left;font-size:9px;letter-spacing:.1em;color:var(--ink-3);
    border-bottom:1px solid var(--rule);padding:0 0 6px;text-transform:uppercase;font-weight:600}
  thead{display:table-header-group}
  tfoot{display:table-row-group}
  tr,td,th{break-inside:avoid}
  /* Grup başlığı, alt merkezlerinden koparak sayfa sonunda kalmasın. */
  .tbl--summary tbody tr.grp{break-after:avoid}
  /* Acilmamis detay basilmaz: okuyucu neyi actiysa o gider. Acilmissa
     kategori blogu ortadan bolunmesin. */
  tr.txr{break-inside:avoid}
  details.drill>summary{cursor:auto;background:none;margin:0;padding:5px 0 6px}
  /* ⚠️ Dolgu .sortthta DEĞİL etikette: th.sortth{padding:0} (0,2,1)
     aşağıdaki .tbl th{padding:7px 10px} kuralını (0,1,1) geçiyor. */
  .tbl--tx th.sortth{cursor:auto}
  .tbl--tx .sortlab{padding:7px 10px;cursor:auto;background:none}
  /* Chevron'lar BASILIR (sırayı hangi kolonun verdiğini söylerler),
     hover ve odak boyaması basılmaz. */
  .sortlab:hover,.sortbox:focus-visible ~ .tbl--tx .sortlab{background:none;outline:0}
  .drill__i,.sortlab .chev{transition:none}
  .tblwrap{overflow:visible}
  .tbl{min-width:0;font-size:11px}
  .tbl th,.tbl td{padding:7px 10px}
  .tbl tfoot td,.tbl tfoot th{font-size:12.5px}
  .figs{break-inside:avoid;margin-bottom:var(--s5)}
  .fig__v{font-size:22px}
  .takeaway{font-size:13.5px}
  a{color:inherit;text-decoration:none}
  .tbl th.name a,.tbl td.name a{border-bottom:0}
  .colophon{padding:0;margin-top:10mm;break-inside:avoid}
  .topRule,.meter,.meter>span,.sw{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}`;
}


export const LOGO_FULL = "";

export const LOGO_SYMBOL = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="chev" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M4 6.5 8 10.5 12 6.5"/></symbol>${ORB_SYMBOL}</svg>`;

export const WORDMARK = `<span class="wordmark" role="img" aria-label="tyro Trade">${WORD_SVG}</span>`;

export function faviconDataUri(_brand: GuardedBrand): string {
  return ORB_FAVICON;
}


export function buildPresentationHtml(input: PresentationInput): string {
  const { summary, from, to, brand, locale, t, meta, nextSummary = null, forecastMonth = "", singleMonth = false } = input;
  const budgetLabel = t(singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod");
  const { num, moneyHtml, moneyText, pctHtml } = makeMoney(locale);
  const centers = summary.centers;
  const tot = summary.totals;

  const period = `${formatDate(from)} – ${formatDate(to)}`;
  const snapped = meta.rawFrom !== from || meta.rawTo !== to;
  const searchActive = meta.query.trim().length > 0;
  const activeCount = centers.filter(
    (c) => c.hasBudget || c.hasActual || c.projectedUsd !== 0,
  ).length;
  const emptyCount = centers.length - activeCount;
  const noBase = tot.periodBudgetUsd <= 0;

  const secNo = (i: number) => p2(i + 2);
  const toneOf = (v: number) => (v < 0 ? "neg" : v > 0 ? "pos" : "");
  const glyph = (v: number) => (v > 0 ? "▲" : v < 0 ? "▼" : "");

  const meter = (v: number, d: number) =>
    d > 0 && !noBase
      ? `<div class="meter" aria-hidden="true"><span style="width:${clamp((v / d) * 100)}%"></span></div>`
      : "";

  const varianceCaption = (v: number, pctV: number | null) => {
    if (noBase || pctV === null) return t("fc.pres.fig.noBudgetBase");
    if (v > 0) return t("fc.pres.fig.underBudget", { v: Math.round(pctV) });
    if (v < 0) return t("fc.pres.fig.overBudget", { v: Math.abs(Math.round(pctV)) });
    return t("fc.pres.fig.onBudget");
  };

  const figs = (opts: {
    budget: number;
    projected: number;
    actual: number;
    variance: number;
    pct: number | null;
    annual: number;
    tx: number;
    overspend?: { n: number; of: number; top: string };
  }) => {
    const d = Math.max(opts.budget, opts.actual, opts.projected);
    const vTone = noBase || opts.pct === null ? "" : toneOf(opts.variance);
    const g = vTone ? glyph(opts.variance) : "";
    const cells = [
      `<div class="fig">
        <p class="fig__l" lang="${esc(locale)}">${esc(budgetLabel)}<span class="u"> USD</span></p>
        <p class="fig__v">${moneyHtml(opts.budget)}</p>
        ${meter(opts.budget, d)}
        ${opts.annual !== 0 ? `<p class="fig__c">${esc(t("fc.pres.fig.annualOf", { v: moneyText(opts.annual) }))}</p>` : ""}
      </div>`,
      opts.projected !== 0
        ? `<div class="fig">
        <p class="fig__l" lang="${esc(locale)}">${esc(t("fc.pnl.col.projected"))}<span class="u"> USD</span></p>
        <p class="fig__v">${moneyHtml(opts.projected)}</p>
        ${meter(opts.projected, d)}
      </div>`
        : "",
      `<div class="fig">
        <p class="fig__l" lang="${esc(locale)}">${esc(t("fc.pnl.col.actual"))}<span class="u"> USD</span></p>
        <p class="fig__v">${moneyHtml(opts.actual)}</p>
        ${meter(opts.actual, d)}
        <p class="fig__c">${esc(t("fc.pres.fig.transactions", { n: num.format(opts.tx) }))}</p>
      </div>`,
      `<div class="fig${vTone ? ` fig--${vTone}` : ""}">
        <p class="fig__l" lang="${esc(locale)}">${esc(t("fc.pnl.col.variance"))}<span class="u"> USD</span></p>
        <p class="fig__v">${g ? `<span class="fig__g" aria-hidden="true">${g}</span>` : ""}${
          noBase ? `<span class="dash">—</span>` : moneyHtml(opts.variance)
        }</p>
        <p class="fig__c">${esc(varianceCaption(opts.variance, opts.pct))}</p>
      </div>`,
    ];
    if (opts.overspend) {
      cells.push(`<div class="fig">
        <p class="fig__l" lang="${esc(locale)}">${esc(t("fc.pres.fig.overspendLabel"))}</p>
        <p class="fig__v">${esc(num.format(opts.overspend.n))}<span class="u"> / ${esc(num.format(opts.overspend.of))}</span></p>
        ${opts.overspend.top ? `<p class="fig__c">${esc(t("fc.pres.fig.topOverspend", { name: opts.overspend.top }))}</p>` : ""}
      </div>`);
    }
    return `<div class="figs" role="group" aria-label="${esc(t("fc.pres.figsLabel"))}">${cells
      .filter(Boolean)
      .join("")}</div>`;
  };

  const runhead = (no: string) =>
    `<div class="runhead" aria-hidden="true"><svg class="mark"><use href="#tyroMark"/></svg><span>tyro Trade · ${esc(t("nav.fixedCosts"))} · ${esc(period)}</span><span class="runhead__c" lang="${esc(locale)}">${esc(t("fc.pres.confidential"))}</span><span class="runhead__no">${esc(no)}</span></div>`;

  const paramRow = (label: string, value: string, note?: string, cls = "") =>
    `<div${cls ? ` class="${cls}"` : ""}><dt lang="${esc(locale)}">${esc(label)}</dt><dd>${value}${
      note ? `<small>${esc(note)}</small>` : ""
    }</dd></div>`;

  const params: string[] = [
    paramRow(t("fc.pres.param.period"), esc(period), snapped ? t("fc.pres.param.periodSnapped") : undefined),
    paramRow(t("fc.pres.param.transactions"), esc(num.format(summary.transactionCount))),
  ];
  if (meta.preparedBy) params.push(paramRow(t("fc.pres.param.preparedBy"), esc(meta.preparedBy)));

  if (meta.scopedCenters && meta.scopedCenters.length) {
    const shown = meta.scopedCenters.slice(0, 6).join(" · ");
    const rest = meta.scopedCenters.length - 6;
    params.push(
      paramRow(
        t("fc.pres.param.scope"),
        esc(rest > 0 ? `${shown} +${rest}` : shown),
        t("fc.pres.param.scopeNote"),
        "flag w2",
      ),
    );
  }
  if (searchActive) {
    params.push(
      paramRow(
        t("fc.pres.param.filter"),
        esc(`“${meta.query.trim()}” · ${meta.scopeLabel}`),
        t("fc.pres.param.filterNote"),
        "flag w2",
      ),
    );
  }
  if (meta.showEmptyCenters && emptyCount > 0) {
    params.push(
      paramRow(
        t("fc.pres.param.emptyCenters"),
        esc(num.format(emptyCount)),
        t("fc.pres.param.emptyCentersNote"),
        "flag w2",
      ),
    );
  }
  if (noBase) {
    params.push(paramRow(t("fc.pres.param.budgetMissing"), esc(t("fc.pres.verdict.noBudget")), undefined, "flag w4"));
  }

  const sectionNoOf = new Map(centers.map((c, i) => [c.costCenter, secNo(i)]));

  const monthLabelText = new Date(`${forecastMonth || from}T00:00:00`).toLocaleDateString(
    locale === "tr" ? "tr-TR" : "en-US",
    { month: "long", year: "numeric" },
  );

  const nextNo = secNo(centers.length);
  const hasNextData =
    !!nextSummary &&
    nextSummary.centers.some(
      (c) =>
        c.categories.length > 0 ||
        c.periodBudgetUsd !== 0 ||
        c.projectedUsd !== 0 ||
        c.actualUsd !== 0,
    );
  const hasNext = hasNextData;


  const tocLine = (c: (typeof centers)[number]) => {
    const no = sectionNoOf.get(c.costCenter) ?? "";
    return `<li><a href="#s${no}"><span class="no">${no}</span><span class="nm">${esc(
      c.costCenter,
    )}</span></a></li>`;
  };

  const contents = [
    `<li><a href="#s01"><span class="no">01</span><span class="nm">${esc(t("fc.pres.summary"))}</span></a></li>`,
    ...groupByParent(centers, (c) => c.costCenter).map((node) => {
      if (node.kind === "item") return tocLine(node.item);
      const firstNo = sectionNoOf.get(node.items[0]?.costCenter ?? "") ?? "";
      return `<li><a href="#s${firstNo}"><span class="no">${firstNo}</span><span class="nm">${esc(
        node.name,
      )}<span class="grpn">${esc(
        t("fc.pres.tocGroupCount", { n: node.items.length }),
      )}</span></span></a></li>`;
    }),
    hasNext
      ? `<li><a href="#sfc"><span class="no">${nextNo}</span><span class="nm">${esc(
          t("fc.pres.next.title", { month: monthLabelText }),
        )}</span></a></li>`
      : "",
  ].join("");


  const summaryRow = (c: (typeof centers)[number], cls: string) => {
    const no = sectionNoOf.get(c.costCenter) ?? "";
    return `<tr${cls ? ` class="${cls}"` : ""}>
        <td class="idx">${no}</td>
        <th class="name" scope="row"><a href="#s${no}">${esc(c.costCenter)}</a></th>
        <td>${moneyHtml(c.annualBudgetUsd)}</td>
        <td>${moneyHtml(c.periodBudgetUsd)}</td>
        <td>${moneyHtml(c.projectedUsd)}</td>
        <td>${moneyHtml(c.actualUsd)}</td>
        <td class="rule ${toneOf(c.varianceUsd)}">${moneyHtml(c.varianceUsd)}</td>
        <td class="${toneOf(c.varianceUsd)}">${pctHtml(c.variancePct)}</td>
      </tr>`;
  };

  const summaryRows = groupByParent(centers, (c) => c.costCenter)
    .map((node) => {
      if (node.kind === "item") return summaryRow(node.item, "");
      const g = node.items.reduce(
        (acc, c) => ({
          annualBudgetUsd: acc.annualBudgetUsd + c.annualBudgetUsd,
          periodBudgetUsd: acc.periodBudgetUsd + c.periodBudgetUsd,
          projectedUsd: acc.projectedUsd + c.projectedUsd,
          actualUsd: acc.actualUsd + c.actualUsd,
          varianceUsd: acc.varianceUsd + c.varianceUsd,
        }),
        { annualBudgetUsd: 0, periodBudgetUsd: 0, projectedUsd: 0, actualUsd: 0, varianceUsd: 0 },
      );
      const gPct = variancePctOf(g.periodBudgetUsd, g.varianceUsd);
      const head = `<tr class="grp">
        <td class="idx"></td>
        <th class="name" scope="row">${esc(node.name)}<span class="cnt">${esc(
          String(node.items.length),
        )}</span></th>
        <td>${moneyHtml(g.annualBudgetUsd)}</td>
        <td>${moneyHtml(g.periodBudgetUsd)}</td>
        <td>${moneyHtml(g.projectedUsd)}</td>
        <td>${moneyHtml(g.actualUsd)}</td>
        <td class="rule ${toneOf(g.varianceUsd)}">${moneyHtml(g.varianceUsd)}</td>
        <td class="${toneOf(g.varianceUsd)}">${pctHtml(gPct)}</td>
      </tr>`;
      return head + node.items.map((c) => summaryRow(c, "sub")).join("");
    })
    .join("");

  const totalLabel = t(searchActive ? "fc.pnl.totalFiltered" : "fc.pnl.total");

  const takeaway = (() => {
    if (noBase || tot.variancePct === null) return "";
    const pctV = Math.abs(Math.round(tot.variancePct));
    const key =
      tot.varianceUsd > 0
        ? "fc.pres.takeaway.under"
        : tot.varianceUsd < 0
          ? "fc.pres.takeaway.over"
          : "fc.pres.takeaway.onBudget";
    return `<p class="takeaway">${esc(t(key, { pct: pctV, n: summary.overspendCount }))}</p>`;
  })();

  const summarySheet = `<section class="sheet sheet--summary" id="s01" aria-labelledby="s01h">
    ${runhead("01")}
    <header class="sheet__head" id="s01h">
      <div class="sheet__id">
        <span class="sheet__no">01</span>
        <div>
          <p class="eyebrow" lang="${esc(locale)}">${esc(t("fc.pres.summaryEyebrow"))}</p>
          <h2>${esc(t("fc.pres.summary"))}</h2>
        </div>
      </div>
      <a class="backtop" href="#s01">${esc(t("fc.pres.backToOverview"))}</a>
    </header>
    ${takeaway}
    ${figs({
      budget: tot.periodBudgetUsd,
      projected: tot.projectedUsd,
      actual: tot.actualUsd,
      variance: tot.varianceUsd,
      pct: tot.variancePct,
      annual: tot.annualBudgetUsd,
      tx: summary.transactionCount,
      overspend: { n: summary.overspendCount, of: activeCount, top: summary.topOverspend ?? "" },
    })}
    <div class="tblwrap" role="region" tabindex="0" aria-labelledby="s01h">
      <table class="tbl tbl--summary">
        <caption>${esc(t("fc.pres.tableNote"))}</caption>
        <colgroup><col style="width:42px"><col><col style="width:12%"><col style="width:12%"><col style="width:12%"><col style="width:12%"><col style="width:12%"><col style="width:9%"></colgroup>
        <thead>
          <tr class="controw" aria-hidden="true"><th colspan="8">tyro Trade · ${esc(t("nav.fixedCosts"))} · ${esc(period)} · 01 · ${esc(t("fc.pres.confidential"))}</th></tr>
          <tr>
            <th class="idx" scope="col"><span class="vh">#</span></th>
            <th class="name" scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.label"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.annual"))}<span class="u"> USD</span><sup class="fn">†</sup></th>
            <th scope="col" lang="${esc(locale)}">${esc(budgetLabel)}<span class="u"> USD</span></th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.projected"))}<span class="u"> USD</span></th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.actual"))}<span class="u"> USD</span></th>
            <th class="rule" scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variance"))}<span class="u"> USD</span></th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variancePct"))}</th>
          </tr>
        </thead>
        <tbody>${summaryRows}</tbody>
        <tfoot><tr>
          <td class="idx"></td>
          <th class="name" scope="row" lang="${esc(locale)}">${esc(totalLabel)}</th>
          <td>${moneyHtml(tot.annualBudgetUsd)}</td>
          <td>${moneyHtml(tot.periodBudgetUsd)}</td>
          <td>${moneyHtml(tot.projectedUsd)}</td>
          <td>${moneyHtml(tot.actualUsd)}</td>
          <td class="rule ${toneOf(tot.varianceUsd)}">${moneyHtml(tot.varianceUsd)}</td>
          <td class="${toneOf(tot.varianceUsd)}">${pctHtml(tot.variancePct)}</td>
        </tr></tfoot>
      </table>
    </div>
    <p class="fnote">† ${esc(t("fc.pres.note.annual"))}</p>
  </section>`;

  const verdict = (c: (typeof centers)[number]) => {
    if (noBase || c.variancePct === null)
      return { cls: "", text: t("fc.pres.verdict.noBudget") };
    const amount = moneyText(Math.abs(c.varianceUsd));
    const v = Math.abs(Math.round(c.variancePct));
    if (c.varianceUsd < 0) return { cls: "neg", text: t("fc.pres.verdict.over", { amount, v }) };
    if (c.varianceUsd > 0) return { cls: "pos", text: t("fc.pres.verdict.under", { amount, v }) };
    return { cls: "", text: t("fc.pres.verdict.onBudget") };
  };

  let sortSeq = 0;
  let expSeq = 0;
  const expName = (id: string, text: string) =>
    id
      ? `<input class="expbox" type="checkbox" id="${id}" aria-label="${esc(
          t("fc.pres.expand"),
        )}"><label class="exp" for="${id}"><span class="expn">${esc(
          text,
        )}</span><svg class="chev" aria-hidden="true"><use href="#chev"/></svg></label>`
      : esc(text);

  const txTable = (cat: PnlCategoryNode, label = "") => {
    if (cat.rows.length === 0) return "";
    const shown = cat.rows
      .slice()
      .sort((x, y) => y.amountUsd - x.amountUsd)
      .slice(0, MAX_TX_LINES);
    const hidden = cat.rows.length - shown.length;
    const line = (r: FixedCostRow) =>
      `<tr><td>${esc(r.invoiceDate ? formatDate(r.invoiceDate) : "—")}` +
      `</td><td>${esc(r.voucher)}</td><td>${esc(r.accountName)}</td>` +
      `<td>${esc(r.party)}</td><td>${esc(r.description)}</td>` +
      `<td>${moneyHtml(r.amountUsd)}</td></tr>`;
    const bodyDesc = shown.map(line).join("");
    const bodyAsc = shown.slice().reverse().map(line).join("");
    const sortId = `sx${(sortSeq += 1)}`;
    const more = hidden
      ? `<p class="drill__more">${esc(t("fc.pres.drill.more", { n: num.format(hidden) }))}</p>`
      : "";
    return `${label ? `<p class="drill__lab" lang="${esc(locale)}">${esc(label)}</p>` : ""}<input class="sortbox" type="checkbox" id="${sortId}" aria-label="${esc(
          t("fc.pres.drill.sort"),
        )}">
        <table class="tbl tbl--tx">
          <colgroup><col style="width:74px"><col style="width:96px"><col><col><col><col style="width:13%"></colgroup>
          <thead><tr>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.col.invoiceDate"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.col.voucher"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.col.accountName"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.col.party"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.col.description"))}</th>
            <th class="sortth" scope="col" lang="${esc(locale)}"><label class="sortlab" for="${sortId}"><svg class="chev" aria-hidden="true"><use href="#chev"/></svg>${esc(
              t("fc.col.amount"),
            )}</label></th>
          </tr></thead>
          <tbody class="desc">${bodyDesc}</tbody>
          <tbody class="asc">${bodyAsc}</tbody>
        </table>
        ${more}`;
  };

  const txRow = (cat: PnlCategoryNode, cols: number) => {
    const inner = txTable(cat);
    return inner ? `<tr class="det"><td colspan="${cols}">${inner}</td></tr>` : "";
  };

  const planTable = (cat: PnlCategoryNode, label = "") => {
    if (cat.planRows.length === 0) return "";
    const body = cat.planRows
      .map(
        (r) =>
          `<tr><td>${esc(r.dateIso ? formatDate(r.dateIso) : "—")}</td>` +
          `<td>${esc(r.companyName || r.companyCode)}</td>` +
          `<td>${esc(r.description || "—")}</td>` +
          `<td>${moneyHtml(r.monthlyBudgetUsd)}</td></tr>`,
      )
      .join("");
    return `${label ? `<p class="drill__lab" lang="${esc(locale)}">${esc(label)}</p>` : ""}<table class="tbl tbl--tx">
          <colgroup><col style="width:74px"><col style="width:24%"><col><col style="width:15%"></colgroup>
          <thead><tr>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.planned.col.date"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.budget.col.company"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.planned.col.description"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.col.amount"))}</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>`;
  };

  const detailRow = (cat: PnlCategoryNode, cols: number) => {
    const inner = planTable(cat, t("fc.pnl.col.projected")) + txTable(cat, t("fc.pnl.col.actual"));
    return inner ? `<tr class="det"><td colspan="${cols}">${inner}</td></tr>` : "";
  };

  const nextCatRow = (c: PnlSummary["centers"][number], cols: number) => {
    if (c.categories.length === 0) return "";
    const body = c.categories
      .map((cat) => {
        const id = cat.rows.length > 0 || cat.planRows.length > 0 ? `e${(expSeq += 1)}` : "";
        return `<tr><td class="name">${expName(id, categoryLabel(cat.category))}</td>` +
          `<td>${moneyHtml(cat.periodBudgetUsd)}</td>` +
          `<td>${moneyHtml(cat.projectedUsd)}</td>` +
          `<td>${moneyHtml(cat.actualUsd)}</td>` +
          `<td class="${toneOf(cat.varianceUsd)}">${moneyHtml(cat.varianceUsd)}</td>` +
          `<td class="${toneOf(cat.varianceUsd)}">${pctHtml(cat.variancePct)}</td></tr>` +
          detailRow(cat, 6);
      })
      .join("");
    return `<tr class="det"><td colspan="${cols}">
        <table class="tbl tbl--tx">
          <colgroup><col><col style="width:13%"><col style="width:13%"><col style="width:13%"><col style="width:13%"><col style="width:10%"></colgroup>
          <thead><tr>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.budget.col.category"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(budgetLabel)}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.projected"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.actual"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variance"))}</th>
            <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variancePct"))}</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </td></tr>`;
  };

  const nextSheet = (() => {
    if (!nextSummary || !hasNextData) return "";
    const COLS = 6;
    const nt = nextSummary.totals;
    const row = (c: PnlSummary["centers"][number], cls: string) => {
      const id = c.categories.length > 0 ? `e${(expSeq += 1)}` : "";
      return `<tr${cls ? ` class="${cls}"` : ""}>
        <th class="name" scope="row">${expName(id, c.costCenter)}</th>
        <td>${moneyHtml(c.periodBudgetUsd)}</td>
        <td>${moneyHtml(c.projectedUsd)}</td>
        <td>${moneyHtml(c.actualUsd)}</td>
        <td class="rule ${toneOf(c.varianceUsd)}">${moneyHtml(c.varianceUsd)}</td>
        <td class="${toneOf(c.varianceUsd)}">${pctHtml(c.variancePct)}</td>
      </tr>${nextCatRow(c, COLS)}`;
    };
    const rows = groupByParent(nextSummary.centers, (c) => c.costCenter)
      .map((node) => {
        if (node.kind === "item") return row(node.item, "");
        const g = node.items.reduce(
          (acc, c) => ({
            periodBudgetUsd: acc.periodBudgetUsd + c.periodBudgetUsd,
            projectedUsd: acc.projectedUsd + c.projectedUsd,
            actualUsd: acc.actualUsd + c.actualUsd,
            varianceUsd: acc.varianceUsd + c.varianceUsd,
          }),
          { periodBudgetUsd: 0, projectedUsd: 0, actualUsd: 0, varianceUsd: 0 },
        );
        const gPct = variancePctOf(g.periodBudgetUsd, g.varianceUsd);
        const head = `<tr class="grp">
          <th class="name" scope="row">${esc(node.name)}<span class="cnt">${esc(
            String(node.items.length),
          )}</span></th>
          <td>${moneyHtml(g.periodBudgetUsd)}</td>
          <td>${moneyHtml(g.projectedUsd)}</td>
          <td>${moneyHtml(g.actualUsd)}</td>
          <td class="rule ${toneOf(g.varianceUsd)}">${moneyHtml(g.varianceUsd)}</td>
          <td class="${toneOf(g.varianceUsd)}">${pctHtml(gPct)}</td>
        </tr>`;
        return head + node.items.map((c) => row(c, "sub")).join("");
      })
      .join("");
    return `<section class="sheet" id="sfc" aria-labelledby="sfch">
    <header class="sheet__head" id="sfch">
      <div class="sheet__id">
        <span class="sheet__no">${nextNo}</span>
        <div>
          <p class="eyebrow" lang="${esc(locale)}">${esc(t("fc.pres.next.lead"))}</p>
          <h2>${esc(t("fc.pres.next.title", { month: monthLabelText }))}</h2>
        </div>
      </div>
      <a class="backtop" href="#s01">${esc(t("fc.pres.backToOverview"))}</a>
    </header>
    ${figs({
      budget: nt.periodBudgetUsd,
      projected: nt.projectedUsd,
      actual: nt.actualUsd,
      variance: nt.varianceUsd,
      pct: nt.variancePct,
      annual: 0,
      tx: nextSummary.transactionCount,
    })}
    <div class="tblwrap" role="region" tabindex="0" aria-labelledby="sfch">
      <!-- SINIF tbl--summary OLMAK ZORUNDA: hiyerarşi kuralları (üst
           merkez satırı, girintili çocuk, sayaç hapı) YALNIZ o sınıfa
           bağlı. tbl--center ile çizilince üst merkez düz bir satır gibi
           görünüyor, çocuklar girintisiz kalıyor ve sayaç stilsiz bir
           rakam olarak ada yapışıyordu ("TRADING CO5" — bildirilen hata).
           Bu tablo bir ÖZETtir, 01. sayfayla aynı kırılımı gösterir. -->
      <table class="tbl tbl--summary">
        <caption>${esc(t("fc.pres.next.note"))}</caption>
        <colgroup><col><col style="width:14%"><col style="width:14%"><col style="width:14%"><col style="width:14%"><col style="width:10%"></colgroup>
        <thead><tr>
          <th class="name" scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.label"))}</th>
          <th scope="col" lang="${esc(locale)}">${esc(budgetLabel)}<span class="u"> USD</span></th>
          <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.projected"))}<span class="u"> USD</span></th>
          <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.actual"))}<span class="u"> USD</span></th>
          <th class="rule" scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variance"))}<span class="u"> USD</span></th>
          <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variancePct"))}</th>
        </tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr>
          <th class="name" scope="row" lang="${esc(locale)}">${esc(t("fc.pnl.total"))}</th>
          <td>${moneyHtml(nt.periodBudgetUsd)}</td>
          <td>${moneyHtml(nt.projectedUsd)}</td>
          <td>${moneyHtml(nt.actualUsd)}</td>
          <td class="rule ${toneOf(nt.varianceUsd)}">${moneyHtml(nt.varianceUsd)}</td>
          <td class="${toneOf(nt.varianceUsd)}">${pctHtml(nt.variancePct)}</td>
        </tr></tfoot>
      </table>
    </div>
  </section>`;
  })();

  const sections = centers
    .map((c, i) => {
      const no = secNo(i);
      const vd = verdict(c);
      const dead = !c.hasBudget && !c.hasActual && c.categories.length === 0;
      const rows = c.categories
        .map((cat) => {
          const id = cat.rows.length > 0 || cat.planRows.length > 0 ? `e${(expSeq += 1)}` : "";
          return `<tr>
            <th class="name" scope="row">${expName(id, categoryLabel(cat.category))}</th>
            <td>${moneyHtml(cat.periodBudgetUsd)}</td>
            <td>${moneyHtml(cat.projectedUsd)}</td>
            <td>${moneyHtml(cat.actualUsd)}</td>
            <td class="rule ${toneOf(cat.varianceUsd)}">${moneyHtml(cat.varianceUsd)}</td>
            <td class="${toneOf(cat.varianceUsd)}">${pctHtml(cat.variancePct)}</td>
          </tr>${detailRow(cat, 6)}`;
        })
        .join("");
      const table = c.categories.length
        ? `<div class="tblwrap" role="region" tabindex="0" aria-labelledby="s${no}h">
            <table class="tbl tbl--center">
              <caption>${esc(t("fc.pres.tableNote"))}</caption>
              <colgroup><col><col style="width:15%"><col style="width:15%"><col style="width:15%"><col style="width:15%"><col style="width:11%"></colgroup>
              <thead><tr>
                <th class="name" scope="col" lang="${esc(locale)}">${esc(t("fc.budget.col.category"))}</th>
                <th scope="col" lang="${esc(locale)}">${esc(budgetLabel)}<span class="u"> USD</span></th>
                <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.projected"))}<span class="u"> USD</span></th>
                <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.actual"))}<span class="u"> USD</span></th>
                <th class="rule" scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variance"))}<span class="u"> USD</span></th>
                <th scope="col" lang="${esc(locale)}">${esc(t("fc.pnl.col.variancePct"))}</th>
              </tr></thead>
              <tbody>${rows}</tbody>
              <tfoot><tr>
                <th class="name" scope="row" lang="${esc(locale)}">${esc(t("fc.pnl.total"))}</th>
                <td>${moneyHtml(c.periodBudgetUsd)}</td>
                <td>${moneyHtml(c.projectedUsd)}</td>
                <td>${moneyHtml(c.actualUsd)}</td>
                <td class="rule ${toneOf(c.varianceUsd)}">${moneyHtml(c.varianceUsd)}</td>
                <td class="${toneOf(c.varianceUsd)}">${pctHtml(c.variancePct)}</td>
              </tr></tfoot>
            </table>
          </div>`
        : `<p class="nodata">${esc(t("fc.pres.noCategory"))}</p>`;

      return `<section class="sheet" id="s${no}" aria-labelledby="s${no}h">
        ${runhead(no)}
        <header class="sheet__head" id="s${no}h">
          <div class="sheet__id">
            <span class="sheet__no">${no}</span>
            <div>
              <p class="eyebrow" lang="${esc(locale)}">${esc(t("fc.pres.centerEyebrow"))}</p>
              <h2>${esc(c.costCenter)}</h2>
              <p class="verdict ${vd.cls}">${esc(vd.text)}</p>
            </div>
          </div>
          <a class="backtop" href="#s01">${esc(t("fc.pres.backToOverview"))}</a>
        </header>
        ${dead ? "" : figs({ budget: c.periodBudgetUsd, projected: c.projectedUsd, actual: c.actualUsd, variance: c.varianceUsd, pct: c.variancePct, annual: c.annualBudgetUsd, tx: c.transactionCount })}
        ${table}
      </section>`;
    })
    .join("");

  const year = new Date().getFullYear();
  const coverSpan = presentationSpanLabel(from, to, locale, t, hasNext ? forecastMonth : undefined);
  const docName = presentationFileName(from, to, locale, t, hasNext ? forecastMonth : undefined);

  return `<!doctype html>
<html lang="${esc(locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(docName)}</title>
<link rel="icon" href="${faviconDataUri(brand)}">
<style>${documentCss(brand)}</style>
</head>
<body>
${LOGO_SYMBOL}
<div class="doc">

  <header class="masthead" id="top">
    <div class="topRule" aria-hidden="true"></div>
    <div class="mast">
      <div class="brandbar">
        ${LOGO_FULL}
        ${WORDMARK}
        <span class="vrule" aria-hidden="true"></span>
        <span class="tagline" lang="${esc(locale)}">${esc(t("app.tagline"))}</span>
      </div>
      <p class="org" lang="${esc(locale)}">${esc(t("fc.pres.org"))}</p>
      <!-- KAPAK BAŞLIĞI DÖNEMİ SÖYLER, dosya adıyla AYNI kaynaktan
           (presentationSpanLabel). Eskiden sabit bir tanım cümlesiydi
           ("Sabit Gider Bütçe Performansı") ve e-postadaki dosya adı
           dönemi söylerken açılan belgenin kapağı söylemiyordu; iki
           kaynak ayrışabilir. Belgenin NE olduğu alt satıra indi. -->
      <h1 class="title">${esc(coverSpan)}</h1>
      <p class="subtitle">${esc(t("fc.pres.fileName"))} · ${esc(t("fc.pres.subtitle"))}</p>

      <p class="eyebrow paramsHd" lang="${esc(locale)}">${esc(t("fc.pres.params"))}</p>
      <dl class="params">${params.join("")}</dl>

      <p class="eyebrow contentsHd" lang="${esc(locale)}">${esc(t("fc.pres.contents"))}</p>
      <nav class="contents" aria-label="${esc(t("fc.pres.tocLabel"))}"><ol>${contents}</ol></nav>

      <p class="classif" lang="${esc(locale)}">${esc(t("fc.pres.confidential"))}</p>
    </div>
  </header>

  ${summarySheet}
  ${sections}
  ${nextSheet}

  <!-- Künye SADE: dört maddelik not listesi tek satıra indi (istek
       üzerine). Yıllık bütçe kuralı özet tablosunun altındaki dipnotta
       zaten duruyor. Renk efsanesi KALIR — renk körü okuyucunun üç yedek
       işaretinden biri. -->
  <footer class="colophon">
    <div class="colophon__notes">
      <p class="legend">
        <span><i class="sw p"></i>${esc(t("fc.pres.legend.pos"))}</span>
        <span><i class="sw n"></i>${esc(t("fc.pres.legend.neg"))}</span>
      </p>
      <p class="cnote">${esc(t("fc.pres.varianceNote"))}</p>
    </div>
    <div class="colophon__sig">
      <!-- Marka ve ad TEK SATIRDA (istek üzerine): üst üste dizildiğinde
           künye üç satır yer yiyordu ve ikisi zaten tek bir kimliktir. -->
      <p class="colophon__brand">
        ${WORDMARK}
      </p>
      <p>${esc(t("fc.pres.copyright", { year }))} · ${esc(t("fc.pres.org"))}</p>
      <p lang="${esc(locale)}">${esc(t("fc.pres.confidential"))}</p>
    </div>
  </footer>
</div>
</body>
</html>`;
}

export function downloadPresentation(html: string, fileNameBase: string): void {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileNameBase + ".html";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
