const { supabaseAdmin } = require("../config/supabase");
const { getProfileById } = require("../config/profile");

exports.checkEligibility = async (req, res) => {
  try {
    const userId = req.userId;
    const user = await getProfileById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const { data: roleRow, error: roleErr } = await supabaseAdmin
      .from("role_requirements")
      .select("*")
      .eq("company", user.targetCompany)
      .eq("role", user.targetRole)
      .maybeSingle();

    if (roleErr) {
      console.error("Supabase role_requirements fetch error:", roleErr.message);
      return res.status(500).json({ message: "Failed to fetch role requirements", error: roleErr.message });
    }
    if (!roleRow) {
      return res.status(404).json({
        message: "Role requirements not found for this company and role",
      });
    }
    const roleReq = {
      ...roleRow,
      requiredDegrees: roleRow.required_degrees || [],
      requiredSkills: roleRow.required_skills || [],
    };
    const isDegreeEligible = roleReq.requiredDegrees.includes(user.degree);
    const isBackgroundEligible =
      roleReq.background === "any" || roleReq.background === user.background;
    const userSkills = user.skills.map((s) => s.toLowerCase());
    const requiredSkills = roleReq.requiredSkills.map((s) => s.toLowerCase());
    const matchedSkills = requiredSkills.filter((skill) =>
      userSkills.includes(skill)
    );
    const missingSkills = requiredSkills.filter(
      (skill) => !userSkills.includes(skill)
    );
    const skillMatchPercent = Math.round(
      (matchedSkills.length / requiredSkills.length) * 100
    );
    const isEligible =
      isDegreeEligible && isBackgroundEligible && missingSkills.length === 0;
    let alternativeRoles = [];
    if (!isEligible) {
      const { data: altRows } = await supabaseAdmin
        .from("role_requirements")
        .select("company, role, required_skills")
        .contains("required_degrees", [user.degree])
        .in("background", [user.background, "any"]);

      alternativeRoles = (altRows || [])
        .map((r) => ({
          company: r.company,
          role: r.role,
          requiredSkills: r.required_skills || [],
        }))
        .filter(
          (r) =>
            !(r.company === user.targetCompany && r.role === user.targetRole)
        );
    }
    res.status(200).json({
      isEligible,
      user: {
        name: user.name,
        degree: user.degree,
        background: user.background,
        skills: user.skills,
        targetCompany: user.targetCompany,
        targetRole: user.targetRole,
      },
      eligibilityBreakdown: {
        isDegreeEligible,
        isBackgroundEligible,
        skillMatchPercent,
        matchedSkills,
        missingSkills,
      },
      alternativeRoles: isEligible ? [] : alternativeRoles,
      message: isEligible
        ? `You are eligible for ${user.targetRole} at ${user.targetCompany}`
        : `You are not eligible for ${user.targetRole} at ${user.targetCompany}. Missing skills: ${missingSkills.join(", ")}`,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
