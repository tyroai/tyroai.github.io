import {
  addDays,
  ATTENTION_SCORE,
  daysBetween,
  daysToEta,
  PROGRESS_ORDER,
  waitDays,
  type Ranked,
  type Reason,
  type Stage,
  type Voyage,
} from "./model";

/**
 * Özet kartı (Fixed Costs'taki tempo şeridinin sefer karşılığı), TYRO notu ve zaman nehri penceresi.
 * Hepsi görünen sefer kümesinden türer; süzgeç değişince kart da değişir.
 */

export interface StagePart {
  n: number;
  tons: number;
}

export interface FleetSummary {
  count: number;
  tons: number;
  parts: Record<Stage, StagePart>;
  /** Limanda ve denizdeki tonaj. */
  afloatTons: number;
  /** Plana göre bugüne kadar yüklenmiş olması gereken payı (BL tarihi geçenler), 0-100. */
  duePct: number;
  /** Bir hafta içinde varacaklar, ETA sırasıyla. */
  week: Voyage[];
  /** İki hafta içinde varacakların sayısı. */
  soon: number;
  attention: Ranked[];
  /** İzlenen seferlerin toplamı; hiç izlenen yoksa null ("bilmiyoruz", sıfır değil). */
  exposure: { totalUsd: number; payUsd: number; demUsd: number } | null;
  estPl: number;
  positive: number;
}

export function fleetSummary(ranked: readonly Ranked[], today: string): FleetSummary {
  const voyages = ranked.map((r) => r.v);
  const parts = Object.fromEntries(PROGRESS_ORDER.map((s) => [s, { n: 0, tons: 0 }])) as Record<Stage, StagePart>;
  let tons = 0;
  let due = 0;
  for (const v of voyages) {
    parts[v.stage].n += 1;
    parts[v.stage].tons += v.cargo.tons;
    tons += v.cargo.tons;
    const bl = v.dates[4];
    if (bl && bl <= today) due += v.cargo.tons;
  }
  const arriving = voyages
    .filter((v) => {
      const d = daysToEta(v, today);
      return d !== null && d >= 0 && d <= 14;
    })
    .sort((a, b) => (a.eta ?? "").localeCompare(b.eta ?? ""));
  const tracked = voyages.filter((v) => v.exposure);
  return {
    count: voyages.length,
    tons,
    parts,
    afloatTons: parts.disch.tons + parts.transit.tons,
    duePct: tons > 0 ? (due / tons) * 100 : 0,
    week: arriving.filter((v) => (daysToEta(v, today) ?? 99) <= 7),
    soon: arriving.length,
    attention: ranked.filter((r) => r.score >= ATTENTION_SCORE),
    exposure: tracked.length
      ? {
          totalUsd: tracked.reduce((s, v) => s + v.exposure!.totalUsd, 0),
          payUsd: tracked.reduce((s, v) => s + v.exposure!.payUsd, 0),
          demUsd: tracked.reduce((s, v) => s + v.exposure!.demUsd + v.exposure!.detUsd, 0),
        }
      : null,
    estPl: voyages.reduce((s, v) => s + v.est.pl, 0),
    positive: voyages.filter((v) => v.est.pl > 0).length,
  };
}

/* ─────────── TYRO notu ─────────── */

export type NotePart =
  | { kind: "attention"; lead: Ranked; also: Ranked[] }
  | { kind: "calm"; next: Voyage | null }
  | { kind: "empty" };

/**
 * Kural, dil modeli değil: dikkat isteyen sefer varsa en yükseği ve sıradaki iki sefer; yoksa
 * sıradaki varış. Aynı veri aynı notu üretir.
 */
export function watchNote(ranked: readonly Ranked[], today: string): NotePart {
  if (!ranked.length) return { kind: "empty" };
  const hot = ranked.filter((r) => r.score >= ATTENTION_SCORE);
  if (hot.length) {
    const also = ranked.filter((r) => r !== hot[0] && r.reasons.length > 0).slice(0, 2);
    return { kind: "attention", lead: hot[0], also };
  }
  const next = ranked
    .map((r) => r.v)
    .filter((v) => (daysToEta(v, today) ?? -1) >= 0)
    .sort((a, b) => (a.eta ?? "").localeCompare(b.eta ?? ""))[0];
  return { kind: "calm", next: next ?? null };
}

