// Supabase client (publishable key is safe in the browser; data is protected by RLS)
window.SB_URL = 'https://grjsklkpunjvkdkelkpl.supabase.co';
window.sb = supabase.createClient(window.SB_URL, 'sb_publishable_YDsfWsPIasDTPFGsI93vmQ_ItzxsO8v', window.OG_DEMO ? { auth: { storage: window.OG_DEMO_STORAGE, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false } } : undefined);
// Telegram bot username for the secretary link (set once the bot exists)
window.OGLEDKO_BOT = 'OgledkoBot_bot';
// Google Maps browser key (public by design): restricted in Google Cloud (project ogledko-maps) to ogledko.app + Vercel previews
// and to Maps JavaScript API, Places API (New), Geocoding API. Empty = fall back to OpenStreetMap.
window.OGLEDKO_GMAPS_KEY = 'AIzaSyBtt3IKjf76uqz1I6jAdjlyX67mevh9Doo';
// Cloudflare Turnstile site key (public): widget "Ogledko" in the user's Cloudflare account, hostnames ogledko.app + preview. Secret: Supabase secrets TURNSTILE_SECRET and Auth → Bot protection.
window.OGLEDKO_TURNSTILE = '0x4AAAAAAGxLOek7P0_33yG3';
window.OGLEDKO_VAPID = 'BO923NYbFX_nVfa_o9zTVG2ljAyRvmCswNTiOTAhHeJ7xyYMWjq5gYRy_3r2ki49--D_ZBO4q1DjsMSETEBESuY'; // публичен ключ за известия на телефона (Web Push)
// Google Analytics 4 (ресурс «Огледко · ogledko.app», p570097468). Загружается только после согласия в баннере: assets/og-consent.js.
window.OGLEDKO_GA4 = 'G-EMJB25GF1Q';
