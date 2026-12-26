const dotenv = require("dotenv");
dotenv.config();
const { supabaseAdmin } = require("./supabase");

const roles = [
  {
    company: "Google",
    role: "SWE",
    requiredDegrees: ["BTech", "MCA", "BSc"],
    requiredSkills: ["DSA", "System Design", "OS", "DBMS"],
    minCGPA: 7.0,
    background: "technical",
  },
  {
    company: "Amazon",
    role: "SWE",
    requiredDegrees: ["BTech", "MCA"],
    requiredSkills: ["DSA", "OS", "DBMS"],
    minCGPA: 6.5,
    background: "technical",
  },
  {
    company: "Google",
    role: "Data Analyst",
    requiredDegrees: ["BTech", "BCom", "BSc", "MBA"],
    requiredSkills: ["SQL", "Python", "Excel", "Statistics"],
    minCGPA: 6.0,
    background: "any",
  },
  {
    company: "Amazon",
    role: "Data Analyst",
    requiredDegrees: ["BTech", "BCom", "BSc"],
    requiredSkills: ["SQL", "Python", "Excel"],
    minCGPA: 6.0,
    background: "any",
  },
  {
    company: "Microsoft",
    role: "SWE",
    requiredDegrees: ["BTech", "MCA", "BSc"],
    requiredSkills: ["DSA", "OS", "DBMS", "System Design"],
    minCGPA: 7.0,
    background: "technical",
  },
];

const seedRoles = async () => {
  try {
    const { error: delErr } = await supabaseAdmin
      .from("role_requirements")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    if (delErr) throw new Error(delErr.message);
    console.log("Cleared existing role requirements");

    const rows = roles.map((r) => ({
      company: r.company,
      role: r.role,
      required_degrees: r.requiredDegrees,
      required_skills: r.requiredSkills,
      min_cgpa: r.minCGPA,
      background: r.background,
    }));

    const { error: insErr } = await supabaseAdmin
      .from("role_requirements")
      .insert(rows);
    if (insErr) throw new Error(insErr.message);

    console.log("Role requirements seeded successfully");
    process.exit(0);
  } catch (error) {
    console.log("Seeding failed:", error.message);
    process.exit(1);
  }
};

seedRoles();
