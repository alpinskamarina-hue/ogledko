// Mortgage calculator default rate (assets/og-mortgage.js): BNB average rate on new housing loans in Bulgaria, in euro.
// The BNB reports it to the ECB (series MIR M.BG.B.A2C.A.R.A.2250.EUR.N). The ECB API does not answer Vercel's US servers,
// so the Supabase function in Frankfurt reads it (telegram ?mrate=1). Cached at the edge for a day and served stale while it refreshes;
// when nothing answers, the last known value below is used.
const FN = 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?mrate=1';
const FALLBACK = { rate: 2.43, month: '2026-10', src: 'fallback' };
module.exports = async (req, res) => {
  let out = FALLBACK;
  try {
    const r = await fetch(FN, { signal: AbortSignal.timeout(28000) });
    const j = r.ok ? await r.json() : null;
    if (j && j.rate > 0 && j.rate < 30 && /^\d{4}-\d{2}$/.test(j.month)) out = { rate: j.rate, month: j.month, src: 'ecb' };
    else out = { ...FALLBACK, err: (j && j.error) || 'http ' + r.status };
  } catch (e) { out = { ...FALLBACK, err: String(e && e.message || e).slice(0, 120) }; }
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', out.src === 'ecb' ? 'public, s-maxage=86400, stale-while-revalidate=2592000' : 'public, s-maxage=600');
  res.setHeader('access-control-allow-origin', '*');
  res.end(JSON.stringify(out));
};
