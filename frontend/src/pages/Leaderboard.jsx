import { useState, useEffect } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";

const NC = ({ children, accent = "#00ffc8", style = {} }) => (
  <div className="neon-card" style={{ "--accent": accent, padding: 24, ...style }}>{children}</div>
);

const RANK_COLORS = {
  1: "#ffd700",
  2: "#c0c0c0",
  3: "#cd7f32",
};

const RANK_ICONS = {
  1: "👑",
  2: "🥈",
  3: "🥉",
};

const Leaderboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/leaderboard")
      .then(res => setData(res.data))
      .catch(console.log)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh", position: "relative", zIndex: 10 }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 36, height: 36, border: "2px solid rgba(0,255,200,0.15)", borderTopColor: "#00ffc8", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
        <p className="mono" style={{ fontSize: 10, color: "rgba(0,255,200,0.3)", letterSpacing: 2 }}>LOADING LEADERBOARD...</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );

  return (
    <div className="page-enter" style={{ maxWidth: 900, margin: "0 auto", padding: "40px 32px", position: "relative", zIndex: 10 }}>

      {/* header */}
      <div style={{ marginBottom: 40 }}>
        <p className="mono" style={{ fontSize: 11, color: "rgba(0,255,200,0.4)", letterSpacing: 3, marginBottom: 10 }}>// COMPETITIVE RANKINGS</p>
        <h1 style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1, color: "white", marginBottom: 6 }}>
          <span className="neon-green neon-text">Leaderboard</span>
        </h1>
        <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
          {data?.totalParticipants} PLAYERS · {data?.company} {data?.role} · RANKED BY READINESS SCORE
        </p>
      </div>

      {/* my rank card */}
      {data?.myRank && (
        <NC accent="#ffd700" style={{ marginBottom: 20, padding: "20px 28px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ fontSize: 32 }}>{RANK_ICONS[data.myRank] || "🎯"}</div>
              <div>
                <p className="game-label" style={{ marginBottom: 4 }}>YOUR CURRENT RANK</p>
                <p style={{ fontSize: 36, fontWeight: 700, color: RANK_COLORS[data.myRank] || "#00ffc8", letterSpacing: -1, textShadow: `0 0 20px ${RANK_COLORS[data.myRank] || "#00ffc8"}60` }}>
                  #{data.myRank}
                </p>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <p className="game-label" style={{ marginBottom: 4 }}>YOUR READINESS</p>
              <p style={{ fontSize: 36, fontWeight: 700, color: "#00ffc8", letterSpacing: -1, textShadow: "0 0 20px rgba(0,255,200,0.4)" }}>
                {data.myReadinessScore}%
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p className="game-label" style={{ marginBottom: 4 }}>TOTAL PLAYERS</p>
              <p style={{ fontSize: 36, fontWeight: 700, color: "#a78bfa", letterSpacing: -1 }}>
                {data.totalParticipants}
              </p>
            </div>
          </div>
        </NC>
      )}

      {/* leaderboard table */}
      <NC accent="#00ffc8">
        <p className="game-label" style={{ marginBottom: 20 }}>// FULL RANKINGS</p>

        {/* header row */}
        <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 100px 100px 100px 80px", padding: "8px 16px", borderBottom: "1px solid rgba(0,255,200,0.1)", marginBottom: 4 }}>
          {["RANK", "PLAYER", "READINESS", "TESTS", "SOLVED", "STREAK"].map(h => (
            <p key={h} className="game-label" style={{ fontSize: 9 }}>{h}</p>
          ))}
        </div>

        {/* rows */}
        {data?.leaderboard.map((player) => (
          <div key={player.userId} style={{
            display: "grid",
            gridTemplateColumns: "60px 1fr 100px 100px 100px 80px",
            padding: "14px 16px",
            borderRadius: 6,
            marginBottom: 4,
            background: player.isCurrentUser
              ? "rgba(0,255,200,0.05)"
              : "rgba(255,255,255,0.01)",
            border: player.isCurrentUser
              ? "1px solid rgba(0,255,200,0.2)"
              : "1px solid transparent",
            transition: "all 0.2s",
          }}
            onMouseEnter={e => { if (!player.isCurrentUser) e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
            onMouseLeave={e => { if (!player.isCurrentUser) e.currentTarget.style.background = "rgba(255,255,255,0.01)"; }}
          >
            {/* rank */}
            <div style={{ display: "flex", alignItems: "center" }}>
              {player.rank <= 3 ? (
                <span style={{ fontSize: 20 }}>{RANK_ICONS[player.rank]}</span>
              ) : (
                <p className="mono" style={{ fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.3)" }}>#{player.rank}</p>
              )}
            </div>

            {/* player */}
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 4,
                background: player.isCurrentUser ? "rgba(0,255,200,0.1)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${player.isCurrentUser ? "rgba(0,255,200,0.3)" : "rgba(255,255,255,0.06)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 13, fontWeight: 700,
                color: player.isCurrentUser ? "#00ffc8" : "rgba(255,255,255,0.4)",
              }}>
                {player.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: player.isCurrentUser ? "#00ffc8" : "white", letterSpacing: 0.3 }}>
                  {player.name} {player.isCurrentUser && <span className="mono" style={{ fontSize: 9, color: "#00ffc8", letterSpacing: 1 }}>(YOU)</span>}
                </p>
                <p className="mono" style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", letterSpacing: 0.5 }}>{player.degree}</p>
              </div>
            </div>

            {/* readiness */}
            <div style={{ display: "flex", alignItems: "center" }}>
              <div>
                <p style={{ fontSize: 16, fontWeight: 700, color: player.readinessScore >= 70 ? "#00ffc8" : player.readinessScore >= 40 ? "#ffd700" : "#ff6b6b" }}>
                  {player.readinessScore}%
                </p>
                <div style={{ width: 60, height: 2, background: "rgba(255,255,255,0.06)", borderRadius: 1, marginTop: 4 }}>
                  <div style={{ height: "100%", width: `${player.readinessScore}%`, background: player.readinessScore >= 70 ? "#00ffc8" : player.readinessScore >= 40 ? "#ffd700" : "#ff6b6b", borderRadius: 1 }} />
                </div>
              </div>
            </div>

            {/* tests */}
            <div style={{ display: "flex", alignItems: "center" }}>
              <p className="mono" style={{ fontSize: 13, color: "#a78bfa" }}>{player.totalTests}</p>
            </div>

            {/* solved */}
            <div style={{ display: "flex", alignItems: "center" }}>
              <p className="mono" style={{ fontSize: 13, color: "#ffd700" }}>{player.totalSolved}</p>
            </div>

            {/* streak */}
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ fontSize: 12 }}>🔥</span>
              <p className="mono" style={{ fontSize: 13, color: "#ff6b6b" }}>{player.currentStreak}D</p>
            </div>
          </div>
        ))}
      </NC>
    </div>
  );
};

export default Leaderboard;
