// Prints the VALUES for public.city_codes from assets/listing-no.js (+ RU/EN names from assets/owner-cities.js).
// node tools/listing-no/city-sql.mjs  → paste into the migration when the city list changes.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
require('../../assets/owner-cities.js');
const N = require('../../assets/listing-no.js');
const rows = new Map();
for (const [bg, code] of Object.entries(N.CODES)) {
  rows.set(N.norm(bg), code);
  const tr = globalThis.OWN_CITY_TR[bg];
  if (tr) for (const x of tr) if (!rows.has(N.norm(x))) rows.set(N.norm(x), code);
}
const extra = { 'sofia': 'SOF', 'sofiya': 'SOF', 'plovdiv': 'PLD', 'ruse': 'RSE', 'rousse': 'RSE', 'bansko': 'BAN', 'veliko tarnovo': 'VTR', 'stara zagora': 'SZG', 'солнечный берег': 'SBR', 'свети влас': 'SVL', 'святой влас': 'SVL', 'nesebar': 'NES', 'nessebar': 'NES', 'несебр': 'NES', 'созополь': 'SOZ' };
for (const [k, v] of Object.entries(extra)) if (!rows.has(k)) rows.set(k, v);
console.log([...rows].map(([k, v]) => `('${k.replace(/'/g, "''")}','${v}')`).join(',\n'));
