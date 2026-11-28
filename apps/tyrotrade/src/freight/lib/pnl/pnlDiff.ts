/**
 * İçe aktarmanın "tamamen yenile" kuralı: istenen satır kümesi ile tablodaki küme anahtarla
 * (`tyro_name`) eşleştirilir. Yalnız tabloda olan SİLİNİR — yeni dosyada düşen bir segment
 * eskisinden kalıp ekranda yaşamaya devam etmesin. Değişmeyen satıra dokunulmaz.
 */

export interface RowDiff<R> {
  create: R[];
  update: { id: string; row: R }[];
  remove: string[];
  unchanged: number;
}

/** Dataverse boş metni `null` döndürür; karşılaştırmada ikisi aynı sayılır. */
function same(a: unknown, b: unknown): boolean {
  const x = a === "" ? null : (a ?? null);
  const y = b === "" ? null : (b ?? null);
  if (typeof x === "number" && typeof y === "number") return Math.abs(x - y) < 0.005;
  return x === y;
}

export function diffRows<R extends { tyro_name: string }>(
  current: (R & Record<string, unknown>)[],
  desired: R[],
  idField: string,
  columns: readonly (keyof R)[],
): RowDiff<R> {
  const byKey = new Map(current.map((r) => [r.tyro_name, r]));
  const out: RowDiff<R> = { create: [], update: [], remove: [], unchanged: 0 };
  for (const row of desired) {
    const cur = byKey.get(row.tyro_name);
    byKey.delete(row.tyro_name);
    if (!cur) out.create.push(row);
    else if (columns.every((c) => same(cur[c as string], row[c]))) out.unchanged += 1;
    else out.update.push({ id: String(cur[idField]), row });
  }
  for (const cur of byKey.values()) out.remove.push(String(cur[idField]));
  return out;
}

export function diffSize(d: RowDiff<unknown>): number {
  return d.create.length + d.update.length + d.remove.length;
}
