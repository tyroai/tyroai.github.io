// MENÜ: kenar çubuğu, arama ve sayfa başlıkları buradan okur. `items` taşıyan satır açılır kapanır alt menüdür; `short` alt menüdeki kısa addır.
export const NAV = [
  { key: 'aging', label: 'Stok Yaşlandırma', items: [
    { id: 'home', label: 'Yaşlandırma', icon: 'home' },
    { id: 'risk', label: 'Risk Radarı', icon: 'radar' },
    { id: 'insights', label: 'AI | İçgörüler', icon: 'idea' },
    { key: 'data', label: 'Veriler', icon: 'database', items: [
      { id: 'erp', label: 'ERP Veriler', short: 'ERP', icon: 'table' },
      { id: 'raw', label: 'Ham Veriler', short: 'Ham', icon: 'raw' },
    ] },
    { key: 'reports', label: 'Raporlama', icon: 'report', items: [
      { id: 'breakdown', label: 'Kırılım Raporu', icon: 'breakdown' },
      { id: 'stock', label: 'Stok Raporu', icon: 'warehouse' },
    ] },
  ] },
  { key: 'status', label: 'Stok Durumu', items: [
    { id: 'stok-panosu', label: 'Stok', icon: 'layers' },
    { id: 'stok-durumu', label: 'Stok Durum Raporu', icon: 'package' },
    { id: 'stok-karsilastirma', label: 'Tarih Karşılaştırma', icon: 'trend' },
  ] },
];
export const PROFILE = { id: 'profile', label: 'Profilim', icon: 'user' };
export const HELP = { id: 'yardim', label: 'Yardım', icon: 'help' };
export const PAGES = [...NAV.flatMap((g) => g.items.flatMap((n) => (n.items ? n.items.map((c) => ({ ...c, parent: n.label })) : n)).map((n) => ({ ...n, group: g.label, area: g.key }))), HELP, PROFILE];
export const pageOf = (id) => PAGES.find((p) => p.id === id) || PAGES[0];
