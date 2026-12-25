const { createClient } = require("@supabase/supabase-js");

const requiredEnvVars = [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_KEY",
];

const missingEnvVars = requiredEnvVars.filter((name) => !process.env[name]);
if (missingEnvVars.length > 0) {
  throw new Error(
    `Missing required Supabase environment variable(s): ${missingEnvVars.join(", ")}. Set them in backend/.env (local) or your Render backend Environment settings.`
  );
}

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
