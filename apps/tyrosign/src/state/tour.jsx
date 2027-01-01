// "Nasıl okunur?" turu: altı ışık, masadan imzaya ve ekibe
export const TOUR = (go) => [
  { id: "t-ad", before: () => go("masa"), at: "ad", text: "Adını yaz, masadaki her yüzey birlikte değişir." },
  { id: "t-palet", at: "paletler", text: "Bir damla seç, renk bütün masaya yayılır." },
  { id: "t-muhur", at: "muhur", text: "Her değişiklik mühürde bir çatlak açar." },
  { id: "t-bas", at: "muhurle", text: "Mühürle: küre balmumuna iner, yeni hâlin yayına çıkar." },
  { id: "t-saglik", before: () => go("imza"), at: "saglik", text: "Yerinden çıkan dilim bozuk; dokun, yerine otursun." },
  { id: "t-tasarim", at: "tasarimlar", text: "Şeritlerden birini çek, pencereye bırak." },
]
