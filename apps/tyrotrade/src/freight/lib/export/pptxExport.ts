import { variancePctOf } from "@/freight/lib/selectors/fixedCostsPnl";
import { presentationSpanLabel } from "@/freight/lib/export/presentationExport";
import { formatDate } from "@/freight/lib/format";
import type { PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { groupByParent } from "@/freight/data/costCenterGroups";
import type { GuardedBrand } from "@/freight/lib/export/brandInk";
import { buildZip, type ZipEntry } from "@/freight/lib/export/zip";
import type { PresentationMeta } from "@/freight/lib/export/presentationExport";

/**
 * SABİT GİDERLER — POWERPOINT ÇIKTISI (.pptx).
 *
 * ─── NEDEN ELDE YAZILDI ──────────────────────────────────────────────────
 *
 * `.pptx` bir ZIP içinde OOXML. Bunun için bir kütüphane (pptxgenjs ~1 MB)
 * eklemek, yalnız "Sunum → PowerPoint" diyen kullanıcıya inen bir parça
 * bile olsa `route-chunks` bütçesini zorlardı. Üretilen paket 20 küsur
 * küçük XML dosyası; yazıcısı `zip.ts` ile birlikte ~25 KB kaynak.
 *
 * ─── HTML SÜRÜMÜYLE İLİŞKİSİ ─────────────────────────────────────────────
 *
 * AYNI VERİ, AYNI KARARLAR: aynı `PnlSummary` dilimi, aynı gruplama
 * (TRADING CO), aynı kolonlar, aynı fark yönü, aynı para birimi kuralı
 * (glif hücrede değil başlıkta). Farklı olan yalnız TAŞIYICI: orada akan
 * bir belge, burada sayfalanmış slaytlar.
 *
 * Slayt düzeni istek üzerine: kapak · genel özet · her maliyet merkezi
 * için AYRI sayfa.
 *
 * ─── OOXML TUZAKLARI (hepsi ölçülerek bulundu) ───────────────────────────
 *
 * ⚠️ EMU: 1 inç = 914.400. 16:9 slayt 12.192.000 × 6.858.000.
 * ⚠️ Punto `sz` YÜZDE BİR punto: 18pt → `sz="1800"`.
 * ⚠️ Renk `srgbClr` ve BAŞINDA `#` YOK — "0B1220".
 * ⚠️ Her slaytın kendi `_rels` dosyası olmak ZORUNDA (layout ilişkisi);
 *    yoksa PowerPoint paketi onarılamaz bulur.
 * ⚠️ `[Content_Types].xml` her parçayı ADIYLA saymalı: eksik bir slayt
 *    girdisi dosyayı sessizce bozuk yapar.
 */

/* ─────────── Ölçüler ─────────── */

const EMU = 914400;
const W = 12192000; // 13.333"
const H = 6858000; // 7.5"
const M = Math.round(0.55 * EMU); // kenar boşluğu

/* ─────────── XML yardımcıları ─────────── */

/** ⚠️ XML kaçışı — merkez ve kategori adları ERP'den geliyor ve `&`
 *  taşıyabiliyor ("VENEZ - TRAVEL & HOSPITALITY"). Kaçırılmazsa PowerPoint
 *  dosyayı hiç açmaz. */
const x = (s: string): string =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** Renk: "#0B1220" ya da "rgb(11,18,32)" → "0B1220". */
function hex6(color: string): string {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(color);
  if (m) {
    const h = (n: string) =>
      Math.round(Number(n)).toString(16).padStart(2, "0").toUpperCase();
    return `${h(m[1])}${h(m[2])}${h(m[3])}`;
  }
  const c = color.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(c))
    return c
      .split("")
      .map((ch) => ch + ch)
      .join("")
      .toUpperCase();
  return /^[0-9a-f]{6}$/i.test(c) ? c.toUpperCase() : "000000";
}

interface TextOpts {
  size?: number;
  bold?: boolean;
  color?: string;
  align?: "l" | "ctr" | "r";
  spc?: number;
  caps?: boolean;
}

/** Tek paragraflık metin çalıştırması. */
function run(text: string, o: TextOpts = {}): string {
  const props =
    `sz="${Math.round((o.size ?? 12) * 100)}" b="${o.bold ? 1 : 0}"` +
    (o.spc ? ` spc="${o.spc}"` : "") +
    (o.caps ? ` cap="all"` : "");
  return (
    `<a:p><a:pPr algn="${o.align ?? "l"}"/>` +
    `<a:r><a:rPr lang="en-US" ${props}>` +
    `<a:solidFill><a:srgbClr val="${hex6(o.color ?? "#0B1220")}"/></a:solidFill>` +
    `<a:latin typeface="Segoe UI"/></a:rPr><a:t>${x(text)}</a:t></a:r></a:p>`
  );
}

