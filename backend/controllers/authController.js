const { supabase, supabaseAdmin } = require("../config/supabase");

const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "");

// ─── REGISTER ─────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { name, email, password, degree, background, skills, careerGoal, targetCompany, targetRole } = req.body;

    // Step 1 — sign up via the anon client so Supabase actually sends the confirmation email
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${getFrontendUrl()}/login`,
      },
    });

    if (authError) {
      return res.status(authError.status || 400).json({ message: authError.message });
    }

    // With email confirmation enabled, an already-registered email returns an empty identities array
    if (!authData.user || (Array.isArray(authData.user.identities) && authData.user.identities.length === 0)) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    // Step 2 — create the matching profile row, linked by the same id
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: authData.user.id, // same UUID as the auth user — this is the link
        name,
        degree,
        background,
        skills: Array.isArray(skills) ? skills : [],
        career_goal: careerGoal,
        target_company: targetCompany,
        target_role: targetRole,
      });

    if (profileError) {
      // if the profile fails, roll back the auth user so we don't leave an orphaned account
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return res.status(500).json({ message: "Failed to create profile", error: profileError.message });
    }

    res.status(201).json({
      message: "Account created! Please check your email to verify your account before logging in.",
      email,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── LOGIN ────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Supabase checks the password against its own store and issues a session token
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      if (error.message.includes("Email not confirmed")) {
        return res.status(401).json({
          message: "Please verify your email first. Check your inbox.",
          needsVerification: true,
        });
      }
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // fetch the app-specific profile data to send back alongside auth info
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    res.status(200).json({
      message: "Login successful",
      token: data.session.access_token, // this replaces your old jwt.sign() output
      user: {
        id: data.user.id,
        email: data.user.email,
        name: profile?.name,
        degree: profile?.degree,
        background: profile?.background,
        skills: profile?.skills,
        careerGoal: profile?.career_goal,
        targetCompany: profile?.target_company,
        targetRole: profile?.target_role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── RESEND VERIFICATION ──────────────────────────────
exports.resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${getFrontendUrl()}/login`,
      },
    });

    if (error) {
      return res.status(error.status || 400).json({ message: error.message });
    }

    res.status(200).json({
      message: "Verification email sent! Please open the latest email and click the link.",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET PROFILE ──────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    // req.userId comes from authMiddleware — same pattern as before, unchanged
    const { data: profile, error } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", req.userId)
      .single();

    if (error || !profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    res.status(200).json({
      user: {
        id: req.userId,
        name: profile.name,
        degree: profile.degree,
        background: profile.background,
        skills: profile.skills,
        careerGoal: profile.career_goal,
        targetCompany: profile.target_company,
        targetRole: profile.target_role,
        leetcodeUsername: profile.leetcode_username,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};