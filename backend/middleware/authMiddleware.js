const { supabase } = require("../config/supabase");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not logged in. Please login first." });
    }

    const token = authHeader.split(" ")[1];

    // ask Supabase: is this token valid, and who is it for?
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ message: "Invalid or expired token. Please login again." });
    }

    // enforce email verification here — this is the fix for your original problem
    if (!user.email_confirmed_at) {
      return res.status(401).json({ message: "Please verify your email before logging in." });
    }

    // attach the user's ID for every controller downstream to use
    req.userId = user.id;
    req.userEmail = user.email;
    next();
  } catch (error) {
    res.status(401).json({ message: "Authentication failed." });
  }
};

module.exports = protect;