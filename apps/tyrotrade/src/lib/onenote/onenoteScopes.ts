/**
 * OneNote'un tek kapsamı: `Notes.ReadWrite` (yönetici onaylı; girişte istenmez, kullanım anında sessizce;
 * verilmediyse panelde "Bağlan" izni açılır pencereyle ister). Tek kapsam hem okur hem yazar: iki ayrı onay
 * istemek tyroTrade'in uygulama kaydında iki ayrı izin demek olurdu.
 */
export const NOTES_SCOPES = ["Notes.ReadWrite"]
