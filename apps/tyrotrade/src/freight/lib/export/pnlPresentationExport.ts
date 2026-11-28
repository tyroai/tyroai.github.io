import type { GuardedBrand } from "@/freight/lib/export/brandInk";
import {
  LOGO_FULL,
  LOGO_SYMBOL,
  WORDMARK,
  documentCss,
  esc,
  faviconDataUri,
  p2,
  stamp,
} from "@/freight/lib/export/presentationExport";
import {
  PNL_STATEMENT_LINES,
  type PnlStatement,
  type PnlStatementLine,
  type PnlStatementSegment,
} from "@/freight/data/pnlStatements";

/**
 * E.M BAKIŞ — BÜTÇE × GERÇEKLEŞEN P&L SUNUMU (tek dosya HTML).
 *
 * ─── NEDEN VAR ───────────────────────────────────────────────────────────
 *
 * Departmanın aylık sunumundaki "COMBINED P&L / YTD <AY>" ve "DESK P&L YTD
 * <AY>" slaytlarının belge hâli (2026-09-29, istek üzerine): önce bütün
 * segmentlerin birleşik tablosu, sonra segment başına bir sayfa. Sabit
 * Giderler'in HTML raporuyla AYNI belge dili — kabuk (`documentCss`, logo,
 * künye) oradan paylaşılıyor; değişen ad, veri ve sayfalardaki görsel.
 *
 * Veri Dataverse'teki sunum tablosu (`usePnlData().archive`) — Kompakt sekmesinin okuduğu
 * okuyucunun (`scripts/build-pnl-statements.py`) aynısı, HER içe aktarılmış sunum için.
 *
 * ⚠️ TABLO SLAYTIN KENDİSİDİR: 18 satır, slaydın satır adları (ÇEVRİLMEZ),
 * rakamlar BİN USD, hacim ton, negatif parantezde, sıfır "–". Kolon sırası
 * slaydın sırası: Actual ay · Budget ay ‖ Actual YTD · Budget YTD ‖ Budget
 * FY ‖ Budget sonraki ay. "Forecast" kolonu YOK — sunumda tam P&L olarak
 * durmuyor, uydurulmadı (Kompakt'ın kuralı).
 *
 * ⚠️ FARK TABLOYA EKLENMEDİ: slaytta yok ve tabloyu slayttan ayırırdı.
 * Bütçeye göre durumu gösterge bandı ve başlıktaki hüküm cümlesi söyler;
 * ikisi de YTD kolonlarından AYNI aritmetikle türetiliyor.
 *
 * ⚠️ RENK YALNIZ YARGIDA: kâr kademelerinde (GP · CM · EBIT · EBITDA ·
 * EBT) negatif değer kırmızı — Kompakt'ın `JUDGE_LINES` kuralı; gider
 * satırları hep negatif, boyamak tabloyu sahte bir alarm panosuna çevirirdi.
 * Bütçe farkında artı yeşil, eksi kırmızı; üç yedek işaret (parantez · ▲▼ ·
 * künyedeki efsane) renk körü okuyucu için yerinde.
 *
 * ⚠️ BELGE KENDİ KENDİNE YETER: dış CSS, font, betik, görsel YOK (sabit
 * gider raporunun sözleşmesi). Grafik düz HTML + CSS, baskıda da çıkar.
 */

type T = (k: string, vars?: Record<string, string | number>) => string;

export interface PnlPresentationInput {
  statement: PnlStatement;
  brand: GuardedBrand;
  locale: string;
  t: T;
  /** `access.label` — GÖRÜNEN AD. Ham UPN bu dosyaya ASLA yazılmaz. */
  preparedBy: string;
  /** Künyedeki üretim damgası; verilmezse şimdi. */
  now?: Date;
}

/* ─────────── Satır sınıfları — Kompakt'ın kümeleri ─────────── */

const RESULT_LINES = new Set<PnlStatementLine>([
  "netRevenue",
  "grossProfit",
  "contributionMargin",
  "ebit",
  "ebitda",
  "ebt",
]);
const JUDGE_LINES = new Set<PnlStatementLine>([
  "grossProfit",
  "contributionMargin",
  "ebit",
  "ebitda",
  "ebt",
]);
const SUB_LINES = new Set<PnlStatementLine>([
  "fixedExpenses",
  "emReflections",
  "holdingReflections",
  "depr",
]);
/** Gösterge bandının dört kalemi — hepsi "büyüğü iyi" kademeler. */
const FIG_LINES: PnlStatementLine[] = ["netRevenue", "contributionMargin", "ebitda", "ebt"];

