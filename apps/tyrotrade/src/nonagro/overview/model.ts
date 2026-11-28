/**
 * tyroEnergy Overview'un saf mantığı: üç sefer listesini gemiye göre birleştirme ve ekrandaki
 * rakamlardan kural tabanlı bulgular. Yeni rakam HESAPLAMAZ; kancaların verdiği toplamları
 * karşılaştırır. Bulgular bir dil modeli çıktısı değildir: aynı veri aynı bulguyu üretir.
 */

export interface VoyageAmount {
  projectNo: string;
  /** Gemi adı; yoksa boş. */
  label: string;
  usd: number;
  /** Ödeme bekleyenlerde evrak tarihinden bu yana geçen gün. */
  days?: number | null;
  /** Demurajda fiş satırı sayısı ve son fişin tarihi (ISO). */
  lines?: number;
  date?: string | null;
  /** Detention'da (ve tahmini tutar taşıyan demuraj satırında) tutarın faturalanmış kısmı. */
  billedUsd?: number;
  /** Demurajda gemi planı notundan gelen, henüz faturalanmamış tutar. */
  estimatedUsd?: number;
}

export interface VesselExposure {
  projectNo: string;
  label: string;
  demUsd: number;
  detUsd: number;
  payUsd: number;
  totalUsd: number;
  days: number | null;
}

/** Demuraj, detention ve ödeme bekleyen listelerini sefer bazında tek satıra toplar; en büyük önce. */
export function buildVesselExposure(input: {
  dem: VoyageAmount[];
  det: VoyageAmount[];
  pay: VoyageAmount[];
}): VesselExposure[] {
  const by = new Map<string, VesselExposure>();
  const at = (v: VoyageAmount): VesselExposure => {
    let row = by.get(v.projectNo);
    if (!row) {
      row = { projectNo: v.projectNo, label: v.label, demUsd: 0, detUsd: 0, payUsd: 0, totalUsd: 0, days: null };
      by.set(v.projectNo, row);
    }
    if (!row.label && v.label) row.label = v.label;
    return row;
  };
  for (const v of input.dem) at(v).demUsd += v.usd;
  for (const v of input.det) at(v).detUsd += v.usd;
  for (const v of input.pay) {
    const row = at(v);
    row.payUsd += v.usd;
    if (v.days != null) row.days = v.days;
  }
  const rows = [...by.values()];
  for (const r of rows) r.totalUsd = r.demUsd + r.detUsd + r.payUsd;
  return rows.filter((r) => r.totalUsd > 0).sort((a, b) => b.totalUsd - a.totalUsd);
}

export type InsightTone = "warn" | "good" | "bad";
export type InsightTarget = "pay" | "det" | "dem" | "period" | "budget";
type Vars = Record<string, string | number>;

export interface Insight {
  id: "payTop" | "gap" | "ytd" | "concentration" | "detRatio" | "loss" | "month" | "drivers" | "remaining";
  tone: InsightTone;
  /** Tıklanınca açılan döküm. */
  target: InsightTarget;
  title: { key: string; vars: Vars };
  /** Art arda okunan cümleler; her biri ayrı bir sözlük anahtarı. */
  body: { key: string; vars: Vars }[];
  /** Sağdaki kısa rakam. */
  chip: string;
}

export interface InsightInput {
  /** Gerçekleşen ve bütçe: aynı kaynaktan (E.M sunumu). Yoksa `null`. */
  budget: { realized: number; total: number; ytd: number; lastMonth: string } | null;
  forecast: number | null;
  dem: { total: number; rows: VoyageAmount[] } | null;
  det: { total: number; rows: VoyageAmount[] } | null;
  pay: { total: number; rows: VoyageAmount[] } | null;
  /** Projelerin gerçekleşen K&Z'si; hesap kapsamı tamamlanmadıysa `null`. */
  projects: { label: string; pl: number }[] | null;
}

const pct = (part: number, whole: number) => Math.round((part / whole) * 100);
const name = (v: { label: string; projectNo?: string }) => v.label || v.projectNo || "—";

