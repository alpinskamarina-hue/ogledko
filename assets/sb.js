// Supabase client (publishable key is safe in the browser; data is protected by RLS)
window.SB_URL = 'https://grjsklkpunjvkdkelkpl.supabase.co';
window.sb = supabase.createClient(window.SB_URL, 'sb_publishable_YDsfWsPIasDTPFGsI93vmQ_ItzxsO8v');
// Telegram bot username for the secretary link (set once the bot exists)
window.OGLEDKO_BOT = 'OgledkoBot_bot';
// Stripe Payment Links per plan (the app adds ?client_reference_id=<user id>). Empty = "payment coming soon".
window.OGLEDKO_PAY = window.OGLEDKO_PAY || { start: '', sec: '', ag: '' };
for (const k in window.OGLEDKO_PAY) if (!window.OGLEDKO_PAY[k]) delete window.OGLEDKO_PAY[k];
// Stripe customer portal login link (Settings → Billing → Customer portal). Lets a broker change the card, see invoices, cancel.
window.OGLEDKO_PORTAL = window.OGLEDKO_PORTAL || '';
