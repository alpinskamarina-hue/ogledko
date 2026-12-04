// Обложки PDF-гида: светлые сцены с флагом Болгарии и побережьем Чёрного моря (векторные, без фото).
// cover(g, logo, v, esc): v = 'sea' (берег и флаг на закате) | 'flag' (флаг переходит в волны) | 'map' (карта побережья).
const W = '#ffffff', GR = '#00966e', RD = '#d62612';

// Развевающийся флаг: три полосы, верх и низ каждой — одна и та же волна, сдвинутая по высоте.
function flag(x, y, w, h, amp = 3) {
  const s = h / 3, wave = (yy) => `M${x} ${yy}C${x + w * .3} ${yy - amp},${x + w * .55} ${yy + amp},${x + w} ${yy - amp * .4}`;
  const band = (i, c) => {
    const y0 = y + i * s, y1 = y0 + s;
    return `<path d="${wave(y0)}L${x + w} ${y1 - amp * .4}C${x + w * .55} ${y1 + amp},${x + w * .3} ${y1 - amp},${x} ${y1}Z" fill="${c}"/>`;
  };
  return band(0, W) + band(1, GR) + band(2, RD) +
    `<path d="${wave(y)}L${x + w} ${y + h - amp * .4}C${x + w * .55} ${y + h + amp},${x + w * .3} ${y + h - amp},${x} ${y + h}Z" fill="none" stroke="rgba(0,0,0,.12)" stroke-width=".35"/>`;
}
const waves = (y0, n, step, col, op, amp = 1.6) => Array.from({ length: n }, (_, i) => {
  const y = y0 + i * step; let d = `M-5 ${y}`;
  for (let x = -5; x < 215; x += 14) d += `q3.5 ${-amp} 7 0t7 0`;
  return `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${op * (1 - i / (n + 2))}" stroke-width=".55" stroke-linecap="round"/>`;
}).join('');

const SCENES = {
  sea: () => `<svg class="bg" viewBox="0 0 210 297" preserveAspectRatio="none">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf4e8"/><stop offset=".55" stop-color="#fbe6cf"/><stop offset="1" stop-color="#f7cfae"/></linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c9cc4"/><stop offset="1" stop-color="#1d5a82"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8b97a"/><stop offset="1" stop-color="#f08a5d"/></linearGradient></defs>
<rect width="210" height="297" fill="url(#sky)"/>
<circle cx="150" cy="176" r="24" fill="url(#sun)" opacity=".9"/>
<path d="M0 158C30 150 52 141 78 146S118 162 136 172C146 178 156 182 168 185H0Z" fill="#9cc3a6"/>
<path d="M0 170C24 163 46 158 70 162S104 175 120 181C128 184 136 185 146 186H0Z" fill="#6aa483"/>
<rect y="184" width="210" height="113" fill="url(#sea)"/>
<path d="M118 186h64" stroke="#fbd3b0" stroke-width="1.4" stroke-linecap="round" opacity=".7"/><path d="M128 191h44M138 196h24" stroke="#fbd3b0" stroke-width="1" stroke-linecap="round" opacity=".5"/>
${waves(204, 9, 9, '#ffffff', .45)}
<path d="M0 262C40 252 70 266 112 270S180 266 210 258V297H0Z" fill="#f3dcb8"/>
<path d="M0 262C40 252 70 266 112 270S180 266 210 258" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/>
<path d="M36 276V214" stroke="#5b4a3a" stroke-width="1.1" stroke-linecap="round"/><circle cx="36" cy="213.4" r="1.1" fill="#5b4a3a"/>
${flag(36.4, 215, 30, 18, 2.6)}
</svg>`,
  flag: () => `<svg class="bg" viewBox="0 0 210 297" preserveAspectRatio="none">
<defs><linearGradient id="sea2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f93bf"/><stop offset="1" stop-color="#174f75"/></linearGradient></defs>
<rect width="210" height="297" fill="#fbf7f0"/>
<path d="M0 150C40 136 80 162 120 150S180 132 210 142V172C180 162 160 182 120 178S40 158 0 176Z" fill="#fff" stroke="#e7dfd2" stroke-width=".5"/>
<path d="M0 176C40 158 80 182 120 178S180 162 210 172V200C180 190 160 210 120 206S40 186 0 204Z" fill="${GR}"/>
<path d="M0 204C40 186 80 210 120 206S180 190 210 200V228C180 218 160 238 120 234S40 214 0 232Z" fill="${RD}"/>
<path d="M0 232C40 214 80 238 120 234S180 218 210 228V297H0Z" fill="url(#sea2)"/>
${waves(246, 6, 9, '#ffffff', .5, 1.4)}
</svg>`,
  map: (sea, names) => `<svg class="bg" viewBox="0 0 210 297" preserveAspectRatio="none">
<defs><linearGradient id="sea3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fbad8"/><stop offset="1" stop-color="#2f78a6"/></linearGradient>
<pattern id="wv" width="14" height="8" patternUnits="userSpaceOnUse"><path d="M0 4q3.5-1.6 7 0t7 0" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".5"/></pattern></defs>
<rect width="210" height="297" fill="#fbf7f0"/>
<path id="coast" d="M210 0H170C160 30 172 60 162 90C156 108 158 118 150 128C146 134 152 140 147 146C141 150 133 147 132 153C131 160 141 162 139 168C136 174 127 172 126 180C125 188 135 192 132 199C129 205 121 203 121 210C121 216 112 219 104 220C96 222 94 230 102 233C110 236 118 236 120 243C122 250 114 254 116 261C118 268 126 270 124 280C123 288 128 293 130 297H210Z" fill="url(#sea3)"/>
<path d="M210 0H170C160 30 172 60 162 90C156 108 158 118 150 128C146 134 152 140 147 146C141 150 133 147 132 153C131 160 141 162 139 168C136 174 127 172 126 180C125 188 135 192 132 199C129 205 121 203 121 210C121 216 112 219 104 220C96 222 94 230 102 233C110 236 118 236 120 243C122 250 114 254 116 261C118 268 126 270 124 280C123 288 128 293 130 297H210Z" fill="url(#wv)"/>
<path d="M170 0C160 30 172 60 162 90C156 108 158 118 150 128C146 134 152 140 147 146C141 150 133 147 132 153C131 160 141 162 139 168C136 174 127 172 126 180C125 188 135 192 132 199C129 205 121 203 121 210C121 216 112 219 104 220C96 222 94 230 102 233C110 236 118 236 120 243C122 250 114 254 116 261C118 268 126 270 124 280C123 288 128 293 130 297" fill="none" stroke="#e9d7bc" stroke-width="2.2" stroke-linejoin="round"/>
${[[132, 166], [104, 222], [119, 212], [118, 246]].map(([x, y], i) => [x, y, names[i]]).map(([x, y, n]) =>
    `<g><circle cx="${x}" cy="${y}" r="2.4" fill="${RD}" stroke="#fff" stroke-width="1"/><text x="${x - 4}" y="${y + 1.2}" text-anchor="end" font-family="Manrope,sans-serif" font-weight="800" font-size="4.2" fill="#1c1712">${n}</text></g>`).join('')}
<path d="M60 230V200" stroke="#5b4a3a" stroke-width=".9" stroke-linecap="round"/>
${flag(60.3, 200, 24, 14, 2)}
<text x="176" y="236" font-family="Unbounded,sans-serif" font-weight="700" font-size="5" fill="#fff" opacity=".85" text-anchor="middle">${sea}</text>
</svg>`
};

