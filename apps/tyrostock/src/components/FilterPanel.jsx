import { useMemo } from 'react';
import { FILTERS, facetsOf, searchRows } from '../lib/filters';
import { fN } from '../lib/format';
import { useStock } from '../lib/store';
import { Btn, Combo, Drawer, Switch } from './ui';

// ORTAK SÜZGEÇ: bütün ekranlara uygulanır ve tarayıcıda hatırlanır. ERP Veriler'de seçenekler bütün satırlardan gelir.
export function FilterPanel({ allRows, onClose }) {
  const { rows, calcRows, gRows, rawRows, query, filter, setFilter, filterCount, resetFilters, incTransit, setIncTransit, incFark, setIncFark } = useStock();
  const opts = useMemo(() => facetsOf(searchRows(allRows ? rows : calcRows, query), filter), [allRows, rows, calcRows, query, filter]);
  const any = filterCount > 0 || incTransit || incFark;
  return (
    <Drawer title="Filtreler" sub="Bütün ekranlara uygulanır; seçenekler birbirine göre daralır" onClose={onClose}
      foot={<><Btn disabled={!any} onClick={() => { resetFilters(); setIncTransit(false); setIncFark(false); }}>Temizle</Btn><Btn variant="primary" onClick={onClose}>{fN((allRows ? rawRows : gRows).length)} satırı göster</Btn></>}>
      <div className="sx-form">{FILTERS.map((f) => <Combo key={f.k} label={f.l} value={filter[f.k]} options={opts[f.k]} onChange={(v) => setFilter((x) => ({ ...x, [f.k]: v }))} />)}</div>
      <h3 className="sx-sub">Hesaba katılan ambarlar</h3>
      <Switch checked={incTransit} onChange={setIncTransit} hint="Adında «transit» geçen ambarlar">Transit ambarları</Switch>
      <Switch checked={incFark} onChange={setIncFark} hint="Adında «fark» geçen ambarlar">Fark ambarları</Switch>
    </Drawer>
  );
}
