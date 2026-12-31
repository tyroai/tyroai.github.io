import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { feature } from 'topojson-client';
import world from '../data/world-110m.json';
import provinces from '../data/turkey-provinces.json';
import { bandOf } from '../lib/aging';
import { shortTon } from '../lib/format';
import { Icon } from './Icons';

// STOK HARİTASI (tyroTrade gemi haritasıyla aynı altlık ve denetimler): ülke ya da il, ortalama stok yaşına (ya da `look`a) göre boyanır; daire miktarla büyür.
// Altlık haritası alınamazsa (ağ kısıtı) aynı görünüm kendi sınır verimizle çizilir: harita hiçbir zaman boş kalmaz.
const BASE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
const COUNTRY_EN = { 'Türkiye': 'Turkey', ABD: 'United States of America', Kanada: 'Canada', 'Belçika': 'Belgium', Romanya: 'Romania', Irak: 'Iraq', Gana: 'Ghana', Sudan: 'Sudan' };
const PROVINCE = { 'Bandırma': 'Balıkesir', 'Adapazarı': 'Sakarya', 'İskenderun': 'Hatay' };   // ilçe adıyla gelen tesis şehirleri
const VIEW = { world: [[-122, -8], [62, 60]], turkey: [[25.6, 35.6], [45, 42.4]] };
const LOCALE = { 'CooperativeGesturesHandler.WindowsHelpText': 'Yakınlaştırmak için Ctrl tuşuyla kaydırın', 'CooperativeGesturesHandler.MacHelpText': 'Yakınlaştırmak için ⌘ tuşuyla kaydırın', 'CooperativeGesturesHandler.MobileHelpText': 'Haritayı iki parmakla gezdirin', 'AttributionControl.ToggleAttribution': 'Harita kaynağı' };
// Tarih çizgisini aşan sınırlar (Rusya, Fiji) harita boyunca uzamasın diye tek yana açılır; Antarktika çizilmez
const unwrap = (ring) => { const x = ring.map((p) => p[0]); return Math.max(...x) - Math.min(...x) > 180 ? ring.map(([a, b]) => [a < 0 ? a + 360 : a, b]) : ring; };
const all = feature(world, world.objects.countries);
const countries = { ...all, features: all.features.filter((f) => f.properties.name !== 'Antarctica').map((f) => ({ ...f, geometry: { ...f.geometry, coordinates: f.geometry.type === 'Polygon' ? f.geometry.coordinates.map(unwrap) : f.geometry.coordinates.map((p) => p.map(unwrap)) } })) };
const LOCAL_STYLE = {
  version: 8,
  sources: { land: { type: 'geojson', data: countries } },
  layers: [{ id: 'sea', type: 'background', paint: { 'background-color': '#e3e8ec' } }, { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#fafaf8' } }, { id: 'land-line', type: 'line', source: 'land', paint: { 'line-color': '#d5d9de', 'line-width': 0.7 } }],
};
/** Haritada yeri olmayan toplamlar (gemi, sistem kodu, yurt dışı) yalnız listede durur */
export const OFF_MAP = new Set(['Diğer', 'Yurtdışı']);

/** Varsayılan görünüm yaşlandırmadır; `look` verilen ekran rengi ve ipucunu kendisi belirler: { color(yer), note(yer) } */
const AGE = { color: (p) => bandOf(p.a).c, note: (p) => `${shortTon(p.q)} · ort. ${p.a} gün · ${p.fc} tesis` };
function areasOf(mode, places, look) {
  const acc = {};
  places.forEach((p) => { const k = mode === 'world' ? COUNTRY_EN[p.n] : PROVINCE[p.n] || p.n; if (!k) return; const o = (acc[k] ||= { q: 0, d: 0, top: p }); o.q += p.q; o.d += p.q * p.a; if (p.q > o.top.q) o.top = p; });
  const src = mode === 'world' ? countries : provinces;
  return { type: 'FeatureCollection', features: src.features.filter((f) => mode === 'turkey' || acc[f.properties.name]).map((f) => { const o = acc[f.properties.name]; return { type: 'Feature', geometry: f.geometry, properties: { place: o?.top.n || '', color: !o ? 'rgba(0,0,0,0)' : look === AGE ? bandOf(o.q ? Math.round(o.d / o.q) : 0).c : look.color(o.top) } }; }) };
}

export function StockMap({ mode, places, selected, onSelect, look = AGE }) {
  const box = useRef(null), map = useRef(null), pins = useRef([]), pick = useRef(onSelect), [ready, setReady] = useState(0);
  pick.current = onSelect;
  const shown = useMemo(() => places.filter((p) => !OFF_MAP.has(p.n) && p.q > 0).sort((a, b) => b.q - a.q), [places]);
  const areas = useMemo(() => areasOf(mode, shown, look), [mode, shown, look]);
  const latest = useRef(areas); latest.current = areas;

  // Çakışan adlar gizlenir: büyük stok önce yazılır, ötekinin adı üzerine gelince açılır
  const declutter = () => {
    const taken = [];
    pins.current.forEach(({ el }) => { delete el.dataset.compact; });
    pins.current.forEach(({ el, on }) => {
      const dot = el.querySelector('i').getBoundingClientRect(), tag = el.querySelector('span').getBoundingClientRect();
      const hit = !on && taken.some((t) => tag.left < t.right + 3 && tag.right > t.left - 3 && tag.top < t.bottom + 2 && tag.bottom > t.top - 2);
      if (hit) el.dataset.compact = ''; else taken.push(tag);
      taken.push(dot);
    });
  };

  useEffect(() => {
    const m = new maplibregl.Map({ container: box.current, style: BASE, bounds: VIEW[mode], fitBoundsOptions: { padding: 24 }, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: true, renderWorldCopies: false, maxZoom: 9, locale: LOCALE });
    map.current = m;
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    let local = false;
    const goLocal = () => { if (local) return; local = true; m.setStyle(LOCAL_STYLE); };
    const slow = setTimeout(() => { if (!m.isStyleLoaded() && !m.getSource('areas')) goLocal(); }, 7000);
    m.on('error', () => { if (!m.getSource('areas')) goLocal(); });
    m.on('style.load', () => {
      clearTimeout(slow);
      const layers = m.getStyle().layers, first = layers.find((l) => l.type === 'symbol')?.id;
      layers.forEach((l) => { if (/^place_(country|continent|state|city|capital|town)/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none'); });   // yer adını kendi etiketimiz yazar
      m.addSource('areas', { type: 'geojson', data: latest.current });
      m.addLayer({ id: 'areas-fill', type: 'fill', source: 'areas', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['case', ['==', ['get', 'place'], ''], 0, 0.26] } }, first);
      m.addLayer({ id: 'areas-line', type: 'line', source: 'areas', paint: { 'line-color': ['case', ['==', ['get', 'place'], ''], '#c9ced6', ['get', 'color']], 'line-width': ['case', ['==', ['get', 'place'], ''], 0.5, 1], 'line-opacity': 0.7 } }, first);
      m.addLayer({ id: 'areas-on', type: 'line', source: 'areas', filter: ['==', ['get', 'place'], '—'], paint: { 'line-color': ['get', 'color'], 'line-width': 2.2 } }, first);
      m.once('idle', () => box.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));   // kaynak bilgisi «i» düğmesinde durur
      setReady((n) => n + 1);
    });
    m.on('click', 'areas-fill', (e) => { const p = e.features?.[0]?.properties.place; if (p) pick.current(p); });
    m.on('mousemove', 'areas-fill', (e) => { m.getCanvas().style.cursor = e.features?.[0]?.properties.place ? 'pointer' : ''; });
    m.on('mouseleave', 'areas-fill', () => { m.getCanvas().style.cursor = ''; });
    m.on('moveend', declutter);
    const ro = new ResizeObserver(() => m.resize()); ro.observe(box.current);
    return () => { clearTimeout(slow); ro.disconnect(); m.remove(); map.current = null; };
  }, []);

  useEffect(() => { map.current?.getSource('areas')?.setData(areas); }, [areas, ready]);
  const reset = (duration = 500) => map.current?.fitBounds(VIEW[mode], { padding: 24, duration });
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } reset(700); }, [mode]);

  useEffect(() => {
    const m = map.current, max = Math.max(...shown.map((p) => p.q), 1);
    pins.current.forEach((p) => p.marker.remove());
    pins.current = shown.map((p, i) => {
      const el = document.createElement('button'), size = 10 + 34 * Math.sqrt(p.q / max), dot = document.createElement('i'), tag = document.createElement('span'), name = document.createElement('b');
      el.type = 'button'; el.className = 'mp-pin'; el.style.zIndex = String(500 - i); el.setAttribute('aria-pressed', String(p.n === selected)); el.setAttribute('aria-label', `${p.n}: ${look.note(p)}`);
      el.dataset.tip = `${p.n}\n${look.note(p)}`;
      el.style.setProperty('--r', `${size / 2}px`); dot.style.cssText = `width:${size}px;height:${size}px;--c:${look.color(p)}`; name.textContent = p.n; tag.append(name, ` ${shortTon(p.q)}`); el.append(dot, tag);
      el.addEventListener('click', (e) => { e.stopPropagation(); pick.current(p.n); });
      return { el, on: p.n === selected, marker: new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(m) };
    });
    declutter();
    if (m.getLayer('areas-on')) m.setFilter('areas-on', ['==', ['get', 'place'], selected || '—']);
  }, [shown, selected, ready, look]);

  return (
    <div className="mp">
      <div ref={box} className="mp-canvas" role="region" aria-label={mode === 'world' ? 'Dünya stok haritası' : 'Türkiye stok haritası'} />
      <div className="mp-ctl" role="group" aria-label="Harita denetimleri">
        <button type="button" aria-label="Yakınlaştır" title="Yakınlaştır" onClick={() => map.current?.zoomIn({ duration: 250 })}><Icon name="plus" size={16} w={1.9} /></button>
        <button type="button" aria-label="Uzaklaştır" title="Uzaklaştır" onClick={() => map.current?.zoomOut({ duration: 250 })}><Icon name="minus" size={16} w={1.9} /></button>
        <button type="button" aria-label="Bütün harita" title="Bütün harita" onClick={() => reset()}><Icon name="center" size={16} w={1.9} /></button>
      </div>
    </div>
  );
}
