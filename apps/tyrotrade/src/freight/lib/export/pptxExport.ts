import { variancePctOf } from "@/freight/lib/selectors/fixedCostsPnl";
import { presentationSpanLabel } from "@/freight/lib/export/presentationExport";
import { formatDate } from "@/freight/lib/format";
import type { PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { groupByParent } from "@/freight/data/costCenterGroups";
import type { GuardedBrand } from "@/freight/lib/export/brandInk";
import { WORD_PNG_B64, WORD_PNG_RATIO } from "@/freight/lib/export/tyroExportBrand";
import { buildZip, type ZipEntry } from "@/freight/lib/export/zip";
import type { PresentationMeta } from "@/freight/lib/export/presentationExport";



const EMU = 914400;
const W = 12192000;
const H = 6858000;
const M = Math.round(0.55 * EMU);


const x = (s: string): string =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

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


export interface TableCol {
  label: string;
  w: number;
  align?: "l" | "r";
}

export interface TableCell {
  text: string;
  align?: "l" | "r";
  bold?: boolean;
  color?: string;
}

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



const THEME = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="tyro Trade">
<a:themeElements>
<a:clrScheme name="tyro Trade"><a:dk1><a:srgbClr val="0B1220"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
<a:dk2><a:srgbClr val="414651"/></a:dk2><a:lt2><a:srgbClr val="F5F6F6"/></a:lt2>
<a:accent1><a:srgbClr val="0077B6"/></a:accent1><a:accent2><a:srgbClr val="0B6B3D"/></a:accent2>
<a:accent3><a:srgbClr val="A2231D"/></a:accent3><a:accent4><a:srgbClr val="797D84"/></a:accent4>
<a:accent5><a:srgbClr val="91949B"/></a:accent5><a:accent6><a:srgbClr val="C9CBCE"/></a:accent6>
<a:hlink><a:srgbClr val="0077B6"/></a:hlink><a:folHlink><a:srgbClr val="797D84"/></a:folHlink></a:clrScheme>
<a:fontScheme name="tyro Trade"><a:majorFont><a:latin typeface="Segoe UI"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
<a:minorFont><a:latin typeface="Segoe UI"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
<a:fmtScheme name="tyro Trade">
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

const RELS_SLIDE_PIC = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>
</Relationships>`;

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

function picture(id: number, rId: string, box: { x: number; y: number; w: number; h: number }): string {
  return (
    `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="tyro Trade"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>` +
    `<p:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>` +
    `<p:spPr><a:xfrm><a:off x="${box.x}" y="${box.y}"/><a:ext cx="${box.w}" cy="${box.h}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`
  );
}



export interface PptxInput {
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

export function buildPptx(input: PptxInput): Blob {
  const { summary, from, to, brand, locale, t, meta, nextSummary = null, forecastMonth = "", singleMonth = false } = input;
  const budgetLabel = t(singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod");
  const loc = locale === "tr" ? "tr-TR" : "en-US";
  const fmt = new Intl.NumberFormat(loc, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const num = new Intl.NumberFormat(loc);
  const money = (v: number): string => {
    const n = Math.round(v);
    const body = num.format(Math.abs(n));
    return n < 0 ? `(${body})` : body;
  };
  const pct = (v: number | null): string => (v === null ? "—" : `${Math.round(v)}%`);
  const period = `${formatDate(from)} – ${formatDate(to)}`;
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

  {
    const shapes: string[] = [
      rect(2, { x: 0, y: 0, w: W, h: Math.round(0.06 * EMU) }, brand.band1),
      picture(30, "rId2", {
        x: M,
        y: Math.round(0.55 * EMU),
        w: Math.round(0.42 * WORD_PNG_RATIO * EMU),
        h: Math.round(0.42 * EMU),
      }),
      textBox(3, "Org", { x: M, y: Math.round(1.5 * EMU), w: W - 2 * M, h: Math.round(0.3 * EMU) },
        run(t("fc.pres.org"), { size: 11, bold: true, color: brand.brand, spc: 300, caps: true })),
      textBox(4, "Title", { x: M, y: Math.round(1.9 * EMU), w: W - 2 * M, h: Math.round(1.1 * EMU) },
        run(coverSpan, { size: 36, bold: true, color: INK })),
      textBox(5, "Subtitle", { x: M, y: Math.round(3.0 * EMU), w: W - 2 * M, h: Math.round(0.5 * EMU) },
        run(`${t("fc.pres.fileName")} · ${t("fc.pres.subtitle")}`, { size: 15, color: "#414651" })),
      rect(6, { x: M, y: Math.round(3.75 * EMU), w: W - 2 * M, h: 12700 }, "#C9CBCE"),
    ];
    const params = [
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

  {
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

  if (nextSummary && nextSummary.centers.length > 0) {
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

  {
    const y0 = Math.round(2.4 * EMU);
    slides.push(
      slide(
        [
          rect(2, { x: 0, y: H - Math.round(0.06 * EMU), w: W, h: Math.round(0.06 * EMU) }, brand.band1),
          picture(30, "rId2", { x: M, y: y0, w: Math.round(0.6 * WORD_PNG_RATIO * EMU), h: Math.round(0.6 * EMU) }),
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

  const n = slides.length;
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
  entries.push({ path: "ppt/media/logo.png", data: b64ToBytes(WORD_PNG_B64) });
  slides.forEach((xml, i) => {
    entries.push({ path: `ppt/slides/slide${i + 1}.xml`, data: xml });
    entries.push({
      path: `ppt/slides/_rels/slide${i + 1}.xml.rels`,
      data: picSlides.has(i) ? RELS_SLIDE_PIC : RELS_SLIDE,
    });
  });

  return buildZip(entries);
}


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

function figStrip(
  budget: number,
  projected: number,
  actual: number,
  variance: number,
  pctV: number | null,
  d: {
    money: (v: number) => string;
    pct: (v: number | null) => string;
    t: (k: string) => string;
    budgetLabel: string;
    ink: string;
    mut: string;
    tone: (v: number) => string;
  },
): string {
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
