// Google Maps for the property point: address suggestions (Places API New), map with a draggable pin,
// satellite view, "I am at the property" (phone GPS), geocoding. Used by the broker app and the owner wizard.
// The key is a public browser key, restricted in Google Cloud to ogledko.app and to these 3 APIs.
// If Google does not load (no key, blocked, quota), callers fall back to the old Leaflet/OSM picker.
(function(){
const KEY = window.OGLEDKO_GMAPS_KEY || 'AIzaSyBtt3IKjf76uqz1I6jAdjlyX67mevh9Doo';
let loading = null;
function lang(){ const l = (window.OG_LANG || document.documentElement.lang || 'bg').slice(0,2); return ['bg','ru','en'].includes(l) ? l : 'bg'; }
function load(){
  if (!KEY) return Promise.reject(new Error('no key'));
  if (window.google && google.maps && google.maps.importLibrary) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((ok, no) => {
    const cb = '__ogGmapsReady';
    window[cb] = () => ok();
    window.gm_authFailure = () => { window.OGMAP_FAILED = true; window.dispatchEvent(new Event('ogmap-fail')); };
    const s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(KEY) + '&v=weekly&loading=async&libraries=places,marker&language=' + lang() + '&region=BG&callback=' + cb;
    s.async = true; s.onerror = () => { loading = null; no(new Error('load')); };
    document.head.append(s);
    setTimeout(() => no(new Error('timeout')), 12000);
  });
  return loading;
}
const T = s => (window.OG_T ? OG_T(s) : s);
const css = '.ogac{position:absolute;left:0;right:0;top:100%;z-index:50;margin-top:4px;background:var(--surface,#fff);border:1px solid var(--line,#ddd);border-radius:12px;box-shadow:var(--sh-2,0 6px 20px rgba(0,0,0,.12));overflow:hidden}'
 + '.ogac button{display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line,#eee);padding:10px 12px;min-height:0;color:var(--ink,#222);font:400 14px var(--font-text,inherit);border-radius:0;cursor:pointer}'
 + '.ogac button:first-child{border-top:0}.ogac button b{display:block;font-weight:600}.ogac button span{display:block;font-size:12px;color:var(--mute,#777);margin-top:2px}'
 + '.ogac button:hover,.ogac button.on{background:var(--brand-soft,#fdecee)}.ogac-by{font:500 10px var(--font-text,inherit);color:var(--mute,#888);text-align:right;padding:3px 10px 5px}'
 + '.ogmap-gps{display:inline-flex;align-items:center;gap:6px}.ogmap-gps svg{width:16px;height:16px}';
const st = document.createElement('style'); st.textContent = css; document.head.append(st);


// Map with one draggable pin. opts: {lat,lng,center:[la,ln],zoom,onPut(la,ln)}
async function picker(el, opts){
  await load();
  if (window.OGMAP_FAILED) throw new Error('auth');
  const { Map } = await google.maps.importLibrary('maps');
  const has = opts.lat != null && opts.lng != null && !isNaN(opts.lat);
  const c = has ? { lat: +opts.lat, lng: +opts.lng } : { lat: opts.center[0], lng: opts.center[1] };
  el.innerHTML = '';
  const map = new Map(el, {
    center: c, zoom: has ? 17 : (opts.zoom || 12), gestureHandling: 'cooperative', streetViewControl: false,
    mapTypeControl: true, mapTypeControlOptions: { mapTypeIds: ['roadmap', 'hybrid'], position: google.maps.ControlPosition.TOP_LEFT },
    fullscreenControl: true, clickableIcons: false,
  });
  let mk = null;
  const mkAt = pos => {
    if (mk) { mk.setPosition(pos); return; }
    mk = new google.maps.Marker({ map, position: pos, draggable: true });
    mk.addListener('dragend', () => { const p = mk.getPosition(); opts.onPut(p.lat(), p.lng()); });
  };
  if (has) mkAt(c);
  map.addListener('click', e => { mkAt(e.latLng); opts.onPut(e.latLng.lat(), e.latLng.lng()); });
  // a map that loads after the key was refused shows Google's error box: report it so the caller can fall back
  await new Promise(r => setTimeout(r, 400));
  if (window.OGMAP_FAILED) throw new Error('auth');
  return {
    put(la, ln, z){ const p = { lat: la, lng: ln }; mkAt(p); map.setCenter(p); if (z) map.setZoom(z); opts.onPut(la, ln); },
    view(la, ln, z){ map.setCenter({ lat: la, lng: ln }); if (z) map.setZoom(z); },
    center(){ const p = map.getCenter(); return [p.lat(), p.lng()]; },
    map,
  };
}

// Address suggestions under an <input>. onPick({lat,lng,street,district,city,label})
function autocomplete(input, opts){
  if (!input || input._ogac) return; input._ogac = 1;
  const box = document.createElement('div'); box.className = 'ogac'; box.hidden = true;
  input.setAttribute('autocomplete', 'off');
  input.insertAdjacentElement('afterend', box);
  if (getComputedStyle(input.parentElement).position === 'static') input.parentElement.style.position = 'relative';
  let tok = null, tm = null, seq = 0, list = [], act = -1;
  const close = () => { box.hidden = true; act = -1; };
  const draw = () => {
    box.innerHTML = list.map((s, i) => `<button type="button" data-i="${i}" class="${i === act ? 'on' : ''}"><b>${esc(s.main)}</b><span>${esc(s.sec)}</span></button>`).join('')
      + '<div class="ogac-by">Google</div>';
    box.hidden = !list.length;
  };
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  async function query(){
    const q = input.value.trim(); if (q.length < 3) { list = []; close(); return; }
    const my = ++seq;
    try {
      await load(); const { AutocompleteSessionToken, AutocompleteSuggestion } = await google.maps.importLibrary('places');
      if (!tok) tok = new AutocompleteSessionToken();
      const ctr = opts.center && opts.center();
      const req = { input: q + (opts.suffix ? opts.suffix() : ''), sessionToken: tok, includedRegionCodes: [opts.region || 'bg'], language: lang(), region: opts.region || 'bg' };
      if (ctr) req.locationBias = { center: { lat: ctr[0], lng: ctr[1] }, radius: 20000 };
      const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions(req);
      if (my !== seq) return;
      list = (suggestions || []).filter(s => s.placePrediction).slice(0, 5).map(s => {
        const p = s.placePrediction; return { p, main: p.mainText ? p.mainText.text : p.text.text, sec: p.secondaryText ? p.secondaryText.text : '' };
      });
      act = -1; draw();
    } catch (_) { list = []; close(); }
  }
  async function pick(i){
    const s = list[i]; if (!s) return; close();
    try {
      const place = s.p.toPlace();
      await place.fetchFields({ fields: ['location', 'addressComponents', 'formattedAddress'] });
      tok = null;
      const comp = t => { const c = (place.addressComponents || []).find(x => x.types.includes(t)); return c ? c.longText : ''; };
      const num = comp('street_number'), route = comp('route');
      const street = route ? (route + (num ? ' ' + num : '')) : s.main;
      input.value = street;
      opts.onPick({ lat: place.location.lat(), lng: place.location.lng(), street, district: comp('neighborhood') || comp('sublocality_level_1') || comp('sublocality'), city: comp('locality') || comp('postal_town'), precise: !!num, label: place.formattedAddress });
    } catch (_) { if (window.toast) toast(T('Търсенето не проработи. Докоснете картата.')); }
  }
  input.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(query, 260); });
  input.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown') { act = Math.min(list.length - 1, act + 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(0, act - 1); draw(); e.preventDefault(); }
    else if (e.key === 'Enter' && act >= 0) { e.preventDefault(); pick(act); }
    else if (e.key === 'Escape') close();
  });
  box.addEventListener('mousedown', e => e.preventDefault());
  box.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
  input.addEventListener('blur', () => setTimeout(close, 150));
}

