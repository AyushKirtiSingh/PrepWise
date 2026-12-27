import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ThemeToggleButton, SnowToggleButton } from "../components/Navbar";
import api from "../utils/api";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldsUnlocked, setFieldsUnlocked] = useState({ email: false, password: false });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [loading, setLoading] = useState(false);

  // Ensure credentials start completely empty on every visit to /login
  useEffect(() => {
    setForm({ email: "", password: "" });
    setFieldsUnlocked({ email: false, password: false });
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    const params = new URLSearchParams(hash.slice(1));
    const errorCode = params.get("error_code");
    const errorDescription = params.get("error_description");
    const accessToken = params.get("access_token");

    if (errorCode || errorDescription) {
      if (errorCode === "otp_expired") {
        setError(
          "This verification link is invalid, expired, or already used. If you already verified, just log in below — otherwise enter your email and resend."
        );
        setNeedsVerification(true);
      } else {
        setError(errorDescription?.replace(/\+/g, " ") || "Verification failed.");
      }
      window.history.replaceState(null, "", window.location.pathname);
    } else if (accessToken) {
      setInfo("Email verified successfully! You can now log in.");
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    setError("");
    setInfo("");
    setNeedsVerification(false);
    try {
      const res = await api.post("/auth/login", form);
      login(res.data.user, res.data.token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
      if (err.response?.data?.needsVerification) {
        setNeedsVerification(true);
      }
    }
    setLoading(false);
  };

  const handleResendVerification = async () => {
    if (!form.email) {
      setError("Please enter your email address above first.");
      return;
    }
    setResending(true);
    setError("");
    setInfo("");
    try {
      const res = await api.post("/auth/resend-verification", { email: form.email });
      setInfo(res.data.message);
      setNeedsVerification(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend verification email");
    }
    setResending(false);
  };

  const highlights = [
    {
      title: "Role-Specific Tracks",
      desc: "Dedicated curricula and mock schedules for Software Engineer and Data Analyst roles.",
    },
    {
      title: "Phase-Wise Roadmap",
      desc: "Self-paced learning phases tailored to your timeline, current level, and target goal.",
    },
    {
      title: "Company Mock Tests",
      desc: "Timed weekly assessments with detailed explanations and accuracy analytics.",
    },
    {
      title: "Consistency Tracker",
      desc: "1-year activity heatmap, streak tracking, and 7-day study history.",
    },
  ];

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
      {/* Top Bar */}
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

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          maxWidth: 1060,
          width: "100%",
          margin: "0 auto",
          padding: "48px 24px",
          gap: 40,
          alignItems: "center",
        }}
      >
        {/* Left: Login Card */}
        <div className="page-enter saas-card" style={{ padding: 36, maxWidth: 440, width: "100%", justifySelf: "center" }}>
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.6, marginBottom: 6 }}>
              Welcome back
            </h1>
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              Sign in to your PrepWise workspace to continue preparing.
            </p>
          </div>

          {info && (
            <div
              style={{
                background: "var(--success-soft)",
                border: "1px solid var(--success-border)",
                borderRadius: 8,
                padding: "10px 14px",
                marginBottom: 18,
              }}
            >
              <p style={{ color: "var(--accent-text)", fontSize: 13 }}>{info}</p>
            </div>
          )}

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
              {needsVerification && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resending}
                  className="btn-secondary"
                  style={{ marginTop: 10, fontSize: 12, padding: "6px 12px" }}
                >
                  {resending ? "Sending..." : "Resend verification email"}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
            {[
              {
                label: "Email",
                key: "email",
                inputName: "prepwise_login_email",
                type: "email",
                placeholder: "you@example.com",
                autoComplete: "off",
              },
              {
                label: "Password",
                key: "password",
                inputName: "prepwise_login_password",
                type: "password",
                placeholder: "••••••••",
                autoComplete: "new-password",
              },
            ].map((f) => (
              <div key={f.key} style={{ marginBottom: 18 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 500,
                    color: "var(--text-secondary)",
                    marginBottom: 6,
                  }}
                >
                  {f.label}
                </label>
                <input
                  className="input-saas"
                  type={f.type}
                  name={f.inputName}
                  autoComplete={f.autoComplete}
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-form-type="other"
                  readOnly={!fieldsUnlocked[f.key]}
                  onFocus={() =>
                    setFieldsUnlocked((prev) =>
                      prev[f.key] ? prev : { ...prev, [f.key]: true }
                    )
                  }
                  onMouseDown={() =>
                    setFieldsUnlocked((prev) =>
                      prev[f.key] ? prev : { ...prev, [f.key]: true }
                    )
                  }
                  onTouchStart={() =>
                    setFieldsUnlocked((prev) =>
                      prev[f.key] ? prev : { ...prev, [f.key]: true }
                    )
                  }
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                  }
                  required
                />
              </div>
            ))}
            <button
              className="btn-primary"
              type="submit"
              disabled={loading}
              style={{ width: "100%", padding: "11px 16px", fontSize: 14, marginTop: 4 }}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: 22, fontSize: 13, color: "var(--text-secondary)" }}>
            Don&apos;t have an account?{" "}
            <Link to="/register" style={{ color: "var(--accent-text)", fontWeight: 600, textDecoration: "none" }}>
              Create one
            </Link>
          </p>
        </div>

        {/* Right: Platform Overview */}
        <div style={{ maxWidth: 440, justifySelf: "center", width: "100%" }}>
          <p className="section-label" style={{ marginBottom: 14 }}>
            Structured Interview Preparation
          </p>
          <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, marginBottom: 20 }}>
            Everything you need in one workspace
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {highlights.map((item) => (
              <div
                key={item.title}
                className="saas-card"
                style={{ padding: "16px 18px", display: "flex", gap: 14, alignItems: "flex-start" }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "var(--accent)",
                    marginTop: 6,
                    flexShrink: 0,
                  }}
                />
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{item.title}</p>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
