import { useLocale } from "@/hooks/useLocale";

/**
 * Projeler (yeni tasarım) metinleri. Genel sözlükte değil: sayfa tembel yüklenir ve giriş paketinin
 * bütçesi sınırda. Anahtar eşitliği `tests/unit/projectsBoardStrings.test.js`te denetlenir. RU/AR
 * İngilizceye düşer.
 */
const TR: Record<string, string> = {
  "pjs.subline": "{n} proje · {k} segment",
  "pjs.updated": "Veri {time}",
  "pjs.dataset": "Veri kümesi",
  "pjs.sum.aria": "Proje özeti",
  "pjs.sum.label": "Açık projeler",
  "pjs.sum.of": "/ {n} proje",
  "pjs.seg.aria": "Segmente göre süz",
  "pjs.seg.item": "{seg}: {n} proje, {open} açık",
  "pjs.seg.other": "Diğer",
  "pjs.seg.none": "Segmentsiz",
  "pjs.mini.month": "Bu ay operasyonda",
  "pjs.mini.noShip": "Gemi planı yok",
  "pjs.mini.noShipSub": "açık projelerde",
  "pjs.mini.closed": "Kapanmış",
  "pjs.mini.closedSub": "durumu kapanmış iş",
  "pjs.mini.sub": "Alt projeler",
  "pjs.mini.subSub": "Alt projeler kümesini aç",
  "pjs.mini.none": "Yok",
  "pjs.mini.hint": "Tabloyu bu projelere indir",
  "pjs.lens.month": "Bu ay operasyonda",
  "pjs.lens.noShip": "Gemi planı yok",
  "pjs.lens.closed": "Kapanmış",
  "pjs.lens.clear": "Süzgeci kaldır",
  "pjs.note.title": "Proje notu.",
  "pjs.note.noShip": "Gemi planı olmayan açık proje: {n}. Sözleşmesi en eski olan {no} ({date}).",
  "pjs.note.calm": "Açık projelerin hepsinin gemi planı var.",
  "pjs.note.show": "Göster",
  "pjs.search": "Proje veya gemi planı içinde ara",
  "pjs.searchShort": "Proje ara",
  "pjs.searchClear": "Aramayı temizle",
  "pjs.count": "{shown} / {total} proje",
  "pjs.keys": "Seçim varken sıradaki proje:",
  "pjs.cardCount": "{shown} / {total} proje · {k} segment",
  "pjs.collapseAll": "Tümünü daralt",
  "pjs.expandAll": "Tümünü aç",
  "pjs.group.cont": "devam",
  "pjs.pager": "Sayfalar",
  "pjs.range": "{from}–{to} / {total} proje",
  "pjs.prev": "Önceki sayfa",
  "pjs.next": "Sonraki sayfa",
  "pjs.page": "{n}. sayfa",
  "pjs.pageOf": "{n} / {total}",
  "pjs.pageSize": "Sayfa başına proje",
  "pjs.group.count": "{n} proje · {open} açık",
  "pjs.sort": "{col} kolonuna göre sırala",
  "pjs.empty.lens": "Bu süzgeçte proje yok",
  "pjs.error": "Projeler okunamadı: {msg}",
  "pjs.sheet.tabs": "Proje ayrıntısı",
  "pjs.sheet.close": "Kapat",
  "pjs.sheet.loading": "Yükleniyor",
  "pjs.tab.lines": "Proje satırları",
  "pjs.tab.ship": "Gemi planı",
  "pjs.tab.expense": "Tahmini gider",
  "pjs.tab.actualExpense": "Gerçekleşen gider",
  "pjs.tab.sales": "Satış",
  "pjs.tab.purchase": "Alım",
};

const EN: Record<string, string> = {
  "pjs.subline": "{n} projects · {k} segments",
  "pjs.updated": "Data {time}",
  "pjs.dataset": "Data set",
  "pjs.sum.aria": "Project summary",
  "pjs.sum.label": "Open projects",
  "pjs.sum.of": "/ {n} projects",
  "pjs.seg.aria": "Filter by segment",
  "pjs.seg.item": "{seg}: {n} projects, {open} open",
  "pjs.seg.other": "Other",
  "pjs.seg.none": "No segment",
  "pjs.mini.month": "Operating this month",
  "pjs.mini.noShip": "No ship plan",
  "pjs.mini.noShipSub": "among open projects",
  "pjs.mini.closed": "Closed",
  "pjs.mini.closedSub": "status is closed",
  "pjs.mini.sub": "Sub-projects",
  "pjs.mini.subSub": "Open the sub-projects set",
  "pjs.mini.none": "None",
  "pjs.mini.hint": "Narrow the table to these projects",
  "pjs.lens.month": "Operating this month",
  "pjs.lens.noShip": "No ship plan",
  "pjs.lens.closed": "Closed",
  "pjs.lens.clear": "Remove filter",
  "pjs.note.title": "Project note.",
  "pjs.note.noShip": "Open projects without a ship plan: {n}. Oldest contract: {no} ({date}).",
  "pjs.note.calm": "Every open project has a ship plan.",
  "pjs.note.show": "Show",
  "pjs.search": "Search projects and ship plans",
  "pjs.searchShort": "Search projects",
  "pjs.searchClear": "Clear search",
  "pjs.count": "{shown} / {total} projects",
  "pjs.keys": "With a selection, next project:",
  "pjs.cardCount": "Projects {shown} / {total} · Segments {k}",
  "pjs.collapseAll": "Collapse all",
  "pjs.expandAll": "Expand all",
  "pjs.group.cont": "continued",
  "pjs.pager": "Pages",
  "pjs.range": "projects {from}–{to} of {total}",
  "pjs.prev": "Previous page",
  "pjs.next": "Next page",
  "pjs.page": "Page {n}",
  "pjs.pageOf": "{n} / {total}",
  "pjs.pageSize": "Projects per page",
  "pjs.group.count": "projects: {n} · open: {open}",
  "pjs.sort": "Sort by {col}",
  "pjs.empty.lens": "No projects match this filter",
  "pjs.error": "Couldn't read projects: {msg}",
  "pjs.sheet.tabs": "Project detail",
  "pjs.sheet.close": "Close",
  "pjs.sheet.loading": "Loading",
  "pjs.tab.lines": "Project lines",
  "pjs.tab.ship": "Ship plan",
  "pjs.tab.expense": "Estimated expense",
  "pjs.tab.actualExpense": "Actual expense",
  "pjs.tab.sales": "Sales",
  "pjs.tab.purchase": "Purchases",
};

export const PJS_STRINGS = { tr: TR, en: EN };

type Vars = Record<string, string | number>;

/** `useLocale` ile aynı `t`; önce bu sayfanın sözlüğüne, yoksa genel sözlüğe bakar. */
export function usePjsLocale() {
  const base = useLocale();
  const local = base.locale === "tr" ? TR : EN;
  const t = (key: string, vars?: Vars): string => {
    const hit = local[key];
    if (hit === undefined) return vars ? base.t(key, vars) : base.t(key);
    return vars ? hit.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : hit;
  };
  return { ...base, t };
}
