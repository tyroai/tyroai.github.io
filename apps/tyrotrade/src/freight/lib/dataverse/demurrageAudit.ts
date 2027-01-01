import type { DataverseClient } from "./client";
import {
  DEMURRAGE_EXPENSE_IDS,
  DEMURRAGE_SHARED_EXPENSE_IDS,
  DEMURRAGE_EXCLUDED_EXPENSE_IDS,
  DEMURRAGE_TEXT_PATTERN,
  REFLECTION_TEXT_PATTERN,
} from "./demurrage";


const ENTITY = "mserp_tryaiexpenselineentities";
const SELECT = [
  "mserp_expensenum",
  "mserp_expenseid",
  "mserp_description",
  "mserp_amountcur",
].join(",");

const TEXT_ROOTS = ["DEMUR", "DEMOR"] as const;

interface AuditRow {
  hesap: string;
  satır: number;
  yansıtma: number;
  tutar: string;
  durum: string;
  örnek: string;
}

function str(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
}

function spellingOf(text: string): string | null {
  for (const w of text.toUpperCase().split(/[^A-ZÇĞİÖŞÜ'ÂÎÛ]+/)) {
    if (DEMURRAGE_TEXT_PATTERN.test(w)) return w;
  }
  return null;
}

export async function runDemurrageAudit(
  client: DataverseClient
): Promise<void> {
  const t0 = Date.now();
  const log = (...a: unknown[]) => console.info("[demurrageAudit]", ...a);
  log("başladı — gider satırlarında demuraj metni aranıyor…");

  let rows: Record<string, unknown>[];
  let yol = "sunucu taraması (contains)";
  try {
    const res = await client.listAll<Record<string, unknown>>(ENTITY, {
      $select: SELECT,
      $filter: TEXT_ROOTS.map(
        (t) => `contains(mserp_description,'${t}')`
      ).join(" or "),
    });
    rows = res.value;
  } catch (err) {
    log("contains desteklenmedi, TAM TARAMAYA düşülüyor (uzun sürer):", err);
    yol = "tam tarama (contains yok)";
    const res = await client.listAll<Record<string, unknown>>(
      ENTITY,
      { $select: SELECT },
      (loaded) => {
        if (loaded % 25000 === 0) log(`… ${loaded.toLocaleString("tr-TR")} satır`);
      }
    );
    rows = res.value.filter((r) =>
      DEMURRAGE_TEXT_PATTERN.test(str(r, "mserp_description").toUpperCase())
    );
  }

  const known = new Set<string>([
    ...DEMURRAGE_EXPENSE_IDS,
    ...DEMURRAGE_SHARED_EXPENSE_IDS,
  ]);
  const excluded = new Set<string>(DEMURRAGE_EXCLUDED_EXPENSE_IDS);

  const byAccount = new Map<
    string,
    { lines: number; reflections: number; usd: number; sample: string }
  >();
  const bySpelling = new Map<string, number>();
  for (const r of rows) {
    const code = str(r, "mserp_expenseid") || "(boş)";
    const desc = str(r, "mserp_description");
    const upper = desc.toUpperCase();
    const a = byAccount.get(code) ?? {
      lines: 0,
      reflections: 0,
      usd: 0,
      sample: desc,
    };
    a.lines += 1;
    if (REFLECTION_TEXT_PATTERN.test(upper)) a.reflections += 1;
    a.usd += Number(r.mserp_amountcur) || 0;
    byAccount.set(code, a);
    const sp = spellingOf(desc);
    if (sp) bySpelling.set(sp, (bySpelling.get(sp) ?? 0) + 1);
  }

  const table: AuditRow[] = [...byAccount.entries()]
    .sort((x, y) => y[1].lines - x[1].lines)
    .map(([hesap, v]) => ({
      hesap,
      satır: v.lines,
      yansıtma: v.reflections,
      tutar: Math.round(v.usd).toLocaleString("tr-TR"),
      durum: excluded.has(hesap)
        ? "bilinçli DIŞARIDA"
        : known.has(hesap)
          ? "kapsamda"
          : "⚠️ KAPSAM DIŞI",
      örnek: v.sample.slice(0, 48),
    }));

  const missing = table.filter((r) => r.durum.startsWith("⚠️"));
  log(
    `${rows.length} demuraj metinli satır · ${byAccount.size} hesap · ` +
      `${yol} · ${((Date.now() - t0) / 1000).toFixed(1)}s`
  );
  console.table(table);
  console.table(
    [...bySpelling.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([yazım, satır]) => ({ yazım, satır }))
  );
  if (missing.length === 0) {
    log("✓ kapsam dışı hesap YOK — liste güncel.");
  } else {
    log(
      `⚠️ ${missing.length} hesap listede DEĞİL, ` +
        `${missing.reduce((s, r) => s + r.satır, 0)} satır kaybediliyor:`,
      missing.map((r) => r.hesap).join(", ")
    );
    log("Kapsama alınacaksa DEMURRAGE_SHARED_EXPENSE_IDS'e eklenir.");
  }
}
