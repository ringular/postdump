// Supabase admin client — used server-side for JWT verification and user management
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseAdmin: SupabaseClient | null = null;
let supabaseConfigured = false;

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    if (!supabaseConfigured) {
      console.warn('[Supabase] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set — JWT auth disabled');
      supabaseConfigured = true;
    }
    return null;
  }

  if (!supabaseAdmin) {
    supabaseAdmin = createClient(url, key);
    console.log('[Supabase] Admin client initialized');
  }

  return supabaseAdmin;
}

export function isSupabaseAvailable(): boolean {
  return getSupabaseAdmin() !== null;
}
