// Link-preview card (og:image, 1200×630 JPEG) for the agency page /a/<slug>/ and the broker page /b/<nick>/.
// WhatsApp, Telegram, Viber and Facebook show it when someone shares the link: logo or photo, name, city,
// Google rating, number of listings, in the language of ?l= (bg | ru | en). Drawn as SVG in the style of the
// landing (cross-stitch «шевица» on linen) and rasterised with resvg; fonts are bundled in api/_og/.
// URL: /og/a/<slug>.jpg?l=ru&v=<hash>, /og/b/<nick>.jpg?l=ru&v=<hash> (v changes when the card's data changes,
// so messengers that cache by URL pick up a new card). The CDN keeps each card for a day.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const jpeg = require('jpeg-js');
const SLUG = require('../assets/slug.js');

const FN = 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram';
const DIR = path.join(__dirname, '_og');
const FONTS = ['Unbounded-700', 'Manrope-500', 'Manrope-700', 'Manrope-800'].map(f => path.join(DIR, f + '.ttf'));
const W = JSON.parse(fs.readFileSync(path.join(DIR, 'widths.json'), 'utf8'));
const F = { h: ['OG Unbounded', 'Unbounded-700'], r: ['OG Manrope 5', 'Manrope-500'], b: ['OG Manrope 7', 'Manrope-700'], x: ['OG Manrope 8', 'Manrope-800'] };
const RED = '#c8102e', INK = '#1b1a17', MUTE = '#6b6458', LINEN = '#f7f1e6', LINE = '#e7dcc8';

