// Live property link /imot/<city>/<what>-<district>-<token>/ (old /p/<token>/ redirects here), selection /podborka/<token>/ and broker page /b/<nick> → this function. It reads the listing once from the Supabase edge function,
// adds link-preview tags (Telegram, Viber, WhatsApp, Facebook show a card with the photo and price)
// and inlines the data into live.html so the page renders without a second request.
const fs = require('fs');
const path = require('path');
const SLUG = require('../assets/slug.js');
const NO = require('../assets/listing-no.js');
const FN = 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram';
let TPL = null;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
module.exports = async (req, res) => {
  const q = req.query || {};
  // Номер на обява: ogledko.app/VAR-10457, /n/10457 → адресът на обявата (само ако е на портала).
  if (q.no != null) {
    const no = NO.parse(String(q.no));
    let d = null;
    if (no) { try { const r = await fetch(FN + '?no=' + no, { signal: AbortSignal.timeout(6000) }); if (r.ok) d = await r.json(); } catch (_) { /* not found below */ } }
    res.setHeader('cache-control', 'no-store');
    if (d && d.t) {
      const keep = new URLSearchParams(); for (const k of ['src', 'l']) if (q[k]) keep.set(k, String(q[k]));
      const qs = keep.toString();
      res.setHeader('location', SLUG.prop(d, ['ru', 'en'].includes(q.lp) ? q.lp : '') + (qs ? '?' + qs : '')); return res.status(307).end();
    }
    if (!TPL) TPL = fs.readFileSync(path.join(process.cwd(), 'live.html'), 'utf8');
    res.setHeader('content-type', 'text/html; charset=utf-8');
    return res.status(404).send(TPL.replace('<!--OG-->', '<meta name="robots" content="noindex"><script>window.OG_NF=1</script>'));
  }
  // Agency page /a/<slug>/, broker page /b/<nick>/ and review form /otziv/<token>/ → pg.html
  if (q.a != null || q.b != null || q.r != null) return page(req, res, q);
  const sel = !!q.s, bp = !!q.b;
  const token = bp ? String(q.b).replace(/[^a-z0-9_]/gi, '').slice(0, 32) : sel ? String(q.s).replace(/[^a-z0-9]/gi, '').slice(0, 32) : SLUG.token(q.k || q.t);
  const lang = ['ru', 'en'].includes(q.lp) ? q.lp : '';
  if (!TPL) TPL = fs.readFileSync(path.join(process.cwd(), 'live.html'), 'utf8');
  let d = null;
  if (token) {
    try { const r = await fetch(FN + (bp ? '?b=' : sel ? '?s=' : '?p=') + token, { signal: AbortSignal.timeout(6000) }); if (r.ok) d = await r.json(); } catch (_) { /* page falls back to a client-side fetch */ }
  }
  let head = '';
  if (d && bp && d.bpage) {
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'ogledko.app';
    const b = d.broker || {};
    const title = [b.name, b.agency].filter(Boolean).join(' · ') || 'Огледко';
    const sub = ['Брокер' + (b.city ? ', ' + b.city : ''), (d.items || []).length + ' обяви', (b.langs || []).join(' ')].filter(Boolean).join(' · ');
    const img = b.photo || (d.items || []).map(i => i.photo).find(Boolean);
    head = `<meta property="og:type" content="profile"><meta property="og:site_name" content="Огледко"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}"><meta property="og:url" content="https://${esc(host)}/b/${token}/">`
      + (img ? `<meta property="og:image" content="${esc(img)}">` : '') + `<meta name="description" content="${esc(sub)}">`
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
  } else if (d && sel) {
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'ogledko.app';
    const title = d.title || (d.client ? 'Подборка за ' + d.client : 'Подборка имоти');
    const sub = (d.items || []).length + ' имота: снимки, цени и запис за оглед.';
    const img = (d.items || []).map(i => i.photo).find(Boolean);
    head = `<meta property="og:type" content="website"><meta property="og:site_name" content="Огледко"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}"><meta property="og:url" content="https://${esc(host)}/podborka/${token}/">`
      + (img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` : '')
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
  } else if (d) {
    // One address per listing: old /p/<token>/ links and links whose words went stale (price, district changed) move here with 308.
    const lq = String(q.l || '').toLowerCase();
    const lg = lang || (q.t && (lq === 'ru' || lq === 'en') ? lq : '');
    const canon = SLUG.prop(Object.assign({}, d, { share_token: token }), lg);
    const want = canon.split('/').filter(Boolean);
    if (q.t || q.k !== want[want.length - 1] || q.city !== want[want.length - 2]) {
      const keep = new URLSearchParams();
      for (const k of ['c', 'src', 'preview', 'ch']) if (q[k]) keep.set(k, String(q[k]));
      if (q.l && !lg && !q.t) keep.set('l', String(q.l)); else if (q.t && lq === 'bg') keep.set('l', 'bg');
      const qs = keep.toString();
      res.setHeader('cache-control', 'no-store');
      res.setHeader('location', canon + (qs ? '?' + qs : ''));
      return res.status(308).end();
    }
    const t = (d.type === 'Апартамент' && d.rooms ? d.rooms + '-стаен' : d.type) + (d.district ? ', ' + d.district : '');
    const pr = d.price != null ? '€' + Number(d.price).toLocaleString('bg-BG').replace(/\u202f|\u00a0/g, ' ') + (d.deal === 'Наем' ? '/мес.' : '') : '';
    const title = [pr, t].filter(Boolean).join(' · ');
    const sub = [d.area ? d.area + ' м²' : '', d.floor ? 'етаж ' + d.floor : '', d.city].filter(Boolean).join(' · ') + '. Снимки, описание и запис за оглед.';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'ogledko.app';
    head = `<meta property="og:type" content="website"><meta property="og:site_name" content="Огледко">`
      + `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}">`
      + `<meta property="og:url" content="https://${esc(host)}${esc(canon)}"><link rel="canonical" href="https://ogledko.app${esc(canon)}">`
      + ['bg', 'ru', 'en'].map(l => `<link rel="alternate" hreflang="${l}" href="https://ogledko.app${esc(SLUG.prop(Object.assign({}, d, { share_token: token }), l))}">`).join('')
      + (d.photos && d.photos[0] ? `<meta property="og:image" content="${esc(d.photos[0])}"><meta name="twitter:card" content="summary_large_image">` : '')
      + `<meta name="description" content="${esc(sub)}">`
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')};window.OG_TOK=${JSON.stringify(token)};window.OG_LP=${JSON.stringify(lg)}</script>`;
  }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.status(d || !token ? 200 : 404).send(TPL.replace('<!--OG-->', head));
};

