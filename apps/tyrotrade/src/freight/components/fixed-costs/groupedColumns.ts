/**
 * Gruplu iki tablonun (Bütçe vs Gerçekleşen · Bütçe) kolon sırası ve
 * başlık etkileşimleri.
 *
 * Gerçekleşen tablosu bunu kendi içinde taşıyor (`FixedCostsTable`) ve
 * oradaki kod satır SANALLAŞTIRMASIYLA iç içe; kopyalamak yerine yalnızca
 * PAYLAŞILABİLİR kısım — sıra kaydı ve sürükleme/klavye sözleşmesi —
 * buraya alındı. Böylece üç sekmede aynı jest aynı şeyi yapıyor:
 * başlığa tıkla → sırala, başlığı sürükle → kolonu taşı, Alt + ← → →
 * dokunmatik ve klavye için aynı taşıma.
 *
 * ⚠️ ETİKET KOLONU TAŞINMAZ ve bu bilinçli: o kolon ağacın OMURGASI —
 * chevron'lar, girinti rayları ve yapışkan kimlik hücresi ona bağlı. İkinci
 * sıraya düşen bir omurga, kademeleri okunamaz hâle getirirdi. Bu yüzden
 * buradaki `columns` her zaman etiketten SONRAKİ kolonlardır ve indeksler
 * o listeye göredir.
 */
import * as React from "react";

export interface GroupedColumn {
  field: string;
  labelKey: string;
  width: number;
  align?: "right";
}

export interface GroupSort {
  field: string;
  direction: "asc" | "desc";
}

/* ─────────── Sıra kaydı ─────────── */

/**
 * Sıra `tyrotrade-fixedcosts-columns-v1` ile AYNI iki kuralı taşır
 * (`columns.ts` → `visibility.js`): kayıtta olmayan yeni kolon SONA
 * eklenir, artık var olmayan alan sessizce düşer. Her sekme kendi
 * anahtarında durur — kolon kümeleri farklı, tek anahtarda tutmak bir
 * sekmenin sırasını ötekinde anlamsız kılardı.
 *
 * Yeni anahtar eklenince `src/data/appMeta.js` kaydına da girmeli.
 */
export function readGroupedOrder(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function writeGroupedOrder(key: string, fields: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(fields));
  } catch {
    // Depolama dolu/kapalı — sıra bu oturumda geçerli, yalnızca kalıcı
    // değil. Gürültü çıkarmak kullanıcıya bir şey kazandırmaz.
  }
}

export function clearGroupedOrder(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // yok sayılır — bkz. writeGroupedOrder
  }
}

export function applyGroupedOrder<T extends { field: string }>(
  defaults: readonly T[],
  saved: readonly string[],
): T[] {
  if (saved.length === 0) return [...defaults];
  const byField = new Map(defaults.map((c) => [c.field, c]));
  const ordered: T[] = [];
  for (const field of saved) {
    const col = byField.get(field);
    if (col) {
      ordered.push(col);
      byField.delete(field);
    }
  }
  // Kayıtta adı geçmeyen (yani yeni eklenmiş) kolon SONA — kurulmuş düzeni
  // bozmasın.
  for (const col of defaults) if (byField.has(col.field)) ordered.push(col);
  return ordered;
}

export function isDefaultGroupedOrder(
  defaults: readonly { field: string }[],
  current: readonly { field: string }[],
): boolean {
  return (
    defaults.length === current.length &&
    defaults.every((c, i) => c.field === current[i].field)
  );
}

/* ─────────── Başlık etkileşimleri ─────────── */

/**
 * Sürükleme + klavye taşıma + sıralama tıklaması.
 *
 * `suppressClick`: sürükleme bittikten sonra tarayıcı başlığa fazladan bir
 * `click` gönderebiliyor ve o click sıralamayı değiştirirdi. Bayrak her yeni
 * `pointerdown`'da sıfırlanır — aksi halde sürüklemeden sonraki İLK gerçek
 * tıklama da yutulurdu (Gerçekleşen tablosunda ölçülmüş bir hata).
 */