/** Konumlanmış metin kutusu. */
function textBox(
  id: number,
  name: string,
  box: { x: number; y: number; w: number; h: number },
  paragraphs: string,
): string {
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${x(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.w}" cy="${box.h}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>` +
    `<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:spAutoFit/></a:bodyPr>` +
    `<a:lstStyle/>${paragraphs}</p:txBody></p:sp>`
  );
}

/** Dolu dikdörtgen — kapak şeridi ve bölüm kuralları. */
function rect(
  id: number,
  box: { x: number; y: number; w: number; h: number },
  fill: string,
): string {
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Rule ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.w}" cy="${box.h}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
    `<a:solidFill><a:srgbClr val="${hex6(fill)}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr>` +
    `<p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody></p:sp>`
  );
}

/* ─────────── Tablo ─────────── */

export interface TableCol {
  label: string;
  /** Kolon genişliği EMU. */
  w: number;
  align?: "l" | "r";
}

export interface TableCell {
  text: string;
  align?: "l" | "r";
  bold?: boolean;
  color?: string;
}

/**
 * `a:tbl` grafik çerçevesi.
 *
 * ⚠️ SATIR YÜKSEKLİĞİ (`h`) BİR TAVAN DEĞİL TABAN: PowerPoint metin
 * sığmazsa satırı büyütür. Bu yüzden satır sayısı × yükseklik slaytı
 * taşırsa taşma GÖRÜNMEZ değil, slayttan dışarı çıkar — çağıran satır
 * sayısını sınırlamak zorunda.
 *
 * Başlık satırı dolgu taşımaz: kural (alt kenarlık) ve marka mürekkebi
 * ayrımı yapıyor — HTML sürümüyle aynı karar.
 */
function table(
  id: number,
  box: { x: number; y: number; w: number; h: number },
  cols: readonly TableCol[],
  rows: readonly (readonly TableCell[])[],
  brandInk: string,
  opts: { headSize?: number; bodySize?: number; rowH?: number } = {},
): string {
  const headSize = opts.headSize ?? 9;
  const bodySize = opts.bodySize ?? 10;
  const rowH = opts.rowH ?? Math.round(0.26 * EMU);
  const LINE = "E2E3E4";

  const cell = (c: TableCell, isHead: boolean, lastRow: boolean) => {
    const align = c.align ?? "l";
    const body =
      `<a:p><a:pPr algn="${align === "r" ? "r" : "l"}"/>` +
      `<a:r><a:rPr lang="en-US" sz="${Math.round((isHead ? headSize : bodySize) * 100)}" ` +
      `b="${c.bold || isHead ? 1 : 0}"${isHead ? ' spc="120" cap="all"' : ""}>` +
      `<a:solidFill><a:srgbClr val="${hex6(c.color ?? (isHead ? brandInk : "#0B1220"))}"/></a:solidFill>` +
      `<a:latin typeface="Segoe UI"/></a:rPr><a:t>${x(c.text)}</a:t></a:r></a:p>`;
    const bottom = isHead
      ? `<a:lnB w="19050" cap="flat"><a:solidFill><a:srgbClr val="${hex6(brandInk)}"/></a:solidFill></a:lnB>`
      : lastRow
        ? `<a:lnB w="12700" cap="flat"><a:solidFill><a:srgbClr val="C9CBCE"/></a:solidFill></a:lnB>`
        : `<a:lnB w="6350" cap="flat"><a:solidFill><a:srgbClr val="${LINE}"/></a:solidFill></a:lnB>`;
    return (
      `<a:tc><a:txBody><a:bodyPr lIns="45720" rIns="45720" tIns="27432" bIns="27432"/>` +
      `<a:lstStyle/>${body}</a:txBody>` +
      `<a:tcPr marL="45720" marR="45720" marT="27432" marB="27432" anchor="ctr">${bottom}<a:noFill/></a:tcPr></a:tc>`
    );
  };

  const grid = cols.map((c) => `<a:gridCol w="${c.w}"/>`).join("");
  const head =
    `<a:tr h="${rowH}">` +
    cols.map((c) => cell({ text: c.label, align: c.align }, true, false)).join("") +
    `</a:tr>`;
  const body = rows
    .map(
      (r, i) =>
        `<a:tr h="${rowH}">` +
        r.map((c) => cell(c, false, i === rows.length - 1)).join("") +
        `</a:tr>`,
    )
    .join("");

  return (
    `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="Table ${id}"/>` +
    `<p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>` +
    `<p:xfrm><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.w}" cy="${box.h}"/></p:xfrm>` +
    `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">` +
    `<a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${grid}</a:tblGrid>${head}${body}</a:tbl>` +
    `</a:graphicData></a:graphic></p:graphicFrame>`
  );
}

/* ─────────── Slayt kabuğu ─────────── */

function slide(shapes: string): string {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
    `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
    `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
    `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/>` +
    `<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
    shapes +
    `</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
  );
}

