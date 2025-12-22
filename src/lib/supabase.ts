import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase Environment Variables!', { supabaseUrl, supabaseAnonKey });
    // This allows the app to load but network requests will fail, preventing white screen of death on init
    // We can also throw a custom error to be caught by an Error Boundary
}

// Fallback to empty string helps avoid direct crash in createClient if it validates strictly, 
// although createClient usually expects valid URL string.
// If missing, we pass undefined or empty string, but createClient might throw.
// Let's protect it.

export const supabase = (supabaseUrl && supabaseAnonKey)
    ? createClient(supabaseUrl, supabaseAnonKey)
    : createClient('https://placeholder.supabase.co', 'placeholder'); // Dummy client to prevent import crash