/** Kurallar önem sırasıyla; koşulu sağlamayan bulgu hiç üretilmez. */
export function buildInsights(input: InsightInput, usd: (v: number) => string): Insight[] {
  const out: Insight[] = [];
  const { budget, forecast, dem, det, pay, projects } = input;

  if (pay && pay.total > 0 && pay.rows.length > 0) {
    const top = pay.rows.reduce((a, b) => (b.usd > a.usd ? b : a));
    if (top.usd / pay.total >= 0.5) {
      const body: Insight["body"] = [
        top.days != null
          ? { key: "eo.ins.payTop.body", vars: { amount: usd(top.usd), days: top.days } }
          : { key: "eo.ins.payTop.bodyNoDays", vars: { amount: usd(top.usd) } },
      ];
      const sameDet = det?.rows.find((r) => r.projectNo === top.projectNo);
      if (sameDet) body.push({ key: "eo.ins.payTop.det", vars: { amount: usd(sameDet.usd) } });
      out.push({
        id: "payTop",
        tone: "warn",
        target: "pay",
        title: { key: "eo.ins.payTop.title", vars: { vessel: name(top), pct: pct(top.usd, pay.total) } },
        body,
        chip: usd(top.usd + (sameDet?.usd ?? 0)),
      });
    }
  }

  if (budget && forecast != null && budget.total > 0 && forecast < budget.total * 0.9) {
    out.push({
      id: "gap",
      tone: "warn",
      target: "budget",
      title: { key: "eo.ins.gap.title", vars: { pct: pct(forecast, budget.total) } },
      body: [{ key: "eo.ins.gap.body", vars: { forecast: usd(forecast), budget: usd(budget.total) } }],
      chip: usd(budget.total - forecast),
    });
  }

  if (budget && budget.ytd > 0) {
    const diff = budget.realized - budget.ytd;
    out.push({
      id: "ytd",
      tone: diff >= 0 ? "good" : "bad",
      target: "budget",
      title: {
        key: diff >= 0 ? "eo.ins.ytd.above" : "eo.ins.ytd.below",
        vars: { month: budget.lastMonth, diff: usd(Math.abs(diff)) },
      },
      body: [{ key: "eo.ins.ytd.body", vars: { realized: usd(budget.realized), budget: usd(budget.ytd) } }],
      chip: (diff >= 0 ? "+" : "-") + usd(Math.abs(diff)),
    });
  }

  if (projects && projects.length >= 3) {
    const sorted = [...projects].sort((a, b) => b.pl - a.pl);
    const gains = sorted.filter((p) => p.pl > 0);
    const gainSum = gains.reduce((s, p) => s + p.pl, 0);
    if (gains.length >= 2 && gainSum > 0) {
      const top2 = gains[0].pl + gains[1].pl;
      if (top2 / gainSum >= 0.7) {
        const rest = sorted.reduce((s, p) => s + p.pl, 0) - top2;
        out.push({
          id: "concentration",
          tone: "good",
          target: "period",
          title: { key: "eo.ins.concentration.title", vars: { pct: pct(top2, gainSum) } },
          body: [
            {
              key: "eo.ins.concentration.body",
              vars: { a: gains[0].label, b: gains[1].label, sum: usd(top2), n: sorted.length - 2, rest: usd(rest) },
            },
          ],
          chip: usd(top2),
        });
      }
    }
  }

  if (dem && det && dem.total > 0 && det.total >= dem.total * 1.5) {
    const body: Insight["body"] = [
      { key: "eo.ins.detRatio.body", vars: { det: usd(det.total), dem: usd(dem.total) } },
    ];
    const both = det.rows
      .map((d) => ({ d, m: dem.rows.find((r) => r.projectNo === d.projectNo) }))
      .filter((x) => x.m)
      .sort((a, b) => b.d.usd + b.m!.usd - (a.d.usd + a.m!.usd))[0];
    if (both) body.push({ key: "eo.ins.detRatio.both", vars: { vessel: name(both.d), sum: usd(both.d.usd + both.m!.usd) } });
    out.push({
      id: "detRatio",
      tone: "warn",
      target: "det",
      title: { key: "eo.ins.detRatio.title", vars: { x: (det.total / dem.total).toFixed(1) } },
      body,
      chip: usd(det.total + dem.total),
    });
  }

  if (projects) {
    const losers = projects.filter((p) => p.pl < 0).sort((a, b) => a.pl - b.pl);
    if (losers.length > 0) {
      out.push({
        id: "loss",
        tone: "bad",
        target: "period",
        title: { key: "eo.ins.loss.title", vars: { n: losers.length } },
        body: [{ key: "eo.ins.loss.body", vars: { a: losers[0].label, amount: usd(losers[0].pl) } }],
        chip: usd(losers.reduce((s, p) => s + p.pl, 0)),
      });
    }
  }

  return out;
}

