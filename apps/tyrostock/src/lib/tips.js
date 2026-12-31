// İPUCU KATMANI: uzun açıklama sayfada yer kaplamaz, «i» simgesinin (ui.jsx `Info`) kutusunda çıkar.
//   Metin sayfada gizli durur (ekran okuyucu aria-describedby ile okur); burada kopyası tek kutuda gösterilir. Aynı kutu `data-tip` taşıyan öğelerin kısa ipucunu da gösterir.
//   Açılış: üzerine gelmek · klavye odağı · dokunmak (sabitler). Kapanış: uzaklaşmak · dışarı tıklamak · kaydırmak · Esc.
const GAP = 8, EDGE = 12;

export function installTips(doc = document) {
  if (doc.querySelector('.tc-tipbox')) return;
  const box = doc.createElement('div');
  box.className = 'tc-tipbox'; box.setAttribute('aria-hidden', 'true'); box.hidden = true;
  doc.body.append(box);
  let el = null, pinned = false, timer = 0, since = 0;

  const place = () => {
    const r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, vw = doc.documentElement.clientWidth, vh = window.innerHeight;
    let left, top;
    if (el.hasAttribute('data-tip')) {                                  // grafik işareti: tam üstünde, ortalı
      left = r.left + r.width / 2 - w / 2; top = r.top - GAP - h; if (top < EDGE) top = r.bottom + GAP;
    } else {                                                            // «i»: önce yanda, yer yoksa altında ya da üstünde
      const side = r.right + GAP, fits = side + w <= vw - EDGE;
      left = fits ? side : r.left - 10; top = fits ? r.top - 10 : r.bottom + GAP + h <= vh - EDGE ? r.bottom + GAP : r.top - GAP - h;
    }
    box.style.left = `${Math.max(EDGE, Math.min(left, vw - w - EDGE))}px`;
    box.style.top = `${Math.max(EDGE, Math.min(top, vh - h - EDGE))}px`;
  };
  const close = () => { clearTimeout(timer); if (!el) return; delete el.dataset.on; el = null; pinned = false; box.hidden = true; };
  const open = (target, pin = false) => {
    clearTimeout(timer);
    if (!target.isConnected) return;
    if (el !== target) {
      const short = target.getAttribute('data-tip'), text = target.parentElement?.querySelector('.tc-tip-text');
      if (!short && !text) return;
      close(); el = target;
      if (short) box.replaceChildren(...short.split('\n').map((line, i) => { const p = doc.createElement(i ? 'span' : 'b'); p.textContent = line; return p; }));
      else { el.dataset.on = ''; box.replaceChildren(...Array.from(text.childNodes, (n) => n.cloneNode(true))); }
      box.toggleAttribute('data-short', !!short);
      box.hidden = false; since = performance.now(); place();
    }
    pinned = pin;
  };
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const info = (t) => t?.closest?.('.tc-i');

  doc.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || pinned) return;
    if (box.contains(e.target)) { clearTimeout(timer); return; }
    const hit = info(e.target) || e.target.closest?.('[data-tip]');
    if (hit) { if (hit === el) clearTimeout(timer); else if (el?.hasAttribute('data-tip')) open(hit); else later(() => open(hit), 90); } else later(close, el ? 120 : 0);
  });
  doc.documentElement.addEventListener('pointerleave', () => { if (!pinned) close(); });
  doc.addEventListener('focusin', (e) => { const b = info(e.target) || e.target.closest?.('[data-tip]'); if (b && e.target.matches(':focus-visible')) open(b); });
  doc.addEventListener('focusout', () => { if (!pinned) close(); });
  // Yakalama aşamasında: «i» bir düğmenin ya da kartın içindeyse onu tetiklemez
  window.addEventListener('click', (e) => {
    const b = info(e.target);
    if (b) { e.preventDefault(); e.stopPropagation(); if (el === b && pinned) close(); else open(b, true); } else if (el && !box.contains(e.target)) close();
  }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && el) { e.stopPropagation(); close(); } }, true);
  window.addEventListener('scroll', (e) => { if (!el || e.target === box) return; if (performance.now() - since < 200) place(); else close(); }, true);
  window.addEventListener('resize', close);
}
