import { createClient } from '@supabase/supabase-js';

// Fallbacks prevent the Supabase SDK from throwing errors on initialization when running in pure local demo mode.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-supabase-project.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = (): boolean => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  
  return !!(
    url && 
    key && 
    url !== 'https://your-supabase-project.supabase.co' && 
    !key.includes('placeholder')
  );
};