/**
 * MARKA İŞARETİ — PNG, base64 gömülü.
 *
 * ─── NEDEN RASTER ────────────────────────────────────────────────────────
 *
 * DrawingML SVG yolu KABUL ETMEZ; vektör istemek a çevirmek
 * demek (`a:custGeom`), o da SVG bezier verisini elle ayrıştıran bir dönüştürücü. PNG
 * hem doğru hem küçük: 512×512, 27 KB, tembel parçanın içinde.
 *
 * ⚠️ KAYNAK `TyroLogo.jsx` DOSYASIDIR. Görüntü, o dosyadaki DÖRT yoldan ve
 * varsayılan palet renklerinden headless tarayıcıyla üretildi. Logo
 * değişirse bu sabit de yeniden üretilmeli — SVG'yi 512px'te açıp
 * ekran görüntüsü almak yeterli.
 *
 * ⚠️ Sabit paletle basılır: PPTX'te CSS değişkeni yok ve slayt beyaz
 * kâğıt. Koyu temada çıktı alan kullanıcı da aynı işareti görür.
 */
const LOGO_PNG_B64 =
  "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" +
  "AAAGSURBVAMA877b6CFsd6MAAAAASUVORK5CYII=";

/* ─────────── Sabit paket parçaları ─────────── */

const THEME = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="tyroTrade">
<a:themeElements>
<a:clrScheme name="tyroTrade"><a:dk1><a:srgbClr val="0B1220"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
<a:dk2><a:srgbClr val="414651"/></a:dk2><a:lt2><a:srgbClr val="F5F6F6"/></a:lt2>
<a:accent1><a:srgbClr val="0077B6"/></a:accent1><a:accent2><a:srgbClr val="0B6B3D"/></a:accent2>
<a:accent3><a:srgbClr val="A2231D"/></a:accent3><a:accent4><a:srgbClr val="797D84"/></a:accent4>
<a:accent5><a:srgbClr val="91949B"/></a:accent5><a:accent6><a:srgbClr val="C9CBCE"/></a:accent6>
<a:hlink><a:srgbClr val="0077B6"/></a:hlink><a:folHlink><a:srgbClr val="797D84"/></a:folHlink></a:clrScheme>
<a:fontScheme name="tyroTrade"><a:majorFont><a:latin typeface="Segoe UI"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
<a:minorFont><a:latin typeface="Segoe UI"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
<a:fmtScheme name="tyroTrade">
<a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
</a:fmtScheme></a:themeElements></a:theme>`;

const SLIDE_MASTER = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`;

const SLIDE_LAYOUT = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
<p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

const RELS_ROOT = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;

const RELS_MASTER = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;

const RELS_LAYOUT = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;

const RELS_SLIDE = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;

/** Resim taşıyan slaytın ilişkileri — `rId2` medya parçasına bakar.
 *  ⚠️ Resim kullanan HER slaytın kendi rels'inde bu girdi olmak ZORUNDA;
 *  eksikse PowerPoint dosyayı onarılamaz bulur. */
