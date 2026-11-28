import * as React from "react";
import { loadExpenseNames } from "@/freight/lib/dataverse/expenseNames";

/**
 * Masraf kodlarının adlarını arka planda getirir.
 *
 * Dönen sayı, yeni ad öğrenildiğinde artar — çağıran onu `useMemo`
 * bağımlılığına koyup etiketleri yeniden hesaplar. Adları doğrudan
 * döndürmek yerine sürüm döndürmesinin sebebi, aramanın modül belleğinde
 * birikmesi: aynı kod ikinci bir projede de geçiyorsa yeniden istenmiyor
 * ve bileşenin elinde tutması gereken bir durum kalmıyor.
 *
 * Hata sessizce yutulmaz ama ekranı da bozmaz: ad gelmezse kod gösterilir,
 * yani özellik olmadan önceki hâline döner.
 */
export function useExpenseNames(company: string, codes: string[]): number {
  const [version, setVersion] = React.useState(0);
  // Bağımlılık DİZİ değil, sıralanmış tek bir metin: her render'da yeni bir
  // dizi referansı gelirse effect sonsuz döner.
  const key = React.useMemo(
    () => [...new Set(codes.filter(Boolean))].sort().join(","),
    [codes]
  );

  React.useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const pairs = key.split(",").map((code) => ({ company, code }));
    loadExpenseNames(pairs)
      .then((changed) => {
        if (changed && !cancelled) setVersion((v) => v + 1);
      })
      .catch((err) => {
        console.warn("[expenseNames] arama başarısız", err);
      });
    return () => {
      cancelled = true;
    };
  }, [company, key]);

  return version;
}