export function useGroupedHeader({
  columns,
  onReorder,
  sort,
  onSortChange,
  numericFields,
}: {
  columns: readonly GroupedColumn[];
  onReorder: (fields: string[]) => void;
  sort: GroupSort;
  onSortChange: (next: GroupSort) => void;
  /** Bu alanlar ilk tıklamada BÜYÜKTEN küçüğe başlar; metin alfabetik. */
  numericFields: ReadonlySet<string>;
}) {
  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [overIndex, setOverIndex] = React.useState<number | null>(null);
  const suppressClickRef = React.useRef(false);

  const move = React.useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= columns.length || from === to) return;
      const fields = columns.map((c) => c.field);
      const [moved] = fields.splice(from, 1);
      fields.splice(to, 0, moved);
      onReorder(fields);
    },
    [columns, onReorder],
  );

  const dragPropsFor = React.useCallback(
    (index: number) => ({
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        setDragIndex(index);
        e.dataTransfer.effectAllowed = "move";
        // Firefox sürüklemeyi yalnızca dataTransfer'da veri varsa başlatır.
        e.dataTransfer.setData("text/plain", String(index));
      },
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (overIndex !== index) setOverIndex(index);
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        if (dragIndex !== null) move(dragIndex, index);
        suppressClickRef.current = true;
        setDragIndex(null);
        setOverIndex(null);
      },
      onDragEnd: () => {
        suppressClickRef.current = true;
        setDragIndex(null);
        setOverIndex(null);
      },
      onPointerDown: () => {
        suppressClickRef.current = false;
      },
    }),
    [dragIndex, overIndex, move],
  );

  const keyDownFor = React.useCallback(
    (e: React.KeyboardEvent, index: number) => {
      // Dokunmatikte HTML5 sürükleme çalışmaz; başlıklar odaklanabilir ve
      // Alt + ← → ile taşınır (Gerçekleşen sekmesinin aynı sözleşmesi).
      if (!e.altKey) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        move(index, index - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        move(index, index + 1);
      }
    },
    [move],
  );

  const handleSort = React.useCallback(
    (field: string) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      if (sort.field === field) {
        onSortChange({ field, direction: sort.direction === "asc" ? "desc" : "asc" });
      } else {
        onSortChange({ field, direction: numericFields.has(field) ? "desc" : "asc" });
      }
    },
    [sort, onSortChange, numericFields],
  );

  /** Bırakma hedefinin kenar çizgisi — kolonun geleceği tarafa. */
  const dropEdgeClass = React.useCallback(
    (index: number): string | false => {
      const isTarget = overIndex === index && dragIndex !== null && dragIndex !== index;
      if (!isTarget) return false;
      return dragIndex! < index
        ? "shadow-[inset_-2px_0_0_0_var(--brand-via)]"
        : "shadow-[inset_2px_0_0_0_var(--brand-via)]";
    },
    [dragIndex, overIndex],
  );

  return { dragIndex, dragPropsFor, keyDownFor, handleSort, dropEdgeClass };
}

/* ─────────── Ağaç sıralaması ─────────── */

/**
 * Gruplu bir tabloda sıralama DÜZ bir sıralama olamaz: satırlar birbirinin
 * çocuğu ve kademeleri karıştırmak ağacı yok eder. Bu yüzden sıralama HER
 * KADEMEDE kendi kardeşleri arasında uygulanır — merkezler kendi aralarında,
 * bir merkezin kategorileri kendi aralarında, bir kategorinin ayları kendi
 * aralarında. Grup yapısı korunur, sıra kullanıcının seçtiği kolona göre
 * değişir.
 *
 * Metin karşılaştırması `localeCompare` ile ve locale duyarlı: "İ" ile "I"
 * Türkçe'de aynı yere düşmez.
 */
export function sortSiblings<T>(
  items: readonly T[],
  getValue: (item: T) => number | string | null,
  direction: "asc" | "desc",
  locale: string,
): T[] {
  const dir = direction === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const va = getValue(a);
    const vb = getValue(b);
    // `null` (ör. bütçesi olmayan merkezin yüzdesi) HER ZAMAN dibe düşer:
    // yönü takip etseydi "en büyük" sıralamasının başında bilinmeyen bir
    // değer dururdu.
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
    return String(va).localeCompare(String(vb), locale) * dir;
  });
}