/** Değer dizisinin indeksleri (`PnlStatementValues`). */
const I = { actM: 0, budM: 1, actY: 2, budY: 3, budNext: 4, budFy: 5 } as const;

const COMBINED_ID = "EM Total";

/* ─────────── Ay ve dönem etiketleri ─────────── */

const intlLoc = (locale: string) => (locale === "tr" ? "tr-TR" : "en-US");

/** "Aug'26" / "Ağu'26" — sunumun kendi kısaltma biçimi. */
export function monthTick(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const name = new Intl.DateTimeFormat(intlLoc(locale), { month: "short" })
    .format(new Date(y, m - 1, 1))
    .replace(".", "");
  return `${name.charAt(0).toLocaleUpperCase(locale)}${name.slice(1)}'${String(y).slice(2)}`;
}

function monthLong(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat(intlLoc(locale), { month: "long", year: "numeric" }).format(
    new Date(y, m - 1, 1),
  );
}

/** "26-27" → "FY'27" (slaydın yazımı: mali yıl BİTİŞ yılıyla anılır). */
const fyTick = (fy: string) => `FY'${fy.slice(3)}`;

/** Mali yılın ilk ayı — Temmuz. */
function fyStartKey(fy: string): string {
  return `20${fy.slice(0, 2)}-07`;
}

/**
 * DOSYA ADI — "TYRO EM Aug'26 P&L".
 *
 * ⚠️ TEK KAYNAK: hem indirilen dosyanın adı hem belgenin `<title>`ı bunu
 * kullanır (sabit gider raporunun kuralı) — ayrışırlarsa e-postadaki ad ile
 * açılan belge farklı ay söylerdi.
 */
