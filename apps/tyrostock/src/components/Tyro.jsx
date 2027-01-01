// TYRO'nun Stock'taki yeri: üst şeridin sağında "Nasıl okunur?" ve küre, sayfanın başında tek öneri, altta geri alınan bildirim.
// Parçalar kitin (`@tyro/ui`), yerleşim kitteki `Shell.jsx` ile aynı. Kitin stili yalnız `.ty` kutularının içinde geçer.
import '@tyro/ui/base.css';
import '@tyro/ui/parts.css';
import '@tyro/ui/shell.css';
import '@tyro/ui/light.css';
import '@tyro/ui/look.css';
import '../styles/tyro.css';
import HelpCircleIcon from '@hugeicons/core-free-icons/HelpCircleIcon';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@tyro/ui/controls.jsx';
import { Hint } from '@tyro/ui/Hint.jsx';
import { LightProvider, useLight } from '@tyro/ui/Light.jsx';
import { Orb } from '@tyro/ui/Orb.jsx';
import { toast, Toasts as KitToasts } from '@tyro/ui/Toast.jsx';
import { useKeys } from '@tyro/ui/lib/hooks.js';
import { fmtTon, pct } from '../lib/format';
import { drill, goTo, useDrill } from '../lib/drill';
import { useMelt } from '../lib/melt';
import { agingSights, statusSights, tourOf } from '../lib/sights';
import { useStatus } from '../lib/statusStore';
import { useStock } from '../lib/store';

export { LightProvider };
export const Toasts = () => <div className="ty" data-ty-app="stock"><KitToasts /></div>;

const SEEN = 'tyrostock.gordu.v1', TOUR = 'tyrostock.tur.v1';
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }, write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* özel pencere */ } };

/** Açık bölümün bulguları; açık sayfanınkiler başta */
function useSights(page) {
  const { gRows, D } = useStock(), status = useStatus(), list = useMelt(), board = page.area === 'status';
  const aging = useMemo(() => (board ? [] : agingSights(gRows, D, list)), [board, gRows, D, list]);
  const stock = useMemo(() => (board ? statusSights(status) : []), [board, status.run, status.rows, status.trend, status.view]);
  return useMemo(() => [...aging, ...stock].sort((a, b) => (b.page === page.id) - (a.page === page.id)), [aging, stock, page.id]);
}

let openGuide = () => {};
/** Telefonda "?" hesap menüsünde durur */
export const guide = () => openGuide();

export function TyroSeat({ page, compact }) {
  const { light } = useLight(), sights = useSights(page), covered = useDrill().length > 0;
  const [seen, setSeen] = useState(() => read(SEEN) ?? []), [novice, setNovice] = useState(() => !read(TOUR));
  const fresh = sights.filter((s) => !seen.includes(s.id)), n = fresh.length;
  const learnt = useCallback(() => { setNovice(false); write(TOUR, 1); }, []);
  const teach = () => { learnt(); light(tourOf(page.id)); };
  const shine = () => {
    const list = n ? fresh : sights;
    if (!list.length) { light([{ text: 'Şimdilik söyleyecek yeni bir şey yok.' }]); return; }
    light(list.map((s) => ({ ...s, before: () => { if (new URLSearchParams(window.location.search).get('sayfa') !== (s.page === 'home' ? null : s.page)) goTo(s.page); s.before(); } })));
    const next = [...new Set([...seen, ...list.map((s) => s.id)])].slice(-80); setSeen(next); write(SEEN, next);
  };
  useEffect(() => { openGuide = teach; });
  useKeys({ t: shine }, !covered);
  return (
    <span className="ty fam-tyro" data-ty-app="stock">
      {!compact && <Button className="ty-help" data-new={novice || undefined} kind="ghost" icon={HelpCircleIcon} tip="Nasıl okunur?" onAnimationEnd={learnt} onClick={teach} />}
      <button type="button" className="ty-tyro" data-lit={n || undefined} data-tip={n ? `TYRO ${n} şey gördü` : 'TYRO'} aria-label={n ? `TYRO, ${n} yeni içgörü` : 'TYRO'} onClick={shine}><Orb size={30} />{n > 0 && <span className="ty-tyro-dots"><i style={{ '--a': '-45deg' }} /></span>}</button>
    </span>
  );
}

const HINTED = new Set(['home', 'risk', 'stok-panosu']);
/** Sayfanın tek önerisi. Düğme işi yapar, veri değiştiyse geri alınır */
export function PageHint({ page }) {
  const sights = useSights(page), mine = HINTED.has(page.id) ? sights.filter((s) => s.page === page.id) : [];
  return <div className="ty fam-hint" data-ty-app="stock"><Hint of={mine.map(({ action: a, ...s }) => ({ ...s, action: { label: a.label, run: () => { const undo = a.run(); if (a.done !== false) toast(a.done, { undo }); } } }))} /></div>;
}

/** Selamın altında günün tek gerçeği: "Kritik stok" rakamıyla aynı hesap */
export function DayFact() {
  const { gRows, D } = useStock(), q = gRows.reduce((s, r) => s + (r[27] >= 180 ? r[8] : 0), 0);
  return q > 0 ? <button type="button" className="fam-fact" onClick={() => drill({ type: 'old', from: 180 })}>Kritik stok <b>{fmtTon(q)}</b>, payı {pct((q / (D.s.totalQty || 1)) * 100)}</button> : 'Kritik stok yok';
}