const L = {
  bg: { objs: n => n + ' ' + (n === 1 ? 'обява' : 'обяви'), brokers: n => n + ' ' + (n === 1 ? 'брокер' : 'брокери'), since: y => 'от ' + y + ' г.', g: n => n + ' отзива в Google', rv: n => n + ' ' + (n === 1 ? 'отзив' : 'отзива'), agency: 'Агенция за недвижими имоти', broker: 'Брокер на недвижими имоти', langs: 'Езици' },
  ru: { objs: n => n + ' ' + ru(n, 'объект', 'объекта', 'объектов'), brokers: n => n + ' ' + ru(n, 'брокер', 'брокера', 'брокеров'), since: y => 'с ' + y + ' года', g: n => n + ' ' + ru(n, 'отзыв', 'отзыва', 'отзывов') + ' в Google', rv: n => n + ' ' + ru(n, 'отзыв', 'отзыва', 'отзывов'), agency: 'Агентство недвижимости', broker: 'Брокер по недвижимости', langs: 'Языки' },
  en: { objs: n => n + (n === 1 ? ' listing' : ' listings'), brokers: n => n + (n === 1 ? ' agent' : ' agents'), since: y => 'since ' + y, g: n => n + ' Google reviews', rv: n => n + (n === 1 ? ' review' : ' reviews'), agency: 'Real estate agency', broker: 'Real estate agent', langs: 'Languages' },
};
function ru(n, a, b, c) { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tw = (s, f, size) => [...String(s)].reduce((w, c) => w + (W[f[1]][c] ?? 0.6), 0) * size;
const city = (c, lg) => lg === 'en' && c ? SLUG.lat(c).split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ') : c || '';
const num = (x, lg) => String(x).replace('.', lg === 'en' ? '.' : ',');

// Words into at most `max` lines of width `w`; the last line gets "…" if the text does not fit.
function wrap(s, f, size, w, max) {
  const words = String(s || '').trim().split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const t = cur ? cur + ' ' + words[i] : words[i];
    if (tw(t, f, size) <= w || !cur) { cur = t; continue; }
    lines.push(cur); cur = words[i];
    if (lines.length === max) { cur = ''; lines[max - 1] = cut(lines[max - 1] + ' ' + words.slice(i).join(' '), f, size, w); break; }
  }
  if (cur) lines.push(tw(cur, f, size) > w ? cut(cur, f, size, w) : cur);
  return lines;
}
function cut(s, f, size, w) { let t = s; while (t.length > 1 && tw(t + '…', f, size) > w) t = t.slice(0, -1); return t === s ? s : t.trimEnd() + '…'; }
// Biggest size from the list at which the text fits in `max` lines without "…".
function fit(s, f, sizes, w, max) {
  for (const z of sizes) { const l = wrap(s, f, z, w, max); if (!l[l.length - 1].endsWith('…') || z === sizes[sizes.length - 1]) return { z, l }; }
}
const text = (x, y, s, f, size, fill, extra = '') => `<text x="${x}" y="${y}" font-family="${f[0]}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;

// One cross-stitch «×» centred at (x, y).
const X = (x, y, c, s = 5, w = 2.6) => `<path d="M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
// Embroidered band above the red footer: little red diamonds of stitches joined by a black stitch line.
function band(y, width) {
  const st = 14, per = 6; let s = '';
  for (let i = 0, x = 10; x < width; i++, x += st) {
    const k = i % per;
    if (k === 0) s += X(x, y - st, RED, 4, 2.4) + X(x, y, RED, 4, 2.4) + X(x, y + st, RED, 4, 2.4);
    else if (k === 1 || k === per - 1) s += X(x, y, RED, 4, 2.4);
    else s += X(x, y, INK, 3, 2);
  }
  return s;
}
// Stitched corners around a frame.
function corners(x, y, w, h) {
  let s = ''; const st = 13, n = 4;
  for (let i = 0; i < n; i++) {
    s += X(x + i * st, y, RED) + X(x, y + i * st, RED) + X(x + w - i * st, y, RED) + X(x + w, y + i * st, RED)
      + X(x + i * st, y + h, RED) + X(x, y + h - i * st, RED) + X(x + w - i * st, y + h, RED) + X(x + w, y + h - i * st, RED);
  }
  return s;
}
const STAR = (x, y, r, c) => { let p = ''; for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${p}Z" fill="${c}"/>`; };

// Chips: [{icon:'star'|'home'|'team'|'cal', t:'…', strong:'4,9'}]
function chips(list, x, y, maxW) {
  let s = '', cx = x; const h = 52, size = 21;
  for (const c of list) {
    const sw = c.strong ? tw(c.strong, F.x, size) + 8 : 0;
    const w = 20 + 28 + sw + tw(c.t, F.b, size) + 20;
    if (cx + w > x + maxW) continue; // one row only: what does not fit is left out (the list goes from most to least important)
    s += `<rect x="${cx}" y="${y}" width="${w}" height="${h}" rx="26" fill="#fff" stroke="${LINE}" stroke-width="2"/>`;
    const ix = cx + 20 + 11, iy = y + h / 2;
    s += c.icon === 'star' ? STAR(ix, iy, 13, '#e8a317') : `<path d="M${ix} ${iy - 9}L${ix + 9} ${iy}L${ix} ${iy + 9}L${ix - 9} ${iy}Z" fill="${RED}"/>`;
    let tx = cx + 20 + 28 + 6;
    if (c.strong) { s += text(tx, y + 34, c.strong, F.x, size, INK); tx += sw; }
    s += text(tx, y + 34, c.t, F.b, size, c.strong ? MUTE : INK);
    cx += w + 10;
  }
  return s;
}

async function img(u, max = 2_500_000) {
  if (!u) return null;
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length > max) return null;
    const ct = (r.headers.get('content-type') || '').split(';')[0];
    const type = /png/.test(ct) || b[0] === 0x89 ? 'image/png' : /webp/.test(ct) ? 'image/webp' : 'image/jpeg';
    return `data:${type};base64,${b.toString('base64')}`;
  } catch (_) { return null; }
}

// Photo column on the right: one big photo or a big one with two small ones, with stitched corners.
function photos(ph) {
  const x = 742, y = 50, w = 404, h = 446; let s = '<defs>';
  if (ph.length >= 3) {
    s += `<clipPath id="p0"><rect x="${x}" y="${y}" width="${w}" height="282" rx="22"/></clipPath><clipPath id="p1"><rect x="${x}" y="${y + 296}" width="${(w - 14) / 2}" height="${h - 296}" rx="18"/></clipPath><clipPath id="p2"><rect x="${x + (w + 14) / 2}" y="${y + 296}" width="${(w - 14) / 2}" height="${h - 296}" rx="18"/></clipPath></defs>`;
    s += `<image href="${ph[0]}" x="${x}" y="${y}" width="${w}" height="282" preserveAspectRatio="xMidYMid slice" clip-path="url(#p0)"/>`
      + `<image href="${ph[1]}" x="${x}" y="${y + 296}" width="${(w - 14) / 2}" height="${h - 296}" preserveAspectRatio="xMidYMid slice" clip-path="url(#p1)"/>`
      + `<image href="${ph[2]}" x="${x + (w + 14) / 2}" y="${y + 296}" width="${(w - 14) / 2}" height="${h - 296}" preserveAspectRatio="xMidYMid slice" clip-path="url(#p2)"/>`;
  } else if (ph.length) {
    s += `<clipPath id="p0"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22"/></clipPath></defs><image href="${ph[0]}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#p0)"/>`;
  } else {
    s += `</defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#fff" stroke="${LINE}" stroke-width="2"/>` + star(x + w / 2, y + h / 2);
  }
  return s + corners(x - 14, y - 14, w + 28, h + 28);
}
// Big stitched rosette (when there are no photos).
function star(cx, cy) {
  let s = ''; const st = 14;
  for (let r = -6; r <= 6; r++) for (let c = -6; c <= 6; c++) {
    const d = Math.abs(r) + Math.abs(c);
    if (d === 6 || d === 3 || (d === 0)) s += X(cx + c * st, cy + r * st, d === 3 ? INK : RED, 4.5, 2.6);
    else if ((r === 0 || c === 0) && d < 6) s += X(cx + c * st, cy + r * st, RED, 4.5, 2.6);
  }
  return s;
}

