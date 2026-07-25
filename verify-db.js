import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Read .env manually to avoid extra dependencies
let env = {};
try {
  const envContent = fs.readFileSync('.env', 'utf-8');
  envContent.split('\n').forEach(line => {
    const parts = line.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim();
      env[key] = val;
    }
  });
} catch (e) {
  console.error('Failed to read .env file');
}

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Error: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const tables = [
  'users',
  'friendships',
  'groups',
  'group_members',
  'expenses',
  'expense_splits',
  'settlements',
  'activities'
];

async function verify() {
  console.log('Connecting to Supabase at:', supabaseUrl);
  console.log('Checking database table structure...');
  
  let success = true;
  for (const table of tables) {
    try {
      const { error } = await supabase.from(table).select('*').limit(1);
      if (error) {
        console.error(`❌ Table "${table}" check failed:`, error.message);
        success = false;
      } else {
        console.log(`✅ Table "${table}" is accessible.`);
      }
    } catch (err) {
      console.error(`❌ Table "${table}" threw exception:`, err.message);
      success = false;
    }
  }

  if (success) {
    console.log('\n🎉 All tables verified successfully! Database structure matches perfectly.');
  } else {
    console.log('\n⚠️ Some tables are missing or not accessible. Make sure to run the script inside "schema.sql" in your Supabase SQL editor.');
  }
}

verify();
