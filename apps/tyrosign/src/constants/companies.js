// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ŞİRKETLER — DEMO: kurgusal TYRO grubu
// logoTR / logoEN public/logos/ altındaki PNG'lere işaret eder; null → varsayılan tyro logosu.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const BASE = import.meta.env.BASE_URL + 'logos/';
const logo = (id) => ({ logoTR: BASE + id + '.png', logoEN: BASE + id + '.png' });

export const COMPANIES = [
  // ── Ana Şirket ──
  { id: 'tyro-holding', group: 'Ana Şirket', name: 'TYRO Holding', nameEN: 'TYRO Holding', ...logo('tyro-holding') },

  // ── TYRO Tech ──
  { id: 'tyro-tech', group: 'TYRO Tech', name: 'TYRO Tech', nameEN: 'TYRO Tech', ...logo('tyro-tech') },
  { id: 'tyro-bulut', group: 'TYRO Tech', name: 'TYRO Bulut', nameEN: 'TYRO Cloud', ...logo('tyro-bulut') },
  { id: 'tyro-danismanlik', group: 'TYRO Tech', name: 'TYRO Danışmanlık', nameEN: 'TYRO Consulting', ...logo('tyro-danismanlik') },

  // ── TYRO Gıda ──
  { id: 'tyro-gida', group: 'TYRO Gıda', name: 'TYRO Gıda', nameEN: 'TYRO Foods', ...logo('tyro-gida') },
  { id: 'tyro-tarim', group: 'TYRO Gıda', name: 'TYRO Tarım', nameEN: 'TYRO Agriculture', ...logo('tyro-tarim') },
  { id: 'tyro-icecek', group: 'TYRO Gıda', name: 'TYRO İçecek', nameEN: 'TYRO Beverages', ...logo('tyro-icecek') },

  // ── TYRO Enerji ──
  { id: 'tyro-enerji', group: 'TYRO Enerji', name: 'TYRO Enerji', nameEN: 'TYRO Energy', ...logo('tyro-enerji') },
  { id: 'tyro-gunes', group: 'TYRO Enerji', name: 'TYRO Güneş', nameEN: 'TYRO Solar', ...logo('tyro-gunes') },

  // ── TYRO Lojistik ──
  { id: 'tyro-lojistik', group: 'TYRO Lojistik', name: 'TYRO Lojistik', nameEN: 'TYRO Logistics', ...logo('tyro-lojistik') },
  { id: 'tyro-denizcilik', group: 'TYRO Lojistik', name: 'TYRO Denizcilik', nameEN: 'TYRO Maritime', ...logo('tyro-denizcilik') },
];

export const COMPANY_GROUPS = [
  'Ana Şirket',
  'TYRO Tech',
  'TYRO Gıda',
  'TYRO Enerji',
  'TYRO Lojistik',
];

export const COMPANY_GROUP_LABELS_EN = {
  'Ana Şirket': 'Main Company',
  'TYRO Tech': 'TYRO Tech',
  'TYRO Gıda': 'TYRO Foods',
  'TYRO Enerji': 'TYRO Energy',
  'TYRO Lojistik': 'TYRO Logistics',
};
