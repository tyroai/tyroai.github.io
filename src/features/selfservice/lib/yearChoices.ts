/**
 * Yıl seçicisinin yılları: kaydı olan yıllar, yeni yıl önde. Seçili yıl listede yoksa (o yılın
 * tek kaydı silindi ya da adresten geldi) o da eklenir: seçici başka bir yılı seçili göstermesin.
 * Hiç kayıt yoksa bu yıl. `selected` null = Tümü.
 */
export function yearChoices(years: number[], selected: number | null, thisYear: number): number[] {
  const set = new Set(years.length ? years : [thisYear])
  if (selected != null) set.add(selected)
  return [...set].sort((a, b) => b - a)
}
