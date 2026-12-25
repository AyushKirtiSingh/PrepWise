import { Link } from "react-router-dom";

const NotFound = () => (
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
    <div className="page-enter" style={{ textAlign: "center", maxWidth: 420 }}>
      <p
        style={{
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: "0.08em",
          color: "var(--accent-text)",
          textTransform: "uppercase",
          marginBottom: 12,
        }}
      >
        Error 404
      </p>
      <h1 style={{ fontSize: 64, fontWeight: 700, letterSpacing: -2, lineHeight: 1, marginBottom: 12 }}>
        404
      </h1>
      <p style={{ fontSize: 15, color: "var(--text-secondary)", marginBottom: 28, lineHeight: 1.6 }}>
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/dashboard" className="btn-primary" style={{ textDecoration: "none", padding: "10px 20px" }}>
        Back to Dashboard
      </Link>
    </div>
  </div>
);

export default NotFound;