let PG = null;
async function page(req, res, q) {
  if (!PG) PG = fs.readFileSync(path.join(process.cwd(), 'pg.html'), 'utf8');
  const kind = q.a != null ? 'a' : q.b != null ? 'b' : 'r';
  const id = kind === 'a' ? String(q.a).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) : kind === 'b' ? String(q.b).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) : String(q.r).replace(/[^0-9a-f]/g, '').slice(0, 16);
  const pv = kind === 'a' && q.pv ? '&pv=' + encodeURIComponent(String(q.pv).replace(/[^0-9a-f-]/gi, '').slice(0, 36)) : '';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'ogledko.app';
  let d = null;
  if (id && kind !== 'r') { try { const r = await fetch(FN + '?' + kind + '=' + id + pv, { signal: AbortSignal.timeout(6000) }); if (r.ok) d = await r.json(); } catch (_) { /* client fetch */ } }
  let head = '<meta name="robots" content="noindex">';
  if (d && kind === 'a' && d.apage) {
    const a = d.agency || {};
    const title = a.name + (a.city ? ' · ' + a.city : '');
    const sub = a.slogan || [(d.items || []).length + ' обяви', (d.team || []).length + ' брокери', (a.langs || []).join(' ')].join(' · ');
    const img = a.cover || a.logo || (d.items || []).map(i => i.photo).find(Boolean);
    const url = 'https://ogledko.app/a/' + id + '/';
    head = (a.index ? '<meta name="robots" content="index,follow">' : '<meta name="robots" content="noindex">')
      + `<title>${esc(title)}</title><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Огледко"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}"><meta property="og:url" content="${url}">`
      + (img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` : '') + `<meta name="description" content="${esc(sub)}">`
      + `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'RealEstateAgent', name: a.name, url, logo: a.logo || undefined, image: img || undefined, telephone: a.phone || undefined, address: a.addr ? { '@type': 'PostalAddress', streetAddress: a.addr, addressLocality: a.city || undefined, addressCountry: 'BG' } : undefined, aggregateRating: d.reviews && d.reviews.n ? { '@type': 'AggregateRating', ratingValue: d.reviews.avg, reviewCount: d.reviews.n } : undefined }).replace(/</g, '\\u003c')}</script>`
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
  } else if (d && kind === 'b' && d.bpage) {
    const b = d.broker || {};
    const title = [b.name, (d.agency && d.agency.name) || b.agency].filter(Boolean).join(' · ') || 'Огледко';
    const sub = ['Брокер' + (b.city ? ', ' + b.city : ''), (d.items || []).length + ' обяви', (b.langs || []).join(' ')].filter(Boolean).join(' · ');
    const img = b.photo || (d.items || []).map(i => i.photo).find(Boolean);
    head += `<title>${esc(title)}</title><meta property="og:type" content="profile"><meta property="og:site_name" content="Огледко"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}"><meta property="og:url" content="https://${esc(host)}/b/${id}/">`
      + (img ? `<meta property="og:image" content="${esc(img)}">` : '') + `<meta name="description" content="${esc(sub)}">`
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
  }
  head += `<script>window.OG_K=${JSON.stringify(kind)};window.OG_ID=${JSON.stringify(id)}</script>`;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.status(d || kind === 'r' || !id ? 200 : 404).send(PG.replace('<!--OG-->', head));
}
