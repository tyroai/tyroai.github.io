import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { feature } from 'topojson-client';
import world from '../data/world-110m.json';
import provinces from '../data/turkey-provinces.json';
import { COUNTRY_EN } from '../demoWorld';
import { bandOf } from '../lib/aging';
import { shortTon } from '../lib/format';
import { NIGHT, nightMap } from '../lib/nightMap';
import { solid, useTheme } from '../lib/theme';
import { Icon } from './Icons';

const BASE = { light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json', dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json' };
const PROVINCE = {};
const VIEW = { world: [[-14, 24], [76, 57]], turkey: [[25.6, 35.6], [45, 42.4]] };
const LOCALE = { 'Map.Title': 'Harita', 'Marker.Title': 'Yer', 'CooperativeGesturesHandler.WindowsHelpText': 'Yakınlaştırmak için Ctrl tuşuyla kaydırın', 'CooperativeGesturesHandler.MacHelpText': 'Yakınlaştırmak için ⌘ tuşuyla kaydırın', 'CooperativeGesturesHandler.MobileHelpText': 'Haritayı iki parmakla gezdirin', 'AttributionControl.ToggleAttribution': 'Harita kaynağı' };
const unwrap = (ring) => { const x = ring.map((p) => p[0]); return Math.max(...x) - Math.min(...x) > 180 ? ring.map(([a, b]) => [a < 0 ? a + 360 : a, b]) : ring; };
const all = feature(world, world.objects.countries);
const countries = { ...all, features: all.features.filter((f) => f.properties.name !== 'Antarctica').map((f) => ({ ...f, geometry: { ...f.geometry, coordinates: f.geometry.type === 'Polygon' ? f.geometry.coordinates.map(unwrap) : f.geometry.coordinates.map((p) => p.map(unwrap)) } })) };
const localStyle = (sea, land, line) => ({
  version: 8,
  sources: { land: { type: 'geojson', data: countries } },
  layers: [{ id: 'sea', type: 'background', paint: { 'background-color': sea } }, { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': land } }, { id: 'land-line', type: 'line', source: 'land', paint: { 'line-color': line, 'line-width': 0.7 } }],
});
const LOCAL = { light: localStyle('#e3e8ec', '#fafaf8', '#d5d9de'), dark: localStyle(NIGHT.sea, NIGHT.land, NIGHT.line) };
export const OFF_MAP = new Set(['Diğer', 'Yurtdışı']);

const AGE = { color: (p) => bandOf(p.a).c, note: (p) => `${shortTon(p.q)} · ort. ${p.a} gün · ${p.fc} tesis` };
function areasOf(mode, places, look) {
  const acc = {};
  places.forEach((p) => { const k = mode === 'world' ? COUNTRY_EN[p.n] : PROVINCE[p.n] || p.n; if (!k) return; const o = (acc[k] ||= { q: 0, d: 0, top: p }); o.q += p.q; o.d += p.q * p.a; if (p.q > o.top.q) o.top = p; });
  const src = mode === 'world' ? countries : provinces;
  return { type: 'FeatureCollection', features: src.features.filter((f) => mode === 'turkey' || acc[f.properties.name]).map((f) => { const o = acc[f.properties.name]; return { type: 'Feature', geometry: f.geometry, properties: { place: o?.top.n || '', color: !o ? 'rgba(0,0,0,0)' : solid(look === AGE ? bandOf(o.q ? Math.round(o.d / o.q) : 0).c : look.color(o.top)) } }; }) };
}

export function StockMap({ mode, places, selected, onSelect, look = AGE }) {
  const box = useRef(null), map = useRef(null), pins = useRef([]), pick = useRef(onSelect), [ready, setReady] = useState(0), theme = useTheme(), stay = useRef(null);
  pick.current = onSelect;
  const shown = useMemo(() => places.filter((p) => !OFF_MAP.has(p.n) && p.q > 0).sort((a, b) => b.q - a.q), [places]);
  const areas = useMemo(() => areasOf(mode, shown, look), [mode, shown, look, theme]);
  const latest = useRef(areas); latest.current = areas;

  const declutter = () => {
    if (!box.current) return;
    const room = box.current.getBoundingClientRect(), ctl = box.current.parentElement.querySelector('.mp-ctl');
    const hit = (a, list) => list.some((t) => a.left < t.right + 3 && a.right > t.left - 3 && a.top < t.bottom + 2 && a.bottom > t.top - 2);
    const inside = (a) => a.left > room.left + 3 && a.right < room.right - 3 && a.top > room.top + 3 && a.bottom < room.bottom - 3;
    const over = (a, d) => (Math.max(0, Math.min(a.right, d.right) - Math.max(a.left, d.left)) * Math.max(0, Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top))) / (d.width * d.height);
    const all = pins.current.map(({ el, on }) => ({ el, on, dot: el.querySelector('i').getBoundingClientRect() })).sort((a, b) => b.on - a.on), taken = ctl ? [ctl.getBoundingClientRect()] : [];
    all.forEach(({ el, on, dot }, i) => {
      delete el.dataset.compact;
      const spots = ['below', 'above', 'right', 'left'].map((at, side) => {
        el.dataset.at = at; el.style.setProperty('--dx', '0px');
        const b = el.querySelector('span').getBoundingClientRect(), dx = Math.max(0, room.left + 4 - b.left) - Math.max(0, b.right - room.right + 4), go = side < 2 && Math.abs(dx) < b.width / 2 - 8 ? dx : 0;
        const r = { left: b.left + go, right: b.right + go, top: b.top, bottom: b.bottom };
        return { at, r, go, cover: Math.max(0, ...all.map((o) => (o.el === el ? 0 : over(r, o.dot)))) };
      });
      const bigger = all.slice(0, i).map((o) => o.dot);
      const free = spots.filter(({ r, cover }) => cover < 0.3 && (inside(r) || !inside(dot)) && !hit(r, taken) && !hit(r, bigger)).sort((a, b) => a.cover - b.cover)[0], spot = free || spots[0];
      el.dataset.at = spot.at; el.style.setProperty('--dx', `${spot.go}px`);
      if (free || on) taken.push(spot.r); else el.dataset.compact = '';
    });
  };

  useEffect(() => {
    const m = new maplibregl.Map({ container: box.current, ...(stay.current || { bounds: VIEW[mode], fitBoundsOptions: { padding: 24 } }), attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: true, renderWorldCopies: false, maxZoom: 9, locale: LOCALE });
    map.current = m;
    m.setStyle(BASE[theme], { transformStyle: (_, next) => (theme === 'dark' ? nightMap(next) : next) });
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    let local = false;
    const goLocal = () => { if (local) return; local = true; m.setStyle(LOCAL[theme]); };
    const slow = setTimeout(() => { if (!m.isStyleLoaded() && !m.getSource('areas')) goLocal(); }, 7000);
    m.on('error', () => { if (!m.getSource('areas')) goLocal(); });
    m.on('style.load', () => {
      clearTimeout(slow);
      const layers = m.getStyle().layers, first = layers.find((l) => l.type === 'symbol')?.id;
      layers.forEach((l) => { if (/^place_(country|continent|state|city|capital|town)/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none'); });
      m.addSource('areas', { type: 'geojson', data: latest.current });
      m.addLayer({ id: 'areas-fill', type: 'fill', source: 'areas', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['case', ['==', ['get', 'place'], ''], 0, theme === 'dark' ? 0.3 : 0.26] } }, first);
      m.addLayer({ id: 'areas-line', type: 'line', source: 'areas', paint: { 'line-color': ['case', ['==', ['get', 'place'], ''], theme === 'dark' ? NIGHT.line : '#c9ced6', ['get', 'color']], 'line-width': ['case', ['==', ['get', 'place'], ''], 0.5, 1], 'line-opacity': 0.7 } }, first);
      m.addLayer({ id: 'areas-on', type: 'line', source: 'areas', filter: ['==', ['get', 'place'], '—'], paint: { 'line-color': ['get', 'color'], 'line-width': 2.2 } }, first);
      m.once('idle', () => box.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
      setReady((n) => n + 1);
    });
    m.on('click', 'areas-fill', (e) => { const p = e.features?.[0]?.properties.place; if (p) pick.current(p); });
    m.on('mousemove', 'areas-fill', (e) => { m.getCanvas().style.cursor = e.features?.[0]?.properties.place ? 'pointer' : ''; });
    m.on('mouseleave', 'areas-fill', () => { m.getCanvas().style.cursor = ''; });
    m.on('moveend', declutter);
    const ro = new ResizeObserver(() => m.resize()); ro.observe(box.current);
    return () => { stay.current = { center: m.getCenter(), zoom: m.getZoom() }; clearTimeout(slow); ro.disconnect(); m.remove(); map.current = null; };
  }, [theme]);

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
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(m);
      el.setAttribute('aria-label', `${p.n}, ${look.note(p).replaceAll(' · ', ', ')}`);
      return { el, on: p.n === selected, marker };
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