/**
 * Ay dökümünün bulgusu: ay bütçenin neresinde ve en büyük katkı hangi segmentten. Gerçekleşmesi
 * olmayan ayda tahmini söyler; ikisi de yoksa bulgu üretmez.
 */
export function monthInsight(
  input: { month: string; budget: number; forecast: number; realized: number; top?: { name: string; usd: number } | null },
  usd: (v: number) => string
): Insight | null {
  const { month, budget, forecast, realized, top } = input;
  if (realized !== 0 && budget > 0) {
    const diff = realized - budget;
    const body: Insight["body"] = [{ key: "eo.ins.month.body", vars: { realized: usd(realized), budget: usd(budget) } }];
    if (top && top.usd > 0) body.push({ key: "eo.ins.month.top", vars: { segment: top.name, amount: usd(top.usd) } });
    return {
      id: "month",
      tone: diff >= 0 ? "good" : "bad",
      target: "budget",
      title: { key: diff >= 0 ? "eo.ins.month.above" : "eo.ins.month.below", vars: { month, diff: usd(Math.abs(diff)) } },
      body,
      chip: (diff >= 0 ? "+" : "-") + usd(Math.abs(diff)),
    };
  }
  if (forecast !== 0) {
    return {
      id: "month",
      tone: "warn",
      target: "budget",
      title: { key: "eo.ins.month.pending", vars: { month } },
      body: [{ key: "eo.ins.month.pendingBody", vars: { forecast: usd(forecast), budget: usd(budget) } }],
      chip: usd(forecast),
    };
  }
  return null;
}

/**
 * Bütçe çekmecesinin bulguları: karttaki özetin (yıl başından bugüne fark) ARDINDAN gelen ayrıntı.
 * Farkı hangi ay yarattı ve yıl bütçesine ulaşmak için kalan aylarda ne gerekiyor.
 */
export function budgetDeepInsights(
  points: { monthLabel: string; budgetPl: number | null; realizedPl: number | null }[],
  usd: (v: number) => string
): Insight[] {
  const out: Insight[] = [];
  const done = points.filter((p) => p.realizedPl != null && p.budgetPl != null).map((p) => ({ month: p.monthLabel, diff: p.realizedPl! - p.budgetPl! }));
  if (done.length >= 2) {
    const best = done.reduce((a, b) => (b.diff > a.diff ? b : a));
    const worst = done.reduce((a, b) => (b.diff < a.diff ? b : a));
    const below = done.filter((d) => d.diff < 0).length;
    const body: Insight["body"] = [];
    if (worst.diff < 0 && best.diff > 0) body.push({ key: "eo.ins.drivers.worst", vars: { month: worst.month, diff: usd(-worst.diff) } });
    body.push({ key: "eo.ins.drivers.count", vars: { below, n: done.length } });
    out.push({
      id: "drivers",
      tone: best.diff > 0 ? "good" : "bad",
      target: "budget",
      title:
        best.diff > 0
          ? { key: "eo.ins.drivers.best", vars: { month: best.month, diff: usd(best.diff) } }
          : { key: "eo.ins.drivers.none", vars: { month: worst.month, diff: usd(-worst.diff) } },
      body,
      chip: (best.diff > 0 ? "+" : "-") + usd(Math.abs(best.diff > 0 ? best.diff : worst.diff)),
    });
  }
  const left = points.filter((p) => p.realizedPl == null && p.budgetPl != null);
  const total = points.reduce((s, p) => s + (p.budgetPl ?? 0), 0);
  if (left.length > 0 && total > 0) {
    const need = total - points.reduce((s, p) => s + (p.realizedPl ?? 0), 0);
    const planned = left.reduce((s, p) => s + p.budgetPl!, 0);
    out.push({
      id: "remaining",
      tone: need <= planned ? "good" : "warn",
      target: "budget",
      title: need > 0 ? { key: "eo.ins.remaining.title", vars: { n: left.length, need: usd(need) } } : { key: "eo.ins.remaining.done", vars: {} },
      body: [{ key: "eo.ins.remaining.body", vars: { budget: usd(planned) } }],
      chip: usd(Math.max(need, 0)),
    });
  }
  return out;
}
