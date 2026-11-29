import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Supabase Dashboard > Project Settings > API
const SUPABASE_URL = 'https://tasgkpptcyztcuwuqgww.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Oh-yA7QsJd3pLh2QmhLIuw_6MOEsswt';

export const supabaseConfigured =
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_PUBLISHABLE_KEY.startsWith('sb_publishable_');

export const supabase = supabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;