// Free-text address -> point (Geocoding API, one country: Bulgaria by default)
async function geocode(q, region = 'bg'){
  await load(); const { Geocoder } = await google.maps.importLibrary('geocoding');
  const { results } = await new Geocoder().geocode({ address: q, region, componentRestrictions: { country: region.toUpperCase() }, language: lang() });
  const r = results && results[0]; if (!r) return null;
  const loc = r.geometry.location;
  return { lat: loc.lat(), lng: loc.lng(), precise: ['ROOFTOP', 'RANGE_INTERPOLATED'].includes(r.geometry.location_type) };
}

// Phone GPS. Resolves {lat,lng,acc} or rejects with a message
function locate(){
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(T('Телефонът не дава местоположение.'));
    navigator.geolocation.getCurrentPosition(
      p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) }),
      e => no(e.code === 1 ? T('Разрешете достъп до местоположението в браузъра.') : T('Не успяхме да определим местоположението. Опитайте навън или до прозорец.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}

const RED = '#1f5bd8';
const baseOpts = (c, z) => ({ center: c, zoom: z, gestureHandling: 'cooperative', streetViewControl: false, clickableIcons: false, fullscreenControl: true,
  mapTypeControl: true, mapTypeControlOptions: { mapTypeIds: ['roadmap', 'hybrid'], position: google.maps.ControlPosition.TOP_LEFT } });
async function ready(){ await load(); if (window.OGMAP_FAILED) throw new Error('auth'); return (await google.maps.importLibrary('maps')).Map; }
async function settle(){ await new Promise(r => setTimeout(r, 400)); if (window.OGMAP_FAILED) throw new Error('auth'); }
// Label pinned to a point (district name and count, price), centered on it. onClick optional.
function label(map, pos, html, cls, onClick){
  class L extends google.maps.OverlayView {
    onAdd(){ const d = document.createElement('div'); d.className = cls || 'ogmap-lab'; d.innerHTML = html; d.style.position = 'absolute'; d.style.transform = 'translate(-50%,-50%)';
      if (onClick){ d.style.cursor = 'pointer'; d.addEventListener('click', e => { e.stopPropagation(); onClick(); }); }
      this.d = d; this.getPanes().overlayMouseTarget.appendChild(d); }
    draw(){ const q = this.getProjection().fromLatLngToDivPixel(new google.maps.LatLng(pos.lat, pos.lng)); if (q){ this.d.style.left = q.x + 'px'; this.d.style.top = q.y + 'px'; } }
    onRemove(){ this.d && this.d.remove(); }
  }
  const o = new L(); o.setMap(map); return o;
}
// The area of a property: a red circle around a rounded point, never a pin on the house. opts {lat,lng,r,zoom}
async function area(el, opts){
  const Map = await ready();
  const c = { lat: +opts.lat, lng: +opts.lng };
  el.innerHTML = '';
  const map = new Map(el, { ...baseOpts(c, opts.zoom || 15), maxZoom: 17 });
  new google.maps.Circle({ map, center: c, radius: opts.r || 280, strokeColor: RED, strokeWeight: 3, strokeOpacity: 1, fillColor: RED, fillOpacity: .16, clickable: false });
  await settle();
  return map;
}
// Several areas with a label each: list [{lat,lng,label,r}]
async function areas(el, list, opts){
  opts = opts || {};
  const Map = await ready();
  el.innerHTML = '';
  const map = new Map(el, { ...baseOpts({ lat: 42.7, lng: 25.3 }, 7), maxZoom: 17 });
  const b = new google.maps.LatLngBounds();
  for (const x of list){
    const c = { lat: x.lat, lng: x.lng };
    new google.maps.Circle({ map, center: c, radius: x.r || 450, strokeColor: RED, strokeWeight: 1.5, fillColor: RED, fillOpacity: .18, clickable: false });
    if (x.label) label(map, c, x.label, opts.cls);
    b.extend(c);
  }
  if (list.length === 1){ map.setCenter(list[0]); map.setZoom(opts.zoom || 13); }
  else if (list.length){ map.fitBounds(b, 40); google.maps.event.addListenerOnce(map, 'idle', () => { if (map.getZoom() > 13) map.setZoom(13); }); }
  await settle();
  return map;
}
// Static picture of the area (Maps Static API) for the PDF and previews: same red circle. Works in html2canvas (CORS *).
function staticUrl(lat, lng, w, h, zoom, r){
  const k = Math.PI / 180, R = 6378137, pts = [];
  for (let i = 0; i <= 36; i++){ const a = i * 10 * k; pts.push((lat + (r / R) * Math.cos(a) / k).toFixed(5) + ',' + (lng + (r / R) * Math.sin(a) / (k * Math.cos(lat * k))).toFixed(5)); }
  const sc = Math.max(w, h) > 640 ? 1 : 2, f = Math.min(1, 640 / Math.max(w, h));
  return 'https://maps.googleapis.com/maps/api/staticmap?size=' + Math.round(w * f) + 'x' + Math.round(h * f) + '&scale=' + sc + '&zoom=' + zoom
    + '&center=' + lat.toFixed(5) + ',' + lng.toFixed(5) + '&language=' + lang() + '&region=BG'
    + '&path=' + encodeURIComponent('color:0xc8102eff|weight:3|fillcolor:0xc8102e2e|' + pts.join('|')) + '&key=' + encodeURIComponent(KEY);
}
// Link that opens the area in Google Maps (the rounded point, not the address)
const link = (lat, lng, z) => 'https://www.google.com/maps/@?api=1&map_action=map&center=' + lat + ',' + lng + '&zoom=' + (z || 15);
st.textContent += '.ogmap-lab{background:var(--brand-fill,#1f5bd8);color:#fff;font:800 12px var(--font-text,inherit);border-radius:99px;padding:3px 8px;white-space:nowrap;box-shadow:0 2px 6px #0004}'
  + '.ogmap-off{display:flex;align-items:center;justify-content:center;height:100%;min-height:120px;padding:16px;text-align:center;color:var(--mute,#666);font:500 14px var(--font-text,inherit)}'
  + '.ogmap-off a{color:var(--brand,#1f5bd8);font-weight:700}';
// Shown in place of a map when Google Maps cannot load
function off(el, text, href){ el.innerHTML = '<div class="ogmap-off"><span>' + text + (href ? ' <a href="' + href + '" target="_blank" rel="noopener">Google Maps ↗</a>' : '') + '</span></div>'; }

window.OGMAP = { ok: () => !!KEY && !window.OGMAP_FAILED, load, picker, autocomplete, geocode, locate, area, areas, label, staticUrl, link, off };
})();
