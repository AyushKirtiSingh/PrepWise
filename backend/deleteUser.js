require("dotenv").config();
const { supabaseAdmin } = require("./config/supabase");

const emailToDelete = process.argv[2];

const run = async () => {
  if (!emailToDelete) {
    console.log("Usage: node deleteUser.js someemail@example.com");
    process.exit(1);
  }

  const { data, error } = await supabaseAdmin.auth.admin.listUsers();
  if (error) {
    console.log("Error listing users:", error.message);
    process.exit(1);
  }

  const match = data.users.find(u => u.email === emailToDelete);
  if (!match) {
    console.log("No auth user found with that email.");
  } else {
    const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(match.id);
    if (delErr) console.log("Failed to delete auth user:", delErr.message);
    else console.log("Deleted auth user:", match.id);
  }

  if (match) {
    const { error: profDelErr } = await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", match.id);
    if (!profDelErr) console.log("Cleaned up profile row (if any existed).");
    else console.log("Profile cleanup note:", profDelErr.message);
  }

  process.exit(0);
};

run();