const RELS_SLIDE_PIC = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>
</Relationships>`;

/** base64 → bayt. Paket içine PNG'yi İKİLİ olarak koyuyoruz; OOXML
 *  medya parçaları base64 kabul etmez. */
function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** Slayta konumlanmış resim. `r:embed` slaytın kendi rels'indeki kimlik. */
function picture(id: number, rId: string, box: { x: number; y: number; w: number; h: number }): string {
  return (
    `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="tyroTrade"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>` +
    `<p:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>` +
    `<p:spPr><a:xfrm><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.w}" cy="${box.h}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`
  );
}

/** İki mürekkepli kelime markası: "tyro" + marka renginde "Trade". */
function wordmark(id: number, box: { x: number; y: number; w: number; h: number }, brandInk: string, size = 16): string {
  const rpr = (color: string) =>
    `<a:rPr lang="en-US" sz="${Math.round(size * 100)}" b="1" spc="-30">` +
    `<a:solidFill><a:srgbClr val="${hex6(color)}"/></a:solidFill>` +
    `<a:latin typeface="Segoe UI"/></a:rPr>`;
  const para =
    `<a:p><a:pPr algn="l"/>` +
    `<a:r>${rpr("#0B1220")}<a:t>tyro</a:t></a:r>` +
    `<a:r>${rpr(brandInk)}<a:t>Trade</a:t></a:r></a:p>`;
  return textBox(id, "Wordmark", box, para);
}

/* ─────────── Belge ─────────── */

export interface PptxInput {
  summary: PnlSummary;
  from: string;
  to: string;
  brand: GuardedBrand;
  /**
   * Pencere TEK takvim ayıysa bütçe kolonunun başlığı "Aylık Bütçe",
   * değilse "Dönem Bütçesi" — EKRANDAKİ tablonun kuralının aynısı
   * (`budgetWindow.singleMonth`). Burada `from`/`to`dan yeniden
   * türetilmiyor: tek kaynak sayfanın penceresi, ikinci bir türetme
   * yuvarlama kuralı değişince sunumu ekrandan sessizce ayrıştırırdı.
   */
  singleMonth?: boolean;
  locale: string;
  t: (k: string, vars?: Record<string, string | number>) => string;
  /** "FORECASTED" bölümünün satırları — boşsa bölüm hiç çizilmez. */
  /** Sonraki ayın ÖZETİ — künyeden hemen önceki slayt. Boşsa çizilmez. */
  nextSummary?: PnlSummary | null;
  /** Öngörünün ait olduğu ay — rapor ayının BİR SONRASI (`YYYY-MM-01`). */
  forecastMonth?: string;
  meta: PresentationMeta;
}

export function buildPptx(input: PptxInput): Blob {
  const { summary, from, to, brand, locale, t, meta, nextSummary = null, forecastMonth = "", singleMonth = false } = input;
  /** Bütçe kolonunun başlığı — ekrandaki `budgetLabel` ile aynı kural. */
  const budgetLabel = t(singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod");
  const loc = locale === "tr" ? "tr-TR" : "en-US";
  const fmt = new Intl.NumberFormat(loc, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const num = new Intl.NumberFormat(loc);
  /* Muhasebe biçimi — HTML sürümüyle aynı: negatif parantezde, para birimi
     glifi HÜCREDE YOK (kolon başlığı USD diyor). */
  const money = (v: number): string => {
    const n = Math.round(v);
    const body = num.format(Math.abs(n));
    return n < 0 ? `(${body})` : body;
  };
  const pct = (v: number | null): string => (v === null ? "—" : `${Math.round(v)}%`);
  const period = `${formatDate(from)} – ${formatDate(to)}`;
  /* Kapak başlığı — dosya adıyla ve HTML kapağıyla AYNI kaynak. */
  const hasNext = Boolean(nextSummary && nextSummary.centers.length > 0);
  const coverSpan = presentationSpanLabel(from, to, locale, t, hasNext ? forecastMonth : undefined);

  const INK = "#0B1220";
  const MUT = "#797D84";
  const POS = "#0B6B3D";
  const NEG = "#A2231D";
  const toneColor = (v: number) => (v < 0 ? NEG : v > 0 ? POS : INK);

  const centers = summary.centers;
  const tot = summary.totals;
  const noBase = tot.periodBudgetUsd <= 0;

  const slides: string[] = [];

  /* ── 1. KAPAK ── */
  {
    const shapes: string[] = [
      rect(2, { x: 0, y: 0, w: W, h: Math.round(0.06 * EMU) }, brand.band1),
      /* KÜNYE ÇUBUĞU — HTML kapağıyla aynı sıra: işaret → kelime markası.
         Resim slaytın kendi rels'inden geliyor (rId2); yalnız kapak ve
         künye slaytları resim taşıdığı için ötekilerin rels'i sade kalır. */
      picture(30, "rId2", {
        x: M,
        y: Math.round(0.55 * EMU),
        w: Math.round(0.42 * EMU),
        h: Math.round(0.42 * EMU),
      }),
      wordmark(31, { x: M + Math.round(0.54 * EMU), y: Math.round(0.63 * EMU), w: Math.round(3 * EMU), h: Math.round(0.32 * EMU) }, brand.brandInk, 17),
      textBox(3, "Org", { x: M, y: Math.round(1.5 * EMU), w: W - 2 * M, h: Math.round(0.3 * EMU) },
        run(t("fc.pres.org"), { size: 11, bold: true, color: brand.brand, spc: 300, caps: true })),
      /* Kapak başlığı DÖNEMİ söyler, dosya adıyla AYNI kaynaktan
         (`presentationSpanLabel`) — HTML kapağıyla da birebir aynı.
         Belgenin NE olduğu alt satıra indi. */
      textBox(4, "Title", { x: M, y: Math.round(1.9 * EMU), w: W - 2 * M, h: Math.round(1.1 * EMU) },
        run(coverSpan, { size: 36, bold: true, color: INK })),
      textBox(5, "Subtitle", { x: M, y: Math.round(3.0 * EMU), w: W - 2 * M, h: Math.round(0.5 * EMU) },
        run(`${t("fc.pres.fileName")} · ${t("fc.pres.subtitle")}`, { size: 15, color: "#414651" })),
      rect(6, { x: M, y: Math.round(3.75 * EMU), w: W - 2 * M, h: 12700 }, "#C9CBCE"),
    ];
    /* Parametreler kapakta TEK SATIR: slaytta HTML'deki gibi bir kayıt
       tablosu okunmaz, kapak bir başlık sayfasıdır. */
    const params = [
      /* ⚠️ HTML kapağıyla AYNI İKİ SATIR: merkez sayacı ve para birimi
         kaldırıldı (istek üzerine). Para birimi her tutar kolonunun
         `USD` kaşında, merkez sayısı içindekilerde zaten yazıyor; kapakta
         tekrar etmek okunacak rakam sayısını artırıyordu. HTML'de bir
         tur önce yapılmıştı, PPTX geride kalmıştı. */
      `${t("fc.pres.param.period")}: ${period}`,
      `${t("fc.pres.param.transactions")}: ${num.format(summary.transactionCount)}`,
    ].join("   ·   ");
    shapes.push(
      textBox(7, "Params", { x: M, y: Math.round(3.95 * EMU), w: W - 2 * M, h: Math.round(0.4 * EMU) },
        run(params, { size: 11, color: MUT })),
      textBox(8, "Prepared", { x: M, y: Math.round(6.35 * EMU), w: W - 2 * M, h: Math.round(0.35 * EMU) },
        run(
          [meta.preparedBy ? `${t("fc.pres.param.preparedBy")}: ${meta.preparedBy}` : "", t("fc.pres.confidential")]
            .filter(Boolean)
            .join("   ·   "),
          { size: 9, color: MUT, caps: true, spc: 120 },
        )),
    );
    slides.push(slide(shapes.join("")));
  }

  /* ── 2. GENEL ÖZET ── */
  {
    /* Ekrandaki tablo TRADING CO altında grupluyor; sunum da öyle
       gruplamak ZORUNDA, yoksa aynı veri iki yerde iki kırılımda
       görünürdü (HTML sürümünde de aynı karar). */
    const grouped = groupByParent(centers, (c) => c.costCenter);
    const rows: TableCell[][] = [];
    for (const node of grouped) {
      if (node.kind === "item") {
        const c = node.item;
        rows.push([
          { text: c.costCenter },
          { text: money(c.periodBudgetUsd), align: "r" },
          { text: money(c.projectedUsd), align: "r" },
          { text: money(c.actualUsd), align: "r" },
          { text: money(c.varianceUsd), align: "r", color: toneColor(c.varianceUsd) },
          { text: pct(c.variancePct), align: "r", color: toneColor(c.varianceUsd) },
        ]);
        continue;
      }
      const g = node.items.reduce(
        (a, c) => ({
          b: a.b + c.periodBudgetUsd,
          j: a.j + c.projectedUsd,
          x: a.x + c.actualUsd,
        }),
        { b: 0, j: 0, x: 0 },
      );
      /* ⚠️ Fark ekranla AYNI formül: bütçe − planlanan − gerçekleşen. */
      const v = g.b - g.j - g.x;
      const p = variancePctOf(g.b, v);
      rows.push([
        { text: node.name, bold: true },
        { text: money(g.b), align: "r", bold: true },
        { text: money(g.j), align: "r", bold: true },
        { text: money(g.x), align: "r", bold: true },
        { text: money(v), align: "r", bold: true, color: toneColor(v) },
        { text: pct(p), align: "r", bold: true, color: toneColor(v) },
      ]);
      for (const c of node.items)
        rows.push([
          { text: `    ${c.costCenter}`, color: "#414651" },
          { text: money(c.periodBudgetUsd), align: "r" },
          { text: money(c.projectedUsd), align: "r" },
          { text: money(c.actualUsd), align: "r" },
          { text: money(c.varianceUsd), align: "r", color: toneColor(c.varianceUsd) },
          { text: pct(c.variancePct), align: "r", color: toneColor(c.varianceUsd) },
        ]);
    }
    rows.push([
      { text: t(meta.query.trim() ? "fc.pnl.totalFiltered" : "fc.pnl.total"), bold: true },
      { text: money(tot.periodBudgetUsd), align: "r", bold: true },
      { text: money(tot.projectedUsd), align: "r", bold: true },
      { text: money(tot.actualUsd), align: "r", bold: true },
      { text: noBase ? "—" : money(tot.varianceUsd), align: "r", bold: true, color: toneColor(tot.varianceUsd) },
      { text: noBase ? "—" : pct(tot.variancePct), align: "r", bold: true, color: toneColor(tot.varianceUsd) },
    ]);

    /* ⚠️ Sayısal kolon BEŞE çıktı (Planlanan eklendi) ve iz genişliği
       1,75" → 1,5"a indi: beş kolon eski genişlikte 8,75" tutuyor ve ad
       kolonuna 3,48" bırakıyordu — merkez adları oraya sığmıyor. */
    const sw = Math.round(1.5 * EMU);
    const nameW = Math.round(W - 2 * M - 5 * sw);
    const cols: TableCol[] = [
      { label: t("fc.pnl.col.label"), w: nameW },
      { label: `${budgetLabel} · USD`, w: sw, align: "r" },
      { label: `${t("fc.pnl.col.projected")} · USD`, w: sw, align: "r" },
      { label: `${t("fc.pnl.col.actual")} · USD`, w: sw, align: "r" },
      { label: `${t("fc.pnl.col.variance")} · USD`, w: sw, align: "r" },
      { label: t("fc.pnl.col.variancePct"), w: sw, align: "r" },
    ];
    /* ⚠️ Satır yüksekliği satır sayısına göre daralır: 30 satır sabit
       0.26" ile slayttan taşardı. Taban 0.16" — altına inince metin
       kendiliğinden büyütüp yine taşırır, o yüzden daha aşağı inilmiyor. */
    const avail = Math.round(4.55 * EMU);
    const rowH = Math.max(Math.round(0.16 * EMU), Math.floor(avail / (rows.length + 1)));
    slides.push(
      slide(
        [
          slideHead(t("fc.pres.summaryEyebrow"), t("fc.pres.summary"), period, brand.brand),
          table(10, { x: M, y: Math.round(1.35 * EMU), w: W - 2 * M, h: avail }, cols, rows, brand.brand, {
            rowH,
            bodySize: rows.length > 18 ? 8.5 : 10,
            headSize: 8.5,
          }),
        ].join(""),
      ),
    );
  }

  /* ── 3+. HER MALİYET MERKEZİ AYRI SAYFA ── */
  for (const c of centers) {
    const rows: TableCell[][] = c.categories.map((cat) => [
      { text: categoryLabel(cat.category) },
      { text: money(cat.periodBudgetUsd), align: "r" },
      { text: money(cat.projectedUsd), align: "r" },
      { text: money(cat.actualUsd), align: "r" },
      { text: money(cat.varianceUsd), align: "r", color: toneColor(cat.varianceUsd) },
      { text: pct(cat.variancePct), align: "r", color: toneColor(cat.varianceUsd) },
    ]);
    rows.push([
      { text: t("fc.pnl.total"), bold: true },
      { text: money(c.periodBudgetUsd), align: "r", bold: true },
      { text: money(c.projectedUsd), align: "r", bold: true },
      { text: money(c.actualUsd), align: "r", bold: true },
      { text: money(c.varianceUsd), align: "r", bold: true, color: toneColor(c.varianceUsd) },
      { text: pct(c.variancePct), align: "r", bold: true, color: toneColor(c.varianceUsd) },
    ]);

    const cw = Math.round(1.6 * EMU);
    const nameW = Math.round(W - 2 * M - 5 * cw);
    const cols: TableCol[] = [
      { label: t("fc.budget.col.category"), w: nameW },
      { label: `${budgetLabel} · USD`, w: cw, align: "r" },
      { label: `${t("fc.pnl.col.projected")} · USD`, w: cw, align: "r" },
      { label: `${t("fc.pnl.col.actual")} · USD`, w: cw, align: "r" },
      { label: `${t("fc.pnl.col.variance")} · USD`, w: cw, align: "r" },
      { label: t("fc.pnl.col.variancePct"), w: cw, align: "r" },
    ];

    const shapes = [slideHead(t("fc.pres.centerEyebrow"), c.costCenter, period, brand.brand)];
    /* Kategorisi olmayan merkezde tablo YERİNE tek cümle: boş bir tablo
       "harcama olmadı" ile "veri gelmedi"yi ayırt ettirmiyor. */
    if (c.categories.length === 0) {
      shapes.push(
        textBox(11, "Empty", { x: M, y: Math.round(1.6 * EMU), w: W - 2 * M, h: Math.round(0.5 * EMU) },
          run(t("fc.pres.noCategory"), { size: 12, color: MUT })),
      );
    } else {
      shapes.push(
        figStrip(c.periodBudgetUsd, c.projectedUsd, c.actualUsd, c.varianceUsd, c.variancePct, {
          money, pct, t, budgetLabel, ink: INK, mut: MUT, tone: toneColor,
        }),
        table(12, { x: M, y: Math.round(2.5 * EMU), w: W - 2 * M, h: Math.round(3.4 * EMU) }, cols, rows, brand.brand),
      );
    }
    slides.push(slide(shapes.join("")));
  }

  /* ── ÖNGÖRÜ SLAYDI — künyeden hemen ÖNCE ──────────────────────────
     Satır kümesi PLANDAN gelir; boşsa slayt hiç eklenmez. Formül ve
     bölüm `nextSummary`den kurulur. */
  if (nextSummary && nextSummary.centers.length > 0) {
    /* Raporun ÖZET slaydının birebir aynısı, sonraki ay için: aynı
       kolonlar, aynı üst-merkez gruplaması, aynı fark kuralı. Eski
       "ÖNGÖRÜ" tablosu (kalan bütçe · plan · kalan) kaldırıldı
       (2026-09-04, istek üzerine).
       ⚠️ Kategori kırılımı BURADA YOK: slaytta açılır blok diye bir şey
       yok ve satır sayısı zaten tavanlı — kırılım HTML'de. */
    const monthText = new Date(`${forecastMonth || from}T00:00:00`).toLocaleDateString(loc, {
      month: "long",
      year: "numeric",
    });
    const nt = nextSummary.totals;
    const sw = Math.round(1.5 * EMU);
    const cols: TableCol[] = [
      { label: t("fc.pnl.col.label"), w: Math.round(W - 2 * M - 5 * sw) },
      { label: `${budgetLabel} · USD`, w: sw, align: "r" },
      { label: `${t("fc.pnl.col.projected")} · USD`, w: sw, align: "r" },
      { label: `${t("fc.pnl.col.actual")} · USD`, w: sw, align: "r" },
      { label: `${t("fc.pnl.col.variance")} · USD`, w: sw, align: "r" },
      { label: t("fc.pnl.col.variancePct"), w: sw, align: "r" },
    ];
    const rows: TableCell[][] = [];
    for (const node of groupByParent(nextSummary.centers, (c) => c.costCenter)) {
      if (node.kind === "item") {
        const c = node.item;
        rows.push([
          { text: c.costCenter },
          { text: money(c.periodBudgetUsd), align: "r" },
          { text: money(c.projectedUsd), align: "r" },
          { text: money(c.actualUsd), align: "r" },
          { text: money(c.varianceUsd), align: "r", color: toneColor(c.varianceUsd) },
          { text: pct(c.variancePct), align: "r", color: toneColor(c.varianceUsd) },
        ]);
        continue;
      }
      const g = node.items.reduce(
        (a, c) => ({
          b: a.b + c.periodBudgetUsd,
          j: a.j + c.projectedUsd,
          x: a.x + c.actualUsd,
        }),
        { b: 0, j: 0, x: 0 },
      );
      const v = g.b - g.j - g.x;
      const pp = variancePctOf(g.b, v);
      rows.push([
        { text: node.name, bold: true },
        { text: money(g.b), align: "r", bold: true },
        { text: money(g.j), align: "r", bold: true },
        { text: money(g.x), align: "r", bold: true },
        { text: money(v), align: "r", bold: true, color: toneColor(v) },
        { text: pct(pp), align: "r", bold: true, color: toneColor(v) },
      ]);
      for (const c of node.items)
        rows.push([
          { text: `    ${c.costCenter}`, color: "#414651" },
          { text: money(c.periodBudgetUsd), align: "r" },
          { text: money(c.projectedUsd), align: "r" },
          { text: money(c.actualUsd), align: "r" },
          { text: money(c.varianceUsd), align: "r", color: toneColor(c.varianceUsd) },
          { text: pct(c.variancePct), align: "r", color: toneColor(c.varianceUsd) },
        ]);
    }
    rows.push([
      { text: t("fc.pnl.total"), bold: true },
      { text: money(nt.periodBudgetUsd), align: "r", bold: true },
      { text: money(nt.projectedUsd), align: "r", bold: true },
      { text: money(nt.actualUsd), align: "r", bold: true },
      { text: money(nt.varianceUsd), align: "r", bold: true, color: toneColor(nt.varianceUsd) },
      { text: pct(nt.variancePct), align: "r", bold: true, color: toneColor(nt.varianceUsd) },
    ]);
    const avail = Math.round(4.2 * EMU);
    const rowH = Math.max(Math.round(0.16 * EMU), Math.floor(avail / (rows.length + 1)));
    slides.push(
      slide(
        [
          slideHead(
            t("fc.pres.next.lead"),
            t("fc.pres.next.title", { month: monthText }),
            period,
            brand.brand,
          ),
          table(60, { x: M, y: Math.round(1.35 * EMU), w: W - 2 * M, h: avail }, cols, rows, brand.brand, {
            rowH,
            headSize: 8,
            bodySize: rows.length > 18 ? 8.5 : 10,
          }),
          textBox(61, "NextNote", { x: M, y: Math.round(5.75 * EMU), w: W - 2 * M, h: Math.round(0.5 * EMU) },
            run(t("fc.pres.next.note"), { size: 8.5, color: MUT }),
          ),
        ].join(""),
      ),
    );
  }

  /* ── SON: KÜNYE SLAYDI ── */
  {
    const y0 = Math.round(2.4 * EMU);
    slides.push(
      slide(
        [
          rect(2, { x: 0, y: H - Math.round(0.06 * EMU), w: W, h: Math.round(0.06 * EMU) }, brand.band1),
          picture(30, "rId2", { x: M, y: y0, w: Math.round(0.6 * EMU), h: Math.round(0.6 * EMU) }),
          wordmark(31, { x: M + Math.round(0.76 * EMU), y: y0 + Math.round(0.16 * EMU), w: Math.round(3 * EMU), h: Math.round(0.36 * EMU) }, brand.brandInk, 20),
          rect(32, { x: M, y: y0 + Math.round(0.95 * EMU), w: Math.round(3 * EMU), h: 19050 }, "#0B1220"),
          textBox(33, "Legal", { x: M, y: y0 + Math.round(1.15 * EMU), w: Math.round(7 * EMU), h: Math.round(1.4 * EMU) },
            [
              run(`${t("fc.pres.copyright", { year: new Date().getFullYear() })}  ·  ${t("fc.pres.org")}`, { size: 12, color: INK }),
              run(t("fc.pres.confidential"), { size: 9, bold: true, color: MUT, spc: 150, caps: true }),
              run(t("fc.pres.varianceNote"), { size: 10, color: MUT }),
            ].join(""),
          ),
          textBox(34, "Period", { x: Math.round(W - M - 4 * EMU), y: y0 + Math.round(1.15 * EMU), w: Math.round(4 * EMU), h: Math.round(0.6 * EMU) },
            [
              run(period, { size: 11, color: INK, align: "r" }),
              run(meta.preparedBy ? `${t("fc.pres.param.preparedBy")}: ${meta.preparedBy}` : "", { size: 10, color: MUT, align: "r" }),
            ].join(""),
          ),
        ].join(""),
      ),
    );
  }

  /* ── Paket ── */
  const n = slides.length;
  /* Resim YALNIZ kapak (1) ve künye (son) slaytlarında; ötekilerin rels'i
     sade kalsın diye kimlikleri burada tutuluyor. */
  const picSlides = new Set<number>([0, slides.length - 1]);
  const entries: ZipEntry[] = [
    {
      path: "[Content_Types].xml",
      data:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Default Extension="png" ContentType="image/png"/>` +
        `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>` +
        `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>` +
        `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>` +
        `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>` +
        slides
          .map(
            (_, i) =>
              `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
          )
          .join("") +
        `</Types>`,
    },
    { path: "_rels/.rels", data: RELS_ROOT },
    { path: "ppt/theme/theme1.xml", data: THEME },
    { path: "ppt/slideMasters/slideMaster1.xml", data: SLIDE_MASTER },
    { path: "ppt/slideMasters/_rels/slideMaster1.xml.rels", data: RELS_MASTER },
    { path: "ppt/slideLayouts/slideLayout1.xml", data: SLIDE_LAYOUT },
    { path: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", data: RELS_LAYOUT },
    {
      path: "ppt/presentation.xml",
      data:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
        `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
        `<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>` +
        `<p:sldIdLst>` +
        slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("") +
        `</p:sldIdLst>` +
        `<p:sldSz cx="${W}" cy="${H}"/><p:notesSz cx="${H}" cy="${W}"/>` +
        `</p:presentation>`,
    },
    {
      path: "ppt/_rels/presentation.xml.rels",
      data:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>` +
        slides
          .map(
            (_, i) =>
              `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`,
          )
          .join("") +
        `<Relationship Id="rId${n + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>` +
        `</Relationships>`,
    },
  ];
  entries.push({ path: "ppt/media/logo.png", data: b64ToBytes(LOGO_PNG_B64) });
  slides.forEach((xml, i) => {
    entries.push({ path: `ppt/slides/slide${i + 1}.xml`, data: xml });
    entries.push({
      path: `ppt/slides/_rels/slide${i + 1}.xml.rels`,
      data: picSlides.has(i) ? RELS_SLIDE_PIC : RELS_SLIDE,
    });
  });

  return buildZip(entries);
}

