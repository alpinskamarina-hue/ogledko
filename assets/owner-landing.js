// Огледко Owner landing: icons, schemes that start when visible, early-access counter.
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = 'IntersectionObserver' in window;
  // Brand icons in the solution map
  if (window.OGI) document.querySelectorAll('.sl .ic[data-i]').forEach(el => { el.innerHTML = OGI.svg(el.dataset.i); });
  // Map rows: connector draws, then the solution slides in
  document.querySelectorAll('.map .row').forEach((r, i) => r.style.setProperty('--d', (i % 6) * 0.08 + 's'));
  const once = (sel, cls, th) => {
    const els = document.querySelectorAll(sel);
    if (!io || still) { els.forEach(e => e.classList.add(cls)); return; }
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add(cls); o.unobserve(e.target); } }), { threshold: th || .3 });
    els.forEach(e => o.observe(e));
  };
  once('.map .row', 'in', .4);
  once('.bars', 'on', .35);
  once('.coast', 'on', .25);
  // Rada scenes run only on screen (landing-fx handles .feat/.pain)
  // Early access: free places left, ring fills with the share already taken
  const num = document.getElementById('eNum'), ring = document.getElementById('eRing');
  const show = left => {
    if (typeof left !== 'number' || left < 0) return;
    num.textContent = left;
    const taken = Math.max(0, Math.min(100, 100 - left));
    const go = () => ring.style.strokeDashoffset = String(327 - 327 * Math.max(taken, 3) / 100);
    if (!io || still) return go();
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { go(); o.disconnect(); } }, { threshold: .5 });
    o.observe(ring);
  };
  try { sb.rpc('owner_early_left').then(({ data }) => show(data)).catch(() => show(100)); } catch (_) { show(100); }
})();