function card({ mark, title, kicker, sub, chipList, ph, url }) {
  const LX = 64, LW = 620;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${LINEN}"/>`;
  // faint linen weave
  for (let y = 4; y < 630; y += 8) s += `<path d="M0 ${y}H1200" stroke="#efe6d6" stroke-width="1"/>`;
  // mark: logo / photo
  let y = 54;
  if (mark) {
    s += mark.svg; y = mark.bottom + 30;
  }
  s += text(LX, y + 4, kicker.toUpperCase(), F.b, 20, RED, 'letter-spacing="2"');
  y += 22;
  const T = fit(title, F.h, [62, 56, 50, 44, 38], LW, 2);
  for (const l of T.l) { y += T.z * 1.16; s += text(LX, y, l, F.h, T.z, INK); }
  if (sub) { const S = wrap(sub, F.r, 27, LW, 1); y += 46; s += text(LX, y, S[0], F.r, 27, MUTE); }
  y += 30;
  s += chips(chipList, LX, Math.min(y, 452), 650);
  s += photos(ph);
  // footer: stitched band and the red strip with the page address and Огледко
  s += band(536, 1200) + `<rect x="0" y="566" width="1200" height="64" fill="${RED}"/>` + text(LX, 608, url, F.x, 25, '#fff');
  const bw = tw('Огледко', F.h, 25) + 38 + 12;
  s += `<g transform="translate(${1136 - bw} 579)"><rect width="38" height="38" rx="9" fill="#fff"/><g transform="translate(5.7 5.7) scale(0.42)" fill="none" stroke="${RED}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M32 7L57 32L32 57L23 48L11 55L16 41L7 32Z"/><path d="M22.5 22.5l6 6M28.5 22.5l-6 6M35.5 22.5l6 6M41.5 22.5l-6 6M22.5 35.5l6 6M28.5 35.5l-6 6M35.5 35.5l6 6M41.5 35.5l-6 6" stroke-width="3.2"/></g></g>` + text(1136 - bw + 50, 608, 'Огледко', F.h, 25, '#fff');
  return s + '</svg>';
}

