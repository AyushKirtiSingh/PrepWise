import { useState, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ThemeToggleButton, SnowToggleButton } from "../components/Navbar";
import api from "../utils/api";

const Register = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    degree: "BTech",
    background: "technical",
    skills: "",
    careerGoal: "",
    targetCompany: "Google",
    targetRole: "SWE",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = {
        ...form,
        skills: form.skills
          .replace(/ and /gi, ",")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await api.post("/auth/register", payload);
      setRegistered(true);
      setRegisteredEmail(res.data.email);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Registration failed");
    }
    setLoading(false);
  };

  if (registered) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "var(--bg-app)",
          color: "var(--text-primary)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <div className="page-enter saas-card" style={{ maxWidth: 440, width: "100%", padding: 36, textAlign: "center" }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "var(--accent-soft)",
              border: "1px solid var(--accent-border)",
              color: "var(--accent-text)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 18px",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            ✓
          </div>
          <p className="section-label" style={{ marginBottom: 8 }}>Verification Required</p>
          <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, marginBottom: 10 }}>
            Check your email
          </h1>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 24 }}>
            We sent a verification link to{" "}
            <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{registeredEmail}</span>.
            Click the link to activate your account before signing in.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="btn-primary"
            style={{ width: "100%", padding: "11px 16px", fontSize: 14 }}
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-app)",
        color: "var(--text-primary)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 28px",
          borderBottom: "1px solid var(--border)",
          background: "var(--bg-surface)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              background: "var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            P
          </div>
          <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: -0.3 }}>PrepWise</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <SnowToggleButton />
          <ThemeToggleButton />
        </div>
      </header>

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "36px 20px" }}>
        <div className="page-enter saas-card" style={{ width: "100%", maxWidth: 480, padding: 36 }}>
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5, marginBottom: 6 }}>
              Create your account
            </h1>
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              Step {step} of 2 — {step === 1 ? "Account details" : "Role and goals"}
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
            {[1, 2].map((s) => (
              <div
                key={s}
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 999,
                  background: step >= s ? "var(--accent)" : "var(--bg-surface-2)",
                  transition: "background-color 0.25s",
                }}
              />
            ))}
          </div>

          {error && (
            <div
              style={{
                background: "var(--danger-soft)",
                border: "1px solid var(--danger-border)",
                borderRadius: 8,
                padding: "10px 14px",
                marginBottom: 18,
              }}
            >
              <p style={{ color: "var(--danger)", fontSize: 13 }}>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
            {step === 1 && (
              <div className="page-enter">
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                    Full Name
                  </label>
                  <input
                    className="input-saas"
                    type="text"
                    name="name"
                    placeholder="Alex Morgan"
                    value={form.name}
                    onChange={handleChange}
                    autoComplete="off"
                    required
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                    Email Address
                  </label>
                  <input
                    className="input-saas"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="off"
                    required
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                    Password
                  </label>
                  <input
                    className="input-saas"
                    type="password"
                    name="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 22 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                      Degree
                    </label>
                    <select className="select-saas" name="degree" value={form.degree} onChange={handleChange}>
                      {["BTech", "BCA", "BCom", "BSc", "MCA", "MBA", "Other"].map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                      Background
                    </label>
                    <select className="select-saas" name="background" value={form.background} onChange={handleChange}>
                      <option value="technical">Technical</option>
                      <option value="non-technical">Non-Technical</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    if (!form.name || !form.email || !form.password) {
                      setError("Please fill all fields before continuing.");
                      return;
                    }
                    setError("");
                    setStep(2);
                  }}
                  style={{ width: "100%", padding: "11px 16px", fontSize: 14 }}
                >
                  Continue
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="page-enter">
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                    Current Skills
                  </label>
                  <input
                    className="input-saas"
                    type="text"
                    name="skills"
                    placeholder="Python, Java, SQL (comma separated)"
                    value={form.skills}
                    onChange={handleChange}
                    autoComplete="off"
                  />
                  <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
                    Separate skills with commas — e.g. Python, Java, SQL
                  </p>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                    Career Goal
                  </label>
                  <input
                    className="input-saas"
                    type="text"
                    name="careerGoal"
                    placeholder="Software Engineer"
                    value={form.careerGoal}
                    onChange={handleChange}
                    autoComplete="off"
                    required
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 22 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                      Target Company
                    </label>
                    <select className="select-saas" name="targetCompany" value={form.targetCompany} onChange={handleChange}>
                      {["Google", "Amazon", "Microsoft"].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                      Target Role
                    </label>
                    <select className="select-saas" name="targetRole" value={form.targetRole} onChange={handleChange}>
                      {["SWE", "Data Analyst"].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setError("");
                      setStep(1);
                    }}
                    style={{ flex: 1, padding: "11px 16px" }}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={loading}
                    style={{ flex: 2, padding: "11px 16px", fontSize: 14 }}
                  >
                    {loading ? "Creating account..." : "Create account"}
                  </button>
                </div>
              </div>
            )}
          </form>

          <p style={{ textAlign: "center", marginTop: 22, fontSize: 13, color: "var(--text-secondary)" }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "var(--accent-text)", fontWeight: 600, textDecoration: "none" }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
