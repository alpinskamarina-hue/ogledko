// Live property link: /p/<token>, selection /s/<token> and broker page /b/<nick> → this function. It reads the listing once from the Supabase edge function,
// adds link-preview tags (Telegram, Viber, WhatsApp, Facebook show a card with the photo and price)
// and inlines the data into live.html so the page renders without a second request.
const fs = require('fs');
const path = require('path');
const FN = 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram';
let TPL = null;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
module.exports = async (req, res) => {
  const sel = !!(req.query && req.query.s), bp = !!(req.query && req.query.b);
  const token = String((req.query && (req.query.t || req.query.s || req.query.b)) || '').replace(bp ? /[^a-z0-9_]/gi : /[^a-z0-9]/gi, '').slice(0, 32);
  if (!TPL) TPL = fs.readFileSync(path.join(process.cwd(), 'live.html'), 'utf8');
  let d = null;
  if (token) {
    try { const r = await fetch(FN + (bp ? '?b=' : sel ? '?s=' : '?p=') + token, { signal: AbortSignal.timeout(6000) }); if (r.ok) d = await r.json(); } catch (_) { /* page falls back to a client-side fetch */ }
  }
  let head = '';
  if (d && bp && d.bpage) {
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'ogledko.vercel.app';
    const b = d.broker || {};
    const title = [b.name, b.agency].filter(Boolean).join(' · ') || 'Огледко';
    const sub = ['Брокер' + (b.city ? ', ' + b.city : ''), (d.items || []).length + ' обяви', (b.langs || []).join(' ')].filter(Boolean).join(' · ');
    const img = b.photo || (d.items || []).map(i => i.photo).find(Boolean);
    head = `<meta property="og:type" content="profile"><meta property="og:site_name" content="Огледко"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}"><meta property="og:url" content="https://${esc(host)}/b/${token}">`
      + (img ? `<meta property="og:image" content="${esc(img)}">` : '') + `<meta name="description" content="${esc(sub)}">`
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
  } else if (d && sel) {
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'ogledko.vercel.app';
    const title = d.title || (d.client ? 'Подборка за ' + d.client : 'Подборка имоти');
    const sub = (d.items || []).length + ' имота: снимки, цени и запис за оглед.';
    const img = (d.items || []).map(i => i.photo).find(Boolean);
    head = `<meta property="og:type" content="website"><meta property="og:site_name" content="Огледко"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}"><meta property="og:url" content="https://${esc(host)}/s/${token}">`
      + (img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` : '')
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
  } else if (d) {
    const t = (d.type === 'Апартамент' && d.rooms ? d.rooms + '-стаен' : d.type) + (d.district ? ', ' + d.district : '');
    const pr = d.price != null ? '€' + Number(d.price).toLocaleString('bg-BG').replace(/\u202f|\u00a0/g, ' ') + (d.deal === 'Наем' ? '/мес.' : '') : '';
    const title = [pr, t].filter(Boolean).join(' · ');
    const sub = [d.area ? d.area + ' м²' : '', d.floor ? 'етаж ' + d.floor : '', d.city].filter(Boolean).join(' · ') + '. Снимки, описание и запис за оглед.';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'ogledko.vercel.app';
    head = `<meta property="og:type" content="website"><meta property="og:site_name" content="Огледко">`
      + `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(sub)}">`
      + `<meta property="og:url" content="https://${esc(host)}/p/${token}">`
      + (d.photos && d.photos[0] ? `<meta property="og:image" content="${esc(d.photos[0])}"><meta name="twitter:card" content="summary_large_image">` : '')
      + `<meta name="description" content="${esc(sub)}">`
      + `<script>window.OG_P=${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`;
  }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.status(d || !token ? 200 : 404).send(TPL.replace('<!--OG-->', head));
};
