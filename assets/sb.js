// Supabase client (publishable key is safe in the browser; data is protected by RLS)
window.SB_URL = 'https://grjsklkpunjvkdkelkpl.supabase.co';
window.sb = supabase.createClient(window.SB_URL, 'sb_publishable_YDsfWsPIasDTPFGsI93vmQ_ItzxsO8v', window.OG_DEMO ? { auth: { storage: window.OG_DEMO_STORAGE, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false } } : undefined);
// Telegram bot username for the secretary link (set once the bot exists)
window.OGLEDKO_BOT = 'OgledkoBot_bot';
