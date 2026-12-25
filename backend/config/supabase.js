const { createClient } = require("@supabase/supabase-js");

const serverAuthOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
};

// service role client — for backend operations (bypasses RLS)
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  serverAuthOptions
);

// anon client — used for signup, login, and verifying user tokens
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
  serverAuthOptions
);

module.exports = { supabase, supabaseAdmin };
