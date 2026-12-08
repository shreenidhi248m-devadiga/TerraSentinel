import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const clients = new Map();

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function getSupabaseClient(remember = true) {
  if (!isSupabaseConfigured()) return null;

  const storageMode = remember ? 'persistent' : 'session';
  if (clients.has(storageMode)) return clients.get(storageMode);

  const client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: remember ? window.localStorage : window.sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
  clients.set(storageMode, client);
  return client;
}
