// Landing motion: scroll reveal, starting scenes when visible, 3D tilt, portal timer.
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = 'IntersectionObserver' in window;
  // Start scene animations only when the card is on screen
  const scenes = document.querySelectorAll('.pain, .step, .feat');
  if (io && !still) {
    const o = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { threshold: .25 });
    scenes.forEach(el => o.observe(el));
  } else scenes.forEach(el => el.classList.add('on'));

  // Reveal on scroll, staggered inside each group
  if (io && !still) {
    const groups = ['.pains .center', '.pain', '#kak .center', '.step', '#vazmozhnosti .center', '.feat', '.stat', '#ceni .center', '#ranen .center', '.ea', '.plan', 'details', '.final .w > *'];
    const els = [];
    groups.forEach(g => document.querySelectorAll(g).forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', (i % 4) * 0.09 + 's'); els.push(el); }));
    const r = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); r.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(el => r.observe(el));
  }

  // 3D tilt that follows the pointer
  if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('[data-tilt]').forEach(el => {
      const max = el.classList.contains('phone') ? 10 : 7;
      el.addEventListener('pointermove', e => {
        if (el.classList.contains('rv') && !el.classList.contains('in')) return;
        const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
        el.classList.add('tilting');
        el.style.transform = `perspective(1000px) rotateY(${x * max * 2}deg) rotateX(${-y * max * 2}deg) translateZ(0)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; setTimeout(() => el.classList.remove('tilting'), 200); });
    });
  }

  // Hours spent copying listings: counts up while the scene runs
  const tv = document.querySelector('.s5 .tv'), card = tv && tv.closest('.pain');
  if (tv) {
    let m = 0;
    setInterval(() => {
      if (still || !card.classList.contains('on')) return;
      m = (m + 7) % 300;
      tv.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
    }, 90);
    if (still) tv.textContent = '4:00';
  }
})();

// Mobile: swipe carousels with dots, sticky CTA bar
(function () {
  const mq = matchMedia('(max-width:640px)');
  document.querySelectorAll('.swipe').forEach(row => {
    const items = [...row.children];
    const dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = items.map(() => '<i></i>').join('');
    const hint = document.createElement('div'); hint.className = 'hint'; hint.innerHTML = 'Плъзнете <b>→</b>';
    row.after(dots); row.before(hint);
    const upd = () => {
      if (!mq.matches) return;
      const x = row.scrollLeft + row.clientWidth * 0.3;
      let k = 0; items.forEach((el, i) => { if (el.offsetLeft - row.offsetLeft <= x) k = i; });
      dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === k));
    };
    row.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    dots.addEventListener('click', e => { const i = [...dots.children].indexOf(e.target); if (i >= 0) row.scrollTo({ left: items[i].offsetLeft - row.offsetLeft - 16, behavior: 'smooth' }); });
    // Pricing opens on the recommended plan
    const hot = row.querySelector('.plan.hot');
    if (hot && mq.matches) requestAnimationFrame(() => { row.scrollLeft = hot.offsetLeft - row.offsetLeft - 16; upd(); });
    upd();
  });
  const bar = document.querySelector('.mcta'), hero = document.querySelector('.hero .ctas'), fin = document.querySelector('.final');
  if (bar && hero && 'IntersectionObserver' in window) {
    let pastHero = false, atEnd = false;
    const set = () => bar.classList.toggle('on', pastHero && !atEnd);
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; set(); }).observe(hero);
    new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; set(); }, { threshold: .15 }).observe(fin);
  }
})();
