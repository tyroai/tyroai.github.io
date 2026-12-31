// METİN EŞLEŞTİRME: bütün arama kutuları bu kuralı kullanır. Büyük/küçük harf ve Türkçe karakter farkı yok sayılır:
// "izmir" = "İZMİR", "kirmizi" = "Kırmızı", "cicek" = "Çiçek".
export const fold = (s) => String(s ?? '').replace(/[İIı]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Yazılan metnin kelimeleri; her kelime aranır, sıra önemli değildir */
export const words = (q) => fold(q).split(/\s+/).filter(Boolean);
/** Metin, yazılan bütün kelimeleri içeriyor mu */
export const hasWords = (text, list) => { if (!list.length) return true; const t = fold(text); return list.every((w) => t.includes(w)); };