// Logo of the agency in a white tile that fits wide and square logos alike.
function logoTile(src, x, y) {
  const h = 118, w = 260;
  return { svg: `<defs><clipPath id="lg"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22"/></clipPath></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#fff" stroke="${LINE}" stroke-width="2"/>`
    + `<image href="${src}" x="${x + 16}" y="${y + 14}" width="${w - 32}" height="${h - 28}" preserveAspectRatio="xMinYMid meet" clip-path="url(#lg)"/>`, bottom: y + h };
}
function avatarTile(src, x, y, name) {
  const r = 64, cx = x + r, cy = y + r;
  const ini = String(name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const inner = src ? `<defs><clipPath id="av"><circle cx="${cx}" cy="${cy}" r="${r - 6}"/></clipPath></defs><image href="${src}" x="${x + 6}" y="${y + 6}" width="${2 * r - 12}" height="${2 * r - 12}" preserveAspectRatio="xMidYMid slice" clip-path="url(#av)"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r - 6}" fill="${RED}"/>` + text(cx, cy + 15, ini, F.h, 40, '#fff', 'text-anchor="middle"');
  return { svg: `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${RED}" stroke-width="3" stroke-dasharray="6 6"/>` + inner, bottom: y + 2 * r };
}

async function gRating(slug, lg) {
  try {
    const r = await fetch(FN + '?pub=1', { method: 'POST', headers: { 'content-type': 'text/plain', 'user-agent': 'Mozilla/5.0 (Ogledko card)' }, body: JSON.stringify({ act: 'page_greviews', a: slug, lang: lg }), signal: AbortSignal.timeout(5000) });
    const j = r.ok ? await r.json() : null;
    return j && j.google && j.google.n ? { rating: j.google.rating, n: j.google.n } : null;
  } catch (_) { return null; }
}

async function build(kind, id, lg, d) {
  const t = L[lg];
  if (kind === 'a') {
    const a = d.agency || {};
    const items = d.items || [], team = d.team || [];
    const g = a.google ? await gRating(id, lg) : null;
    const slogan = (a.slogan_tr && a.slogan_tr[lg]) || a.slogan || '';
    const sub = [city(a.city, lg), slogan].filter(Boolean).join(' · ');
    const list = [];
    if (g) list.push({ icon: 'star', strong: num(g.rating, lg), t: t.g(g.n) });
    else if (d.reviews && d.reviews.n) list.push({ icon: 'star', strong: num(d.reviews.avg, lg), t: t.rv(d.reviews.n) });
    list.push({ t: t.objs(items.length) + (team.length > 1 ? ' · ' + t.brokers(team.length) : '') });
    if (a.since) list.push({ t: t.since(a.since) });
    const [logo, ...ph] = await Promise.all([img(a.logo), ...(a.cover ? [a.cover] : items.map(i => i.photo).filter(Boolean).slice(0, 3)).map(u => img(u))]);
    return card({ mark: logo ? logoTile(logo, 64, 50) : null, kicker: t.agency, title: a.name || 'Огледко', sub, chipList: list, ph: ph.filter(Boolean), url: 'ogledko.app/a/' + id });
  }
  const b = d.broker || {}, ag = d.agency || null, items = d.items || [];
  const agName = (ag && ag.name) || b.agency || '';
  const sub = [agName, city(b.city, lg)].filter(Boolean).join(' · ');
  const list = [];
  if (d.reviews && d.reviews.n) list.push({ icon: 'star', strong: num(d.reviews.avg, lg), t: t.rv(d.reviews.n) });
  list.push({ t: t.objs(items.length) });
  if ((b.langs || []).length) list.push({ t: b.langs.join(' · ') });
  if (b.since) list.push({ t: t.since(b.since) });
  const [photo, ...ph] = await Promise.all([img(b.photo), ...items.map(i => i.photo).filter(Boolean).slice(0, 3).map(u => img(u))]);
  return card({ mark: avatarTile(photo, 64, 44, b.name), kicker: t.broker, title: b.name || '@' + id, sub, chipList: list, ph: ph.filter(Boolean), url: 'ogledko.app/b/' + id });
}

function render(svg) {
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 }, font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'OG Manrope 5' }, background: LINEN });
  const p = r.render();
  return jpeg.encode({ data: p.pixels, width: p.width, height: p.height }, 86).data;
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const kind = q.k === 'b' ? 'b' : 'a';
  const id = kind === 'a' ? String(q.id || '').toLowerCase().replace(/\.(jpe?g|png)$/, '').replace(/[^a-z0-9-]/g, '').slice(0, 40) : String(q.id || '').toLowerCase().replace(/\.(jpe?g|png)$/, '').replace(/[^a-z0-9_]/g, '').slice(0, 24);
  const lg = ['ru', 'en'].includes(q.l) ? q.l : 'bg';
  let d = null;
  if (id) { try { const r = await fetch(FN + '?' + kind + '=' + id, { signal: AbortSignal.timeout(6000) }); if (r.ok) d = await r.json(); } catch (_) { /* fallback below */ } }
  if (!d || (kind === 'a' && !d.apage) || (kind === 'b' && !d.bpage)) {
    res.setHeader('cache-control', 'public, max-age=300');
    res.setHeader('location', '/assets/icons/icon-512.png');
    return res.status(302).end();
  }
  if (kind === 'a' && d.agency && d.agency.draft) { res.setHeader('cache-control', 'no-store'); res.setHeader('location', '/assets/icons/icon-512.png'); return res.status(302).end(); }
  try {
    const out = render(await build(kind, id, lg, d));
    res.setHeader('content-type', 'image/jpeg');
    res.setHeader('cache-control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).send(Buffer.from(out));
  } catch (e) {
    console.error('og', e);
    res.setHeader('cache-control', 'no-store'); res.setHeader('location', '/assets/icons/icon-512.png'); return res.status(302).end();
  }
};
module.exports.build = build;
module.exports.render = render;
module.exports.L = L;
