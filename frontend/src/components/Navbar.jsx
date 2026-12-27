import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export const SnowToggleButton = () => {
  const { snowEnabled, toggleSnow } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleSnow}
      title={snowEnabled ? "Turn snow effect off" : "Turn snow effect on"}
      aria-label={snowEnabled ? "Turn snow effect off" : "Turn snow effect on"}
      aria-pressed={snowEnabled}
      className="btn-secondary"
      style={{
        padding: "0 9px",
        borderRadius: 8,
        fontSize: 12,
        height: 32,
        background: snowEnabled ? "var(--accent-soft)" : "var(--bg-surface)",
        borderColor: snowEnabled ? "var(--accent-border)" : "var(--border)",
        color: snowEnabled ? "var(--accent-text)" : "var(--text-muted)",
        flexShrink: 0,
      }}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M20 16l-4-4 4-4" />
        <path d="M4 8l4 4-4 4" />
        <path d="M16 4l-4 4-4-4" />
        <path d="M8 20l4-4 4 4" />
      </svg>
    </button>
  );
};

export const ThemeToggleButton = () => {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className="btn-secondary"
      style={{
        padding: "6px 10px",
        borderRadius: 8,
        fontSize: 12,
        height: 32,
        color: "var(--text-secondary)",
      }}
    >
      {isDark ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
      <span style={{ fontSize: 12, fontWeight: 500 }}>{isDark ? "Light" : "Dark"}</span>
    </button>
  );
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const links = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/roadmap", label: "Roadmap" },
    { to: "/practice", label: "Practice" },
    { to: "/mocktest", label: "Mock Tests" },
    { to: "/consistency", label: "Consistency" },
    { to: "/profile", label: "Profile" },
  ];

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "var(--bg-nav)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border)",
        padding: "0 24px",
        height: 58,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      <Link
        to="/dashboard"
        style={{
          textDecoration: "none",
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          flexShrink: 0,
        }}
      >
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
            letterSpacing: -0.5,
          }}
        >
          P
        </div>
        <span
          style={{
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: -0.3,
            color: "var(--text-primary)",
          }}
        >
          PrepWise
        </span>
      </Link>

      {user ? (
        <div style={{ display: "flex", alignItems: "center", gap: 4, overflowX: "auto" }}>
          {links.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  textDecoration: "none",
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  padding: "6px 11px",
                  borderRadius: 7,
                  background: active ? "var(--bg-surface-2)" : "transparent",
                  border: active ? "1px solid var(--border)" : "1px solid transparent",
                  transition: "all 0.15s ease",
                  whiteSpace: "nowrap",
                }}
              >
                {link.label}
              </Link>
            );
          })}

          <div
            style={{
              width: 1,
              height: 20,
              background: "var(--border)",
              margin: "0 8px",
              flexShrink: 0,
            }}
          />

          <SnowToggleButton />
          <ThemeToggleButton />

          <Link
            to="/profile"
            title={user.name || "Profile"}
            style={{
              textDecoration: "none",
              width: 30,
              height: 30,
              borderRadius: 999,
              border: "1px solid var(--accent-border)",
              background: "var(--accent-soft)",
              color: "var(--accent-text)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 600,
              marginLeft: 4,
              flexShrink: 0,
            }}
          >
            {user.name?.charAt(0).toUpperCase() || "U"}
          </Link>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="btn-secondary"
            style={{
              fontSize: 12,
              padding: "6px 12px",
              height: 32,
              marginLeft: 4,
              color: "var(--text-secondary)",
            }}
          >
            Log out
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <SnowToggleButton />
          <ThemeToggleButton />
        </div>
      )}
    </nav>
  );
};

export default Navbar;
