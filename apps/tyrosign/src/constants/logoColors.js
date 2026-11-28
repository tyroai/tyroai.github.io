// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LOGO RENKLERİ — işaretin üç tonu (tone · deep · curve) ve yazının iki parçası
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Kurumsal logonun kendi renkleri (tyrosignlogo.jpg'den ölçüldü). Açık zeminde ve varsayılanda. */
export const BRAND_LOGO_COLORS = {
  tone: '#6c74b5',  // sol parça, üst kol, "sign"
  deep: '#464e7f',  // gövde
  curve: '#212650', // kıvrım
  tyro: '#1e467a',
  sign: '#6c74b5',
};

/**
 * Koyu zemin (Navy · Gradient · Charcoal başlık, giriş ekranının sol paneli): "tyro" beyaz,
 * lavanta bir ton açılır — kurumsal lavanta lacivertte 2,6:1 kalıyor, bu ton 4,8:1. Gövde ve
 * kıvrım da birer ton kayar (kurumsal ana ton ve gövde), işaretin iç ilişkisi korunur.
 */
export const BRAND_LOGO_COLORS_ON_DARK = {
  tone: '#9da3dc',
  deep: '#6c74b5',
  curve: '#464e7f',
  tyro: '#ffffff',
  sign: '#9da3dc',
};

/** Başlık temasına göre logo renkleri. Varsayılan tema (light) kurumsal logoyu taşır. */
export const HEADER_LOGO_COLORS = {
  light: BRAND_LOGO_COLORS,
  navy: BRAND_LOGO_COLORS_ON_DARK,
  gradient: BRAND_LOGO_COLORS_ON_DARK,
  charcoal: BRAND_LOGO_COLORS_ON_DARK,
};
