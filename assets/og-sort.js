/* Огледко — reorder photos by dragging (mouse: drag; touch: press and hold, then drag) or with ‹ › buttons.
   Markup: container [data-ogsort="key"], items [data-ogsi="index"] inside it, optional buttons [data-ogsmv="key:index:-1|1"].
   Register: OGS.on('key', (from, to) => { ... }). The handler re-renders; this module only reports the move. */
(function () {
  const H = {};
  let d = null; // current drag
  const css = `.ogs-drag{position:fixed;z-index:9999;pointer-events:none;opacity:.9;transform:scale(1.06);box-shadow:0 10px 28px rgba(0,0,0,.28);border-radius:10px}
[data-ogsi].ogs-src{opacity:.3}
[data-ogsi].ogs-tg{outline:2px dashed var(--brand,#c8102e);outline-offset:2px}
[data-ogsort].ogs-on{user-select:none;-webkit-user-select:none}
[data-ogsi]{-webkit-touch-callout:none}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function items(box) { return [...box.querySelectorAll('[data-ogsi]')] }
  function target(x, y) {
    let best = null, bd = 1e9;
    for (const el of items(d.box)) {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dist = Math.hypot(x - cx, (y - cy) * 1.4);
      if (dist < bd) { bd = dist; best = el }
    }
    return best;
  }
  function start() {
    d.on = true;
    const r = d.el.getBoundingClientRect();
    d.dx = d.x - r.left; d.dy = d.y - r.top;
    const g = d.el.cloneNode(true); g.classList.add('ogs-drag'); g.removeAttribute('data-ogsi');
    g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
    g.querySelectorAll('button,select,.ogs-ar,small').forEach(x => x.remove());
    const cs = getComputedStyle(d.el); g.style.backgroundSize = cs.backgroundSize; g.style.backgroundPosition = cs.backgroundPosition; g.style.backgroundColor = cs.backgroundColor; g.style.overflow = 'hidden';
    document.body.appendChild(g); d.g = g;
    d.el.classList.add('ogs-src'); d.box.classList.add('ogs-on');
    if (navigator.vibrate) try { navigator.vibrate(15) } catch (_) {}
    move(d.x, d.y);
  }
  function move(x, y) {
    d.g.style.left = (x - d.dx) + 'px'; d.g.style.top = (y - d.dy) + 'px';
    const t = target(x, y);
    if (d.tg && d.tg !== t) d.tg.classList.remove('ogs-tg');
    d.tg = t; if (t && t !== d.el) t.classList.add('ogs-tg');
    // scroll the page when dragging near the top/bottom edge
    const m = 60; if (y < m) scrollBy(0, -12); else if (y > innerHeight - m) scrollBy(0, 12);
  }
  function end(ok) {
    if (!d) return;
    clearTimeout(d.tm);
    const c = d; d = null;
    if (!c.on) return;
    c.g && c.g.remove(); c.el.classList.remove('ogs-src'); c.box.classList.remove('ogs-on');
    c.tg && c.tg.classList.remove('ogs-tg');
    c.block = true; setTimeout(() => { c.block = false }, 0);
    swallow = Date.now();
    if (!ok || !c.tg) return;
    const from = +c.el.dataset.ogsi, to = +c.tg.dataset.ogsi;
    if (from !== to && H[c.key]) H[c.key](from, to);
  }
  let swallow = 0;

  document.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const el = e.target.closest('[data-ogsi]'); if (!el) return;
    if (e.target.closest('button,select,input,textarea,a,label')) return;
    const box = el.closest('[data-ogsort]'); if (!box || !H[box.dataset.ogsort]) return;
    d = { el, box, key: box.dataset.ogsort, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, on: false, touch: e.pointerType !== 'mouse' };
    if (d.touch) d.tm = setTimeout(() => { if (d && !d.on) start() }, 320);
    else e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!d) return;
    d.x = e.clientX; d.y = e.clientY;
    if (!d.on) {
      const far = Math.hypot(d.x - d.sx, d.y - d.sy) > 8;
      if (d.touch) { if (far) { clearTimeout(d.tm); d = null } return } // user is scrolling
      if (far) start(); else return;
    }
    move(d.x, d.y);
  });
  // while dragging on touch, stop the page from scrolling
  document.addEventListener('touchmove', e => { if (d && d.on) e.preventDefault() }, { passive: false });
  document.addEventListener('pointerup', () => end(true));
  document.addEventListener('pointercancel', () => { if (d && d.on) return; end(false) });
  document.addEventListener('contextmenu', e => { if (d) e.preventDefault() });
  document.addEventListener('click', e => { if (Date.now() - swallow < 300 && e.target.closest('[data-ogsort]')) { e.preventDefault(); e.stopPropagation() } }, true);
  // ‹ › buttons
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ogsmv]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const [k, i, dir] = b.dataset.ogsmv.split(':'); const from = +i, to = from + (+dir);
    const box = b.closest('[data-ogsort]'); const n = box ? items(box).length : 0;
    if (to < 0 || to >= n || !H[k]) return;
    H[k](from, to);
  }, true);

  window.OGS = {
    on(key, fn) { H[key] = fn },
    // move element at index `from` to index `to` in a copy of the array
    move(a, from, to) { const b = [...a]; const [x] = b.splice(from, 1); b.splice(to, 0, x); return b },
    // ‹ › buttons for item i of n
    arrows(key, i, n, cls) {
      const T = window.OG_T || (s => s);
      return `<span class="ogs-ar ${cls || ''}">${i > 0 ? `<button type="button" data-ogsmv="${key}:${i}:-1" aria-label="${T('Премести наляво')}">‹</button>` : ''}${i < n - 1 ? `<button type="button" data-ogsmv="${key}:${i}:1" aria-label="${T('Премести надясно')}">›</button>` : ''}</span>`;
    }
  };
})();