export function pnlPresentationFileName(statement: PnlStatement, locale: string, t: T): string {
  return `${t("fc.pres.fileNameOrg")} ${monthTick(statement.monthKey, locale)} ${t("pnl.pres.fileName")}`
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ─────────── Belgeye özgü stil — paylaşılan kabuğun ÜSTÜNE ─────────── */

/*
 * ⚠️ Bu blok bir ŞABLON LİTERALİ: yorumlarına TERS TIRNAK YAZILMAZ, dizeyi
 * bitirir ve TS1005 verir (CLAUDE.md'de altı kez kayıtlı tuzak).
 */
const PNL_CSS = `
/* Slayt tablosu: tek sayfalık 18 satır, kolon grupları arasında ince dikey çizgi. */
.tbl.stmt{min-width:760px;font-size:12.5px}
.stmt thead th{padding-bottom:8px}
.stmt thead tr.band th{text-align:center;text-transform:none;letter-spacing:0;font-size:12.5px;
  font-weight:600;color:var(--ink);border-bottom:1px solid var(--rule-2);padding:0 var(--s4) 8px}
.stmt thead tr.band th.name{text-align:left;vertical-align:bottom;font-size:9.5px;font-weight:700;
  letter-spacing:.12em;color:var(--ink-3);border-bottom:1.5px solid var(--ink)}
.stmt thead .per{display:block;margin-top:3px;letter-spacing:.04em;color:var(--ink-4);font-weight:600}
.stmt .gs{border-left:1px solid var(--rule-2)}
.stmt tbody th.name{font-weight:400;color:var(--ink-2);padding-top:7px;padding-bottom:7px}
.stmt tbody td{padding-top:7px;padding-bottom:7px;color:var(--ink-2)}
.stmt tr.res th.name,.stmt tr.res td{font-weight:700;color:var(--ink)}
.stmt tr.sub th.name{padding-left:var(--s5);font-style:italic;color:var(--ink-3)}
.stmt tr.sub td{font-style:italic;color:var(--ink-3)}
.stmt tbody tr.tot th.name,.stmt tbody tr.tot td{border-top:1.5px solid var(--ink);
  border-bottom:3px double var(--ink-2);font-weight:700;font-size:13.5px;color:var(--ink);
  padding-top:10px;padding-bottom:10px}
.stmt td.neg,.stmt tr.res td.neg,.stmt tr.tot td.neg{color:var(--neg)}
/* Gösterge bandında gerçekleşen/bütçe çift çizgisi — MİKTAR gösterir, nötr mürekkep. */
.pbars{margin-top:10px;display:grid;gap:3px}
.pb{display:block;height:4px;border-radius:2px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pb--a{background:var(--ink-2)} .pb--b{background:var(--ink-5)}
.fig__c .pos{color:var(--pos);font-weight:600} .fig__c .neg{color:var(--neg);font-weight:600}
.fig__v.neg{color:var(--neg)}
/* Segment katkısı: sıfır eksenli yatay çubuklar, bütçe ince çizgi olarak altta.
   TABLONUN ARKASINDA durur — sayfanın asıl içeriği sunumdaki tablo. */
.segblock{margin-top:var(--s6)}
.contrib{margin:0}
.contrib__hd{display:flex;justify-content:space-between;align-items:baseline;gap:var(--s4);
  flex-wrap:wrap;margin:0 0 var(--s2)}
.contrib__t{margin:0;font-size:9.5px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;
  color:var(--ink-3)}
/* Grafiğin sahibi YALNIZ BASKIDA yazılır: ekranda grafik zaten o segmentin
   sayfasında duruyor, baskıda ise tablonun ARKASINDAKİ sayfada ve sayfanın
   başlığı orada yok. Büyük harfle BASILMAZ — "TYRO EM Combined" Türkçe
   bir ad ile İngilizce kelimeleri birlikte taşıyor ve tek bir dilin büyük
   harf kuralı ikisinden birini bozardı (TYRO ya da COMBİNED). */
.contrib__o{display:none;margin:0 0 3px;font-size:15px;font-weight:600;letter-spacing:-.01em;
  color:var(--ink)}
.contrib__lg{display:flex;gap:var(--s4);font-size:10.5px;color:var(--ink-3)}
.contrib__lg span{display:inline-flex;align-items:center;gap:6px}
.contrib__lg i{display:inline-block;width:14px;border-radius:1px;
  -webkit-print-color-adjust:exact;print-color-adjust:exact}
.contrib__lg .la{height:8px;background:var(--ink-2)} .contrib__lg .lb{height:4px;background:var(--ink-5)}
.cb{display:grid;grid-template-columns:minmax(140px,26%) minmax(0,1fr) 84px 84px;align-items:center;
  gap:var(--s3);padding:6px 0;border-bottom:1px solid var(--rule);font-size:12px}
.cb.hd{padding:0 0 6px;border-bottom:1.5px solid var(--ink);font-size:9.5px;font-weight:700;
  letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3)}
.cb.hd .cb__v,.cb.hd .cb__w{font-weight:700;color:var(--ink-3)}
.cb__n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-2);
  font-weight:500}
.cb.grp .cb__n{font-weight:700;color:var(--ink)}
.cb.sub .cb__n{padding-left:var(--s4)}
.cb.sub .cb__n::before{content:"—";margin-right:6px;color:var(--ink-4)}
.cb__track{position:relative;height:14px}
.cb__axis{position:absolute;top:-6px;bottom:-6px;width:1px;background:var(--rule-2)}
.cb__b,.cb__a{position:absolute;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cb__b{top:10px;height:3px;background:var(--ink-5);border-radius:1px}
.cb__a{top:1px;height:8px;background:var(--ink-2);border-radius:2px}
.cb__a.neg{background:var(--neg)}
.cb__v,.cb__w{text-align:right;white-space:nowrap}
.cb__v{font-weight:600;color:var(--ink)} .cb__v.neg{color:var(--neg)}
.cb__w{color:var(--ink-3)}
@media (max-width:720px){
  /* Telefonda bütçe kolonu düşer (çubuğun ince çizgisi onu zaten
     taşıyor); rakam kolonu başlığı sığacak kadar geniş kalır. */
  .cb{grid-template-columns:minmax(100px,38%) minmax(0,1fr) 84px}
  .cb__w{display:none}
  .cb.sub .cb__n{padding-left:var(--s2)}
  .tbl.stmt{min-width:640px}
}
@media print{
  /* ⚠️ BİR SEGMENT = BİR A4 YATAY SAYFA: sunumdaki slaydın karşılığı. 18
     satır + gösterge bandı ekran ölçüsüyle iki sayfaya taşıyordu (ölçüldü:
     29 sayfa, sayfa başına 696-712 px, sığan alan 703 px). Satır dolgusu
     ve puntolar baskıda bir kademe iner; hedef ~650 px, yani bir satırlık
     hüküm cümlesi iki satıra sarsa da sığar. */
  .runhead{margin-bottom:var(--s2)}
  .sheet__head{padding-bottom:var(--s2);margin-bottom:var(--s2)}
  .sheet h2{font-size:18px}
  .verdict{font-size:11.5px;margin-top:3px}
  .figs{margin-bottom:var(--s2)}
  .fig{padding:6px var(--s3)}
  .fig:first-child{padding-left:0}
  .fig__l{min-height:0;margin-bottom:4px}
  .fig__v{font-size:17px}
  .pbars{margin-top:5px}
  .fig__c{margin-top:4px;font-size:9.5px}
  .tbl.stmt{min-width:0;font-size:9.5px}
  .stmt thead th{padding-bottom:4px}
  .stmt thead tr.band th{padding-bottom:4px;font-size:10.5px}
  /* Satır adı hücresi paylaşılan kuraldan 12,5 px alıyor (.tbl tbody
     th.name) ve satırın boyunu o belirliyordu: iki satır taşıyordu. */
  .stmt tbody th.name,.stmt tbody td{padding-top:2px;padding-bottom:2px;font-size:10px}
  .stmt tbody tr.tot th.name,.stmt tbody tr.tot td{padding-top:4px;padding-bottom:4px;font-size:10.5px}
  caption{padding-top:4px;font-size:9px}
  /* Segment katkısı tablonun ARKASINDA, kendi sayfasında. */
  .segblock{break-before:page}
  .contrib__o{display:block}
  .cb{padding:4px 0;font-size:10.5px}
}}`;

/* ─────────── Belge ─────────── */

export function buildPnlPresentationHtml(input: PnlPresentationInput): string {
  const { statement: st, brand, locale, t, preparedBy, now = new Date() } = input;
  const nf = new Intl.NumberFormat(intlLoc(locale), { maximumFractionDigits: 0 });

  const mTick = monthTick(st.monthKey, locale);
  const fyT = fyTick(st.fy);
  const nextTick = st.nextMonthKey ? monthTick(st.nextMonthKey, locale) : "";
  const ytdSpan = `${monthTick(fyStartKey(st.fy), locale)} – ${mTick}`;
  const lang = esc(locale);

  /* ── Sayılar — HTML döndürür, içine kullanıcı verisi GİRMEZ ── */

  /** Tabloda bir hücre: bin USD (hacim ton), parantez negatif, sıfır "–". */
  const cell = (line: PnlStatementLine, v: number | null): { html: string; neg: boolean } => {
    if (v === null) return { html: "", neg: false };
    const n = line === "volume" ? Math.round(v) : Math.round(v / 1000);
    if (n === 0) return { html: `<span class="dash">–</span>`, neg: false };
    const body = esc(nf.format(Math.abs(n)));
    /* Pozitif hücre görünmez bir kapanış parantezi taşır ki hiza
       matematiksiz kalsın (sabit gider raporunun "hayalet parantez"i). */
    return n < 0
      ? { html: `(${body})`, neg: true }
      : { html: `${body}<span class="gh">)</span>`, neg: false };
  };

  /** Cümle içi bin USD — "4.565". */
  const kText = (v: number): string => {
    const n = Math.round(v / 1000);
    return n < 0 ? `(${nf.format(Math.abs(n))})` : nf.format(n);
  };

  /** Grafikte bin USD — sıfır "–" (tablonun kuralı; "0" bütçesi olmayan
   *  bir segmenti "sıfır bütçelemiş" gibi okuturdu). */
  const kCell = (v: number): string => (Math.round(v / 1000) === 0 ? "–" : kText(v));

  /** (gerçekleşen − bütçe) ÷ |bütçe| — bütçe 0 ise oran YOK. */
  const pctOf = (a: number, b: number): number | null =>
    Math.round(b / 1000) === 0 ? null : ((a - b) / Math.abs(b)) * 100;

  /** "▲ +%75" — işaret METİNDİR (ekran okuyucu da okur), glif ve renk onu
   *  pekiştirir. Yüzde işaretinin yeri dile ait: TR önde, EN arkada. */
  const pctHtml = (a: number, b: number): string => {
    const p = pctOf(a, b);
    if (p === null) return "";
    const r = Math.round(p);
    if (r === 0) return `<span>${esc(t("pnl.pres.fig.level"))}</span>`;
    const cls = r > 0 ? "pos" : "neg";
    const g = r > 0 ? "▲" : "▼";
    /* İşaret yüzde işaretinin DIŞINDA: TR "+%75", EN "+75%" — başlıktaki
       hüküm cümlesinin yazımıyla aynı ("%+75" iki yüzeyde iki yazım olurdu). */
    const sign = r > 0 ? "+" : "−";
    return `<span class="${cls}"><span aria-hidden="true">${g} </span>${esc(
      t("pnl.pres.fig.pct", { sign, v: Math.abs(r) }),
    )}</span>`;
  };

  const lineLabel = (k: PnlStatementLine) =>
    PNL_STATEMENT_LINES.find((l) => l.key === k)?.label ?? k;

  /* ── Segment kimlikleri ── */

  const segName = (s: PnlStatementSegment) =>
    s.id === COMBINED_ID ? t("dash.pnl.stmt.combined") : s.name;
  const segments = st.segments.filter((s) => s.id !== COMBINED_ID);
  const combined = st.segments.find((s) => s.id === COMBINED_ID) ?? null;
  const parentName = (s: PnlStatementSegment) =>
    s.parent ? (segments.find((x) => x.id === s.parent)?.name ?? "") : "";
  const kids = (g: PnlStatementSegment) => segments.filter((s) => s.parent === g.id);
  /** Bölüm numarası: 01 birleşik, segmentler verinin sırasıyla 02'den. */
  const noOf = new Map<string, string>(segments.map((s, i) => [s.id, p2(i + 2)]));

  /* ── Kolonlar — slaydın sırası ── */
  type Col = { idx: number; kind: string; per: string; gs: boolean };
  const cols: Col[] = [
    { idx: I.actM, kind: t("dash.pnl.stmt.actual"), per: mTick, gs: false },
    { idx: I.budM, kind: t("dash.pnl.stmt.budget"), per: mTick, gs: false },
    { idx: I.actY, kind: t("pnl.pres.col.actualYtd"), per: fyT, gs: true },
    { idx: I.budY, kind: t("pnl.pres.col.budgetYtd"), per: fyT, gs: false },
    { idx: I.budFy, kind: t("dash.pnl.stmt.budget"), per: fyT, gs: true },
  ];
  /* Mali yılın son ayında sonraki ayın bütçesi başka bir yıla ait ve
     veride `null` — kolon HİÇ çizilmez (Kompakt'ın kuralı). */
  if (st.nextMonthKey) {
    cols.push({ idx: I.budNext, kind: t("dash.pnl.stmt.budget"), per: nextTick, gs: true });
  }

  /* ── Sayfa üstü — yalnız baskıda ── */
  const runhead = (no: string) =>
    `<div class="runhead" aria-hidden="true"><svg class="mark"><use href="#tyroMark"/></svg><span>tyroTrade · ${esc(
      t("nav.emOverview"),
    )} · P&amp;L · ${esc(mTick)}</span><span class="runhead__c" lang="${lang}">${esc(
      t("fc.pres.confidential"),
    )}</span><span class="runhead__no">${esc(no)}</span></div>`;

  /* ── Başlıktaki hüküm — YTD vergi öncesi kâr, bütçeye göre ── */
  const verdict = (s: PnlStatementSegment): { cls: string; text: string } => {
    const a = s.values.ebt[I.actY];
    const b = s.values.ebt[I.budY];
    const p = pctOf(a, b);
    if (p === null) {
      return Math.round(a / 1000) === 0
        ? { cls: "", text: t("pnl.pres.verdict.empty") }
        : { cls: "", text: t("pnl.pres.verdict.noBudget", { amount: kText(a) }) };
    }
    const diff = a - b;
    const pct = Math.abs(Math.round(p));
    if (Math.round(diff / 1000) === 0) return { cls: "", text: t("pnl.pres.verdict.level") };
    return diff > 0
      ? { cls: "pos", text: t("pnl.pres.verdict.above", { amount: kText(diff), pct }) }
      : { cls: "neg", text: t("pnl.pres.verdict.below", { amount: kText(Math.abs(diff)), pct }) };
  };

  /* ── Gösterge bandı — dört kâr/gelir kademesi, YTD ── */
  const figs = (s: PnlStatementSegment) => {
    const cells = FIG_LINES.map((k) => {
      const a = s.values[k][I.actY];
      const b = s.values[k][I.budY];
      const c = cell(k, a);
      const bothZero = Math.round(a / 1000) === 0 && Math.round(b / 1000) === 0;
      /* ⚠️ ÇUBUK YALNIZ İKİ DEĞER DE POZİTİFKEN: bir zararı uzunluğuyla
         çizmek, eksi bir rakamı artı bir bütçenin yanında "neredeyse
         tuttu" diye okuturdu. Paydası olmayan çubuk yalandır. */
      const bars =
        a > 0 && b > 0
          ? (() => {
              const d = Math.max(a, b);
              const w = (v: number) => Math.max(1, Math.min(100, (v / d) * 100)).toFixed(1);
              return `<div class="pbars" aria-hidden="true"><span class="pb pb--a" style="width:${w(
                a,
              )}%"></span><span class="pb pb--b" style="width:${w(b)}%"></span></div>`;
            })()
          : "";
      const caption = bothZero
        ? esc(t("pnl.pres.fig.none"))
        : Math.round(b / 1000) === 0
          ? esc(t("pnl.pres.fig.noBudget"))
          : `${esc(t("pnl.pres.fig.budget", { v: kText(b) }))} · ${pctHtml(a, b)}`;
      return `<div class="fig">
        <p class="fig__l"><span lang="en">${esc(lineLabel(k))} · YTD</span><span class="u"> · ${esc(t("pnl.pres.unitShort"))}</span></p>
        <p class="fig__v${c.neg && JUDGE_LINES.has(k) ? " neg" : ""}">${c.html}</p>
        ${bars}
        <p class="fig__c">${caption}</p>
      </div>`;
    });
    return `<div class="figs" role="group" aria-label="${esc(t("pnl.pres.figsLabel"))}">${cells.join("")}</div>`;
  };

  /* ── Segment katkısı — YTD vergi öncesi kâr, gerçekleşen × bütçe ── */
  /** `owner` grafiğin kimin kırılımı olduğunu söyler — baskıda grafik
   *  tablonun ARKASINDAKİ sayfada durduğu için başlığı tek başına okunmalı. */
  const contrib = (rows: PnlStatementSegment[], owner: string) => {
    const title = `${owner} · ${t("pnl.pres.contribTitle")}`;
    const shown = rows.filter(
      (s) => Math.round(s.values.ebt[I.actY] / 1000) !== 0 || Math.round(s.values.ebt[I.budY] / 1000) !== 0,
    );
    if (shown.length < 2) return "";
    const vals = shown.flatMap((s) => [s.values.ebt[I.actY], s.values.ebt[I.budY]]);
    const pos = Math.max(0, ...vals);
    const neg = Math.max(0, ...vals.map((v) => -v));
    const span = pos + neg || 1;
    const axis = (neg / span) * 100;
    const bar = (v: number, cls: string) => {
      const w = (Math.abs(v) / span) * 100;
      if (w < 0.05) return "";
      const left = v < 0 ? axis - w : axis;
      return `<span class="${cls}" style="left:${left.toFixed(2)}%;width:${w.toFixed(2)}%"></span>`;
    };
    const line = (s: PnlStatementSegment) => {
      const a = s.values.ebt[I.actY];
      const b = s.values.ebt[I.budY];
      const cls = s.group ? " grp" : s.parent ? " sub" : "";
      return `<div class="cb${cls}">
        <span class="cb__n">${esc(s.name)}</span>
        <span class="cb__track" aria-hidden="true"><span class="cb__axis" style="left:${axis.toFixed(
          2,
        )}%"></span>${bar(b, "cb__b")}${bar(a, `cb__a${a < 0 ? " neg" : ""}`)}</span>
        <span class="cb__v${a < 0 ? " neg" : ""}">${esc(kCell(a))}</span>
        <span class="cb__w">${esc(kCell(b))}</span>
      </div>`;
    };
    return `<div class="contrib" role="group" aria-label="${esc(title)}">
      <div class="contrib__hd">
        <div>
          <p class="contrib__o">${esc(owner)}</p>
          <p class="contrib__t">${esc(t("pnl.pres.contribTitle"))}<span class="u"> · ${esc(t("pnl.pres.unitShort"))}</span></p>
        </div>
        <p class="contrib__lg"><span><i class="la"></i>${esc(t("pnl.pres.col.actualYtd"))}</span><span><i class="lb"></i>${esc(
          t("pnl.pres.col.budgetYtd"),
        )}</span></p>
      </div>
      <div class="cb hd" lang="${lang}"><span class="cb__n">${esc(t("dash.pnl.stmt.segment"))}</span><span></span><span class="cb__v">${esc(
        t("dash.pnl.stmt.actual"),
      )}</span><span class="cb__w">${esc(t("dash.pnl.stmt.budget"))}</span></div>
      ${shown.map(line).join("")}
    </div>`;
  };

  /* ── Slayt tablosu ── */
  const statementTable = (s: PnlStatementSegment, headId: string) => {
    const head2 = cols
      .map(
        (c) =>
          `<th scope="col" lang="${lang}"${c.gs ? ` class="gs"` : ""}>${esc(c.kind)}<span class="per">${esc(
            c.per,
          )}</span></th>`,
      )
      .join("");
    const body = PNL_STATEMENT_LINES.map(({ key, label }) => {
      const cls = key === "ebt" ? "tot" : SUB_LINES.has(key) ? "sub" : RESULT_LINES.has(key) ? "res" : "";
      const tds = cols
        .map((c) => {
          const v = cell(key, s.values[key][c.idx]);
          const k = [c.gs ? "gs" : "", v.neg && JUDGE_LINES.has(key) ? "neg" : ""].filter(Boolean).join(" ");
          return `<td${k ? ` class="${k}"` : ""}>${v.html}</td>`;
        })
        .join("");
      return `<tr${cls ? ` class="${cls}"` : ""}><th class="name" scope="row">${esc(label)}</th>${tds}</tr>`;
    }).join("");
    return `<div class="tblwrap" role="region" tabindex="0" aria-labelledby="${headId}">
      <table class="tbl stmt">
        <caption>${esc(t("pnl.pres.tableNote", { source: st.source }))}</caption>
        <colgroup><col style="width:24%">${cols.map(() => `<col>`).join("")}</colgroup>
        <thead>
          <tr class="band"><th class="name" rowspan="2" scope="col">${esc(t("dash.pnl.stmt.unit"))}</th><th colspan="${
            cols.length
          }" scope="colgroup">${esc(segName(s))}</th></tr>
          <tr>${head2}</tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>`;
  };

  /* ── Bir sayfa ── */
  /** `eyebrowHtml` HAZIR HTML: segment adı İngilizce bir özel ad ve kaş
   *  büyük harfle basılıyor — Türkçe belgede "Trading" → "TRADİNG" olmasın
   *  diye ad kendi `lang="en"` kutusunda. */
  const sheet = (s: PnlStatementSegment, no: string, eyebrowHtml: string, extra = "") => {
    const vd = verdict(s);
    const id = `s${no}`;
    return `<section class="sheet" id="${id}" aria-labelledby="${id}h">
      ${runhead(no)}
      <header class="sheet__head" id="${id}h">
        <div class="sheet__id">
          <span class="sheet__no">${no}</span>
          <div>
            <p class="eyebrow">${eyebrowHtml}</p>
            <h2>${esc(segName(s))}</h2>
            <p class="verdict ${vd.cls}">${esc(vd.text)}</p>
          </div>
        </div>
        <a class="backtop" href="#s01">${esc(t("fc.pres.backToOverview"))}</a>
      </header>
      ${figs(s)}
      ${statementTable(s, `${id}h`)}
      ${extra ? `<div class="segblock">${runhead(no)}${extra}</div>` : ""}
    </section>`;
  };

  /* Birleşik sayfanın hükmü: bütçesi olan segmentlerden kaçı YTD vergi
     öncesi kârda bütçenin üstünde. Ara toplam sayılmaz (çocukları zaten
     sayılıyor); bütçesi 0 olan segment oranı olmadığı için dışarıda. */
  const leaves = segments.filter((s) => !s.group);
  const budgeted = leaves.filter((s) => Math.round(s.values.ebt[I.budY] / 1000) !== 0);
  const above = budgeted.filter((s) => s.values.ebt[I.actY] >= s.values.ebt[I.budY]).length;
  const takeaway = budgeted.length
    ? `<p class="takeaway">${esc(t("pnl.pres.takeaway", { above, total: budgeted.length }))}</p>`
    : "";

  /* Birleşik sayfanın grafiği ÜST KADEMEYİ çizer: ara toplam tek satır,
     çocukları onun kendi sayfasında. İkisini birlikte çizmek aynı parayı
     iki çubukta gösterirdi. */
  const combinedSheet = combined
    ? sheet(
        combined,
        "01",
        esc(t("pnl.pres.combinedEyebrow", { month: mTick })),
        `${takeaway}${contrib(
          segments.filter((s) => !s.parent),
          segName(combined),
        )}`,
      )
    : "";

  const segmentSheets = segments
    .map((s) => {
      const no = noOf.get(s.id) ?? "";
      const eyebrow = s.group
        ? esc(t("pnl.pres.groupEyebrow", { month: mTick, n: kids(s).length }))
        : s.parent
          ? `<span lang="en">${esc(parentName(s))}</span> · ${esc(
              t("pnl.pres.deskEyebrow", { month: mTick }),
            )}`
          : esc(t("pnl.pres.deskEyebrow", { month: mTick }));
      const extra = s.group ? contrib(kids(s), s.name) : "";
      return sheet(s, no, eyebrow, extra);
    })
    .join("");

  /* ── İçindekiler ──
     ⚠️ ARA TOPLAM TEK SATIR, çocukları listelenmez — sabit gider
     raporunun kararı (2026-09-03, istek üzerine: alt liste kapağı
     uzatıyordu). Burada ara toplamın KENDİ sayfası var, satır ona bağlanır;
     sayaç kaç segmenti topladığını söyler ve numara boşluğunu (09-14)
     açıklar. */
  const tocLine = (s: PnlStatementSegment, extra = "") => {
    const no = s.id === COMBINED_ID ? "01" : (noOf.get(s.id) ?? "");
    return `<li><a href="#s${no}"><span class="no">${no}</span><span class="nm">${esc(segName(s))}${extra}</span></a></li>`;
  };
  const contents = [
    combined ? tocLine(combined) : "",
    ...segments
      .filter((s) => !s.parent)
      .map((s) =>
        s.group
          ? tocLine(s, `<span class="grpn">${esc(t("pnl.pres.tocGroupCount", { n: kids(s).length }))}</span>`)
          : tocLine(s),
      ),
  ].join("");

  /* ── Parametre kaydı ── */
  const paramRow = (label: string, value: string, note?: string) =>
    `<div><dt lang="${lang}">${esc(label)}</dt><dd>${value}${note ? `<small>${esc(note)}</small>` : ""}</dd></div>`;
  const params = [
    paramRow(t("pnl.pres.param.month"), esc(monthLong(st.monthKey, locale)), t("pnl.pres.param.fy", { fy: st.fy })),
    paramRow(t("pnl.pres.param.ytd"), esc(ytdSpan)),
    paramRow(t("pnl.pres.param.source"), esc(st.source)),
  ];
  if (preparedBy) params.push(paramRow(t("fc.pres.param.preparedBy"), esc(preparedBy)));

  const docName = pnlPresentationFileName(st, locale, t);
  const year = now.getFullYear();

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(docName)}</title>
<link rel="icon" href="${faviconDataUri(brand)}">
<style>${documentCss(brand)}${PNL_CSS}</style>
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
        <span class="tagline" lang="${lang}">${esc(t("app.tagline"))}</span>
      </div>
      <p class="org" lang="${lang}">${esc(t("fc.pres.org"))}</p>
      <h1 class="title">${esc(t("pnl.pres.coverTitle", { month: mTick }))}</h1>
      <p class="subtitle">${esc(t("pnl.pres.subtitle", { fy: st.fy }))}</p>

      <p class="eyebrow paramsHd" lang="${lang}">${esc(t("fc.pres.params"))}</p>
      <dl class="params">${params.join("")}</dl>

      <p class="eyebrow contentsHd" lang="${lang}">${esc(t("fc.pres.contents"))}</p>
      <nav class="contents" aria-label="${esc(t("fc.pres.tocLabel"))}"><ol>${contents}</ol></nav>

      <p class="classif" lang="${lang}">${esc(t("fc.pres.confidential"))}</p>
    </div>
  </header>

  ${combinedSheet}
  ${segmentSheets}

  <footer class="colophon">
    <div class="colophon__notes">
      <p class="legend">
        <span><i class="sw p"></i>${esc(t("pnl.pres.legend.pos"))}</span>
        <span><i class="sw n"></i>${esc(t("pnl.pres.legend.neg"))}</span>
      </p>
      <p class="cnote">${esc(t("pnl.pres.colophonNote", { source: st.source }))}</p>
      <p class="cnote">${esc(t("pnl.pres.generated", { at: stamp(now, locale) }))}</p>
    </div>
    <div class="colophon__sig">
      <p class="colophon__brand">
        <svg class="mark" aria-hidden="true"><use href="#tyroMark"/></svg>${WORDMARK}
      </p>
      <p>${esc(t("fc.pres.copyright", { year }))} · ${esc(t("fc.pres.org"))}</p>
      <p lang="${lang}">${esc(t("fc.pres.confidential"))}</p>
    </div>
  </footer>
</div>
</body>
</html>`;
}
