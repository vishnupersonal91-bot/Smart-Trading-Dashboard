
const SUPABASE_URL = "https://zxxbgwjbjqwtamxtjudq.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Qtltz-HZ795zz8QWkm0N4g_2dxY4UvI";

const isSupabaseConfigured =
    SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("PASTE_") &&
    SUPABASE_PUBLISHABLE_KEY.length > 20 &&
    !SUPABASE_PUBLISHABLE_KEY.includes("PASTE_");

const supabaseClient = isSupabaseConfigured
    ? window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      )
    : null;
