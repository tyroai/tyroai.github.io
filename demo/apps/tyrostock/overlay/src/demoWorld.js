// tyro Stock demosunun dünyası — TAMAMEN KURGUSAL: boya ve yapı kimyasalları üreten hayalî bir grup.
// Şirketler, tesis kodları, yerler ve tür kuralları tek yerde: ekranın eşlemeleri de veri üretici de buradan okur.
// Öteki veri setlerinde yerler ve kodlar aynı kalır, şirketlerin adı ve grubu sektöre uyar (demoSets.js, ortak dünya).
//
// Tesis kodu konuşur: ülke (Türkiye'de il plakasıyla) + nokta + tür harfi + sıra.
//   TR41.01 Kocaeli'deki ilk tesis · F fason üretici · D kiralık depo · G gümrüklü saha

import { company } from '@tyro/world/companies.js';
import { SECTOR } from './demoSets';

const CITIES = {
  TR03: ['Afyonkarahisar', [38.76, 30.54]],
  TR07: ['Antalya', [36.9, 30.71]],
  TR17: ['Çanakkale', [40.15, 26.41]],
  TR20: ['Denizli', [37.78, 29.09]],
  TR23: ['Elazığ', [38.67, 39.22]],
  TR25: ['Erzurum', [39.9, 41.27]],
  TR38: ['Kayseri', [38.72, 35.49]],
  TR41: ['Kocaeli', [40.77, 29.92]],
  TR45: ['Manisa', [38.62, 27.43]],
  TR58: ['Sivas', [39.75, 37.02]],
  TR64: ['Uşak', [38.68, 29.41]],
  TR81: ['Düzce', [40.84, 31.16]],
};
/** ülke kodu → [ad, haritadaki İngilizce ad, konum] */
const COUNTRIES = {
  TR: ['Türkiye', 'Turkey', [39, 35]],
  IT: ['İtalya', 'Italy', [43.6, 11.6]],
  ES: ['İspanya', 'Spain', [39.9, -2.6]],
  PL: ['Polonya', 'Poland', [52.1, 19.4]],
  MA: ['Fas', 'Morocco', [32.2, -6.4]],
  UZ: ['Özbekistan', 'Uzbekistan', [41.2, 64.2]],
};
/** şirket kodu → [ünvan, grup, seçim kutusundaki bölüm, para birimi, bir doların karşılığı] */
const MAIN_COMPANY = {
  TYBO: ['TYRO Boya Sanayi A.Ş.', 'Boya', 'Türkiye', 'TRY', 40],
  TYYK: ['TYRO Yapı Kimyasalları A.Ş.', 'Yapı Kimyasalları', 'Türkiye', 'TRY', 40],
  TYIZ: ['TYRO Yalıtım Sistemleri A.Ş.', 'Yapı Kimyasalları', 'Türkiye', 'TRY', 40],
  TYLJ: ['TYRO Lojistik ve Depolama A.Ş.', 'Lojistik', 'Türkiye', 'TRY', 40],
  TYIT: ['TYRO Colori S.r.l.', 'Boya', 'Yurt dışı', 'EUR', 0.9],
  TYES: ['TYRO Pinturas S.L.', 'Boya', 'Yurt dışı', 'EUR', 0.9],
  TYPL: ['TYRO Farby Sp. z o.o.', 'Yapı Kimyasalları', 'Yurt dışı', 'PLN', 3.9],
  TYFA: ['TYRO Peintures Maroc SARL', 'Yapı Kimyasalları', 'Yurt dışı', 'MAD', 9.8],
  TYUZ: ['TYRO Qurilish MChJ', 'Yapı Kimyasalları', 'Yurt dışı', 'UZS', 12600],
};
const COMPANY = !SECTOR ? MAIN_COMPANY : Object.fromEntries(Object.entries(MAIN_COMPANY).map(([id, [, group, ...rest]]) => [id, [
  SECTOR.firms[id] ?? company(id).name, { Boya: SECTOR.lines[0], 'Yapı Kimyasalları': SECTOR.lines[1] }[group] ?? group, ...rest,
]]));

export const COMPANIES = Object.fromEntries(Object.entries(COMPANY).map(([id, [name]]) => [id, name]));
export const COMPANY_LIST = Object.entries(COMPANY).map(([id, [name, group, tab]], order) => ({ id, name, group, tab, order }));
export const TABS = ['Türkiye', 'Yurt dışı'];
export const TRY_PER_USD = 40;
/** [para birimi, bir doların karşılığı] */
export const currencyOf = (id) => (COMPANY[id] || COMPANY.TYBO).slice(3);

// ── Ekranın eşlemeleri ──
export const CGRP = Object.fromEntries(Object.entries(COMPANY).map(([id, [, group]]) => [id, group]));
export const CLL = Object.fromEntries(Object.values(CITIES));
export const COUNTRY_LL = { ...Object.fromEntries(Object.values(COUNTRIES).map(([name, , ll]) => [name, ll])), 'Diğer': [30, -20] };
export const COUNTRY_EN = Object.fromEntries(Object.values(COUNTRIES).map(([name, en]) => [name, en]));

const TYPE = { F: 'fason', D: 'dis', G: 'disticaret' };
export const gT = (code) => TYPE[String(code || '').split('.')[1]?.[0]] || (code ? 'own' : 'dis');
export const gC = (code) => CITIES[String(code || '').split('.')[0]]?.[0] || 'Yurtdışı';
export const gCountry = (code) => COUNTRIES[String(code || '').slice(0, 2)]?.[0] || 'Diğer';
/** Stok Durumu'nun yer eşlemesi */
export function placeOf(_company, site) {
  const country = gCountry(site);
  return { country, city: country === 'Diğer' ? 'Diğer' : gC(site) };
}