/* ─────────── Slayt başlığı ve gösterge şeridi ─────────── */

/** Her slaytın üst kimliği: kaş · başlık · dönem, altında marka kuralı. */
function slideHead(eyebrow: string, title: string, period: string, brandInk: string): string {
  return [
    textBox(2, "Eyebrow", { x: M, y: Math.round(0.45 * EMU), w: W - 2 * M, h: Math.round(0.25 * EMU) },
      run(eyebrow, { size: 9, bold: true, color: brandInk, spc: 200, caps: true })),
    textBox(3, "Head", { x: M, y: Math.round(0.7 * EMU), w: Math.round(W - 2 * M - 3 * EMU), h: Math.round(0.5 * EMU) },
      run(title, { size: 22, bold: true, color: "#0B1220" })),
    textBox(4, "Period", { x: Math.round(W - M - 3 * EMU), y: Math.round(0.82 * EMU), w: Math.round(3 * EMU), h: Math.round(0.3 * EMU) },
      run(period, { size: 10, color: "#797D84", align: "r" })),
    rect(5, { x: M, y: Math.round(1.25 * EMU), w: W - 2 * M, h: 19050 }, "#0B1220"),
  ].join("");
}

/** Merkez slaytındaki üç gösterge — HTML sürümünün `figs` bandının karşılığı. */
function figStrip(
  budget: number,
  /** Rapor ayının planı — planı olmayan merkezde kutu ÇİZİLMEZ (bkz. altta). */
  projected: number,
  actual: number,
  variance: number,
  pctV: number | null,
  d: {
    money: (v: number) => string;
    pct: (v: number | null) => string;
    t: (k: string) => string;
    /** "Aylık Bütçe" / "Dönem Bütçesi" — çağıranın penceresine göre. */
    budgetLabel: string;
    ink: string;
    mut: string;
    tone: (v: number) => string;
  },
): string {
  /* ⚠️ $0'lık bir "planlanan" kutusu, plana HİÇ girmemiş bir merkezi
     "sıfır planlamış" gibi okutur — o yüzden kutu yalnız plan varken
     çizilir ve şerit üçe/dörde göre kendini paylaştırır. */
  const cells: Array<{ label: string; value: string; color: string }> = [
    { label: `${d.budgetLabel} · USD`, value: d.money(budget), color: d.ink },
    ...(projected !== 0
      ? [{ label: `${d.t("fc.pnl.col.projected")} · USD`, value: d.money(projected), color: d.ink }]
      : []),
    { label: `${d.t("fc.pnl.col.actual")} · USD`, value: d.money(actual), color: d.ink },
    { label: `${d.t("fc.pnl.col.variance")} · USD`, value: `${d.money(variance)}   ${d.pct(pctV)}`, color: d.tone(variance) },
  ];
  const w = Math.round((W - 2 * M) / cells.length);
  return cells
    .map((c, i) =>
      [
        textBox(20 + i * 2, `FigL${i}`, { x: M + i * w, y: Math.round(1.55 * EMU), w: w - Math.round(0.2 * EMU), h: Math.round(0.22 * EMU) },
          run(c.label, { size: 8.5, bold: true, color: d.mut, spc: 150, caps: true })),
        textBox(21 + i * 2, `FigV${i}`, { x: M + i * w, y: Math.round(1.78 * EMU), w: w - Math.round(0.2 * EMU), h: Math.round(0.4 * EMU) },
          run(c.value, { size: 17, bold: true, color: c.color })),
      ].join(""),
    )
    .join("");
}