export const COVER_CSS = `
.cover{background:#fbf7f0;color:#1c1712;padding:0}
.cover svg.bg{position:absolute;inset:0;width:100%;height:100%}
.cover .tri{position:absolute;left:0;right:0;top:0;height:3mm;background:linear-gradient(#fff 0 33.3%,${GR} 33.3% 66.6%,${RD} 66.6%)}
.cover .ct{position:relative;padding:18mm 16mm 0}
.cover .lg{display:flex;align-items:center;gap:4mm;font:700 15pt Unbounded,sans-serif}.cover .lg svg{width:12mm;height:12mm;border-radius:3mm}
.cover .yr{display:inline-block;margin-top:16mm;background:${RD};color:#fff;font:800 9.5pt Manrope,sans-serif;border-radius:2mm;padding:1.2mm 3mm;letter-spacing:.04em}
.cover h1{font-size:29pt;line-height:1.12;max-width:160mm;margin-top:5mm}
.cover .sub{color:#a50d26;font-weight:800;font-size:12pt;margin-top:5mm}
.cover .intro{color:#4a4138;font-size:11pt;max-width:150mm;margin-top:6mm}
.cover.map .intro,.cover.map h1{max-width:112mm}
.cover .site{position:absolute;left:16mm;bottom:10mm;font:700 10pt Manrope,sans-serif;color:#fff;background:rgba(20,17,13,.55);border-radius:2mm;padding:1.5mm 3.5mm}
.cover.map .site{background:#1c1712}
.cover img.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cover .shade{position:absolute;left:0;right:0;top:0;height:52%;background:linear-gradient(to right,rgba(255,249,242,.78) 0,rgba(255,249,242,.55) 50%,rgba(255,249,242,0) 66%);-webkit-mask-image:linear-gradient(#000 65%,transparent)}
.cover.photo h1{max-width:128mm}.cover.photo .intro{max-width:118mm}
.cover.photo .intro{color:#2b241e}`;

export function cover(g, logo, v, esc, img) {
  const bg = img ? `<img class="ph" src="${img}"><div class="shade"></div>` : SCENES[v](g.sea, g.cities);
  return `<div class="pg cover ${img ? 'photo' : v}">${bg}<div class="tri"></div>
 <div class="ct"><div class="lg">${logo}${esc(g.brand)}</div>
 <div class="yr">${esc(g.year4)}</div><h1>${esc(g.title)}</h1><div class="sub">${esc(g.sub)}</div><div class="intro">${esc(g.intro)}</div></div>
 <div class="site">ogledko.app</div></div>`;
}