/** Brifing: en riskli üç sefer ve her birinin ilk iki nedeni. */
export function brief(ranked: readonly Ranked[]): { v: Voyage; reasons: Reason[] }[] {
  return ranked.slice(0, 3).map((r) => ({ v: r.v, reasons: r.reasons.slice(0, 2) }));
}

/* ─────────── Zaman ─────────── */

export interface Window {
  from: string;
  to: string;
  span: number;
  months: string[];
}

/** Ayın ilk günleri, pencerenin içindekiler. */
function monthsIn(from: string, to: string): string[] {
  const out: string[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7)) + 1;
  for (;;) {
    if (m > 12) {
      y += 1;
      m = 1;
    }
    const iso = `${y}-${String(m).padStart(2, "0")}-01`;
    if (iso > to) break;
    out.push(iso);
    m += 1;
  }
  return out;
}

function windowOf(from: string, to: string): Window {
  return { from, to, span: Math.max(1, daysBetween(from, to)), months: monthsIn(from, to) };
}

/**
 * Zaman nehrinin penceresi: en erken yükleme ile en geç varış arası, bugün her zaman içinde.
 * Çok eski ya da çok uzak bir tarih şeridi ezmesin diye bugünden en çok 180 gün geri, 120 gün ileri.
 */
export function riverWindow(voyages: readonly Voyage[], today: string): Window {
  const starts = voyages.map((v) => v.dates[0] ?? v.dates[3] ?? v.eta).filter((d): d is string => !!d);
  const ends = voyages.map((v) => v.eta).filter((d): d is string => !!d);
  const lo = addDays(today, -180);
  const hi = addDays(today, 120);
  const min = starts.length ? starts.reduce((a, b) => (a < b ? a : b)) : addDays(today, -30);
  const max = ends.length ? ends.reduce((a, b) => (a > b ? a : b)) : addDays(today, 30);
  const from = addDays(min < lo ? lo : min > addDays(today, -14) ? addDays(today, -14) : min, -7);
  const to = addDays(max > hi ? hi : max < addDays(today, 14) ? addDays(today, 14) : max, 10);
  return windowOf(from, to);
}

/** Harita sahnesinin zaman çubuğu: bugünden bir ay geri, son varıştan bir hafta ileri (en çok 90 gün). */
export function scrubWindow(voyages: readonly Voyage[], today: string): Window {
  const ends = voyages.map((v) => v.eta).filter((d): d is string => !!d && d >= today);
  const max = ends.length ? ends.reduce((a, b) => (a > b ? a : b)) : addDays(today, 30);
  const hi = addDays(today, 90);
  return windowOf(addDays(today, -30), addDays(max > hi ? hi : max, 7));
}

/** Pencerede bir tarihin yeri, 0-100. */
export function posIn(w: Window, iso: string): number {
  return Math.max(0, Math.min(100, (daysBetween(w.from, iso) / w.span) * 100));
}

/** Zaman nehrinde bir seferin şeridi: yükleme, deniz ve ETA'dan sonra bekleme. */
export function lane(v: Voyage, w: Window, today: string) {
  const start = v.dates[0] ?? v.dates[2];
  const bl = v.dates[4] ?? v.dates[3];
  const out: { kind: "load" | "sea" | "wait"; left: number; width: number }[] = [];
  if (start) out.push({ kind: "load", left: posIn(w, start), width: Math.max(0.6, posIn(w, bl ?? today) - posIn(w, start)) });
  if (bl && v.eta) out.push({ kind: "sea", left: posIn(w, bl), width: Math.max(0.6, posIn(w, v.eta) - posIn(w, bl)) });
  const wait = waitDays(v, today);
  if (wait && v.eta) out.push({ kind: "wait", left: posIn(w, v.eta), width: posIn(w, today) - posIn(w, v.eta) });
  return { parts: out, eta: v.eta ? posIn(w, v.eta) : null };
}
