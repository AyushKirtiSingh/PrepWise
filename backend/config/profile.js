const { supabaseAdmin } = require("./supabase");

const mapProfile = (profile) => {
  if (!profile) return null;
  return {
    id: profile.id,
    _id: profile.id,
    name: profile.name,
    degree: profile.degree,
    background: profile.background,
    skills: Array.isArray(profile.skills) ? profile.skills : [],
    careerGoal: profile.career_goal,
    targetCompany: profile.target_company,
    targetRole: profile.target_role,
    leetcodeUsername: profile.leetcode_username || null,
    createdAt: profile.created_at,
  };
};

const getProfileById = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error || !data) return null;
  return mapProfile(data);
};

const getProfilesByFilter = async (filters = {}) => {
  let query = supabaseAdmin.from("profiles").select("*");
  if (filters.targetCompany) query = query.eq("target_company", filters.targetCompany);
  if (filters.targetRole) query = query.eq("target_role", filters.targetRole);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map(mapProfile);
};

const updateProfileById = async (userId, updates = {}) => {
  const dbUpdates = {};
  if ("leetcodeUsername" in updates) dbUpdates.leetcode_username = updates.leetcodeUsername;
  if ("name" in updates) dbUpdates.name = updates.name;
  if ("degree" in updates) dbUpdates.degree = updates.degree;
  if ("background" in updates) dbUpdates.background = updates.background;
  if ("skills" in updates) dbUpdates.skills = updates.skills;
  if ("careerGoal" in updates) dbUpdates.career_goal = updates.careerGoal;
  if ("targetCompany" in updates) dbUpdates.target_company = updates.targetCompany;
  if ("targetRole" in updates) dbUpdates.target_role = updates.targetRole;

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .update(dbUpdates)
    .eq("id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapProfile(data);
};

module.exports = {
  mapProfile,
  getProfileById,
  getProfilesByFilter,
  updateProfileById,
};

