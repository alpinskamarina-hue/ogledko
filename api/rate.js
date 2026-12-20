// Mortgage calculator default rate (assets/og-mortgage.js): BNB average rate on new housing loans in Bulgaria, in euro.
// The BNB reports it to the ECB, so it is read from the open ECB data API (series MIR M.BG.B.A2C.A.R.A.2250.EUR.N).
// The ECB API is slow (15–20 s), so the answer is cached at the edge for a day and served stale while it refreshes; when the ECB does not answer, the last known value below is used.
const SERIES = 'https://data-api.ecb.europa.eu/service/data/MIR/M.BG.B.A2C.A.R.A.2250.EUR.N?format=jsondata&lastNObservations=1';
const FALLBACK = { rate: 2.43, month: '2026-10', src: 'fallback' };
module.exports = async (req, res) => {
  let out = FALLBACK, err = '';
  try {
    const r = await fetch(SERIES, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; Ogledko/1.0; +https://ogledko.app)' }, signal: AbortSignal.timeout(28000) });
    if (r.ok) {
      const j = await r.json();
      const s = Object.values(j.dataSets[0].series)[0];
      const k = Object.keys(s.observations).pop();
      const rate = +s.observations[k][0];
      const month = j.structure.dimensions.observation[0].values[+k].id;
      if (rate > 0 && rate < 30 && /^\d{4}-\d{2}$/.test(month)) out = { rate: Math.round(rate * 100) / 100, month, src: 'ecb' };
    } else err = 'http ' + r.status;
  } catch (e) { err = String(e && e.message || e).slice(0, 120); }
  if (err) out = { ...out, err };
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', out.src === 'ecb' ? 'public, s-maxage=86400, stale-while-revalidate=2592000' : 'public, s-maxage=600');
  res.setHeader('access-control-allow-origin', '*');
  res.end(JSON.stringify(out));
};
