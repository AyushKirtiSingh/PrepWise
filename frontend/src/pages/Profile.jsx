import { useState, useEffect } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";

const NC = ({ children, accent = "#00ffc8", style = {} }) => (
  <div className="neon-card" style={{ "--accent": accent, padding: 24, ...style }}>{children}</div>
);

const LEVEL_COLORS = {
  Bronze: "#cd7f32",
  Silver: "#c0c0c0",
  Gold: "#ffd700",
  Platinum: "#00ffc8",
  Diamond: "#a78bfa",
};

const Profile = () => {
  const { user } = useAuth();
  const [xp, setXp] = useState(null);
  const [leetcode, setLeetcode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lcUsername, setLcUsername] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [lcError, setLcError] = useState("");
  const [lcSuccess, setLcSuccess] = useState("");
  const [syncing, setSyncing] = useState(false);

  const fetchData = async () => {
    try {
      const [xpRes, lcRes] = await Promise.all([
        api.get("/xp"),
        api.get("/leetcode/stats"),
      ]);
      setXp(xpRes.data);
      setLeetcode(lcRes.data);
    } catch (e) { console.log(e); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const connectLeetCode = async () => {
    if (!lcUsername.trim()) return;
    setConnecting(true); setLcError(""); setLcSuccess("");
    try {
      const res = await api.post("/leetcode/connect", { username: lcUsername.trim() });
      setLcSuccess(`Connected! ${res.data.stats.total} problems solved on LeetCode`);
      fetchData();
    } catch (e) {
      setLcError(e.response?.data?.message || "Failed to connect");
    }
    setConnecting(false);
  };

  const syncLeetCode = async () => {
    setSyncing(true);
    try {
      const res = await api.get("/leetcode/stats");
      setLeetcode(res.data);
      if (res.data.autoMarked > 0) {
        setLcSuccess(`Synced! Auto-marked ${res.data.autoMarked} roadmap days as complete`);
      } else {
        setLcSuccess("Synced successfully. No new roadmap days to mark.");
      }
    } catch (e) { console.log(e); }
    setSyncing(false);
  };

  const disconnectLeetCode = async () => {
    try {
      await api.delete("/leetcode/disconnect");
      setLeetcode({ connected: false });
      setLcSuccess("");
      setLcError("");
      setLcUsername("");
    } catch (e) { console.log(e); }
  };

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh", position: "relative", zIndex: 10 }}>
      <div style={{ width: 36, height: 36, border: "2px solid rgba(0,255,200,0.15)", borderTopColor: "#00ffc8", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const levelColor = LEVEL_COLORS[xp?.level] || "#cd7f32";

  return (
    <div className="page-enter" style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 32px", position: "relative", zIndex: 10 }}>

      {/* header */}
      <div style={{ marginBottom: 40 }}>
        <p className="mono" style={{ fontSize: 11, color: "rgba(0,255,200,0.4)", letterSpacing: 3, marginBottom: 10 }}>// PLAYER PROFILE</p>
        <h1 style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1, color: "white", marginBottom: 6 }}>
          {user?.name}'s <span className="neon-green neon-text">Profile</span>
        </h1>
        <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
          {user?.degree} · {user?.targetRole} @ {user?.targetCompany}
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>

        {/* XP and level card */}
        <NC accent={levelColor} style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ width: 72, height: 72, borderRadius: 12, border: `2px solid ${levelColor}`, background: `${levelColor}10`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, boxShadow: `0 0 20px ${levelColor}40` }}>
                {xp?.level === "Bronze" ? "🥉" : xp?.level === "Silver" ? "🥈" : xp?.level === "Gold" ? "🥇" : xp?.level === "Platinum" ? "💎" : "👑"}
              </div>
              <div>
                <p className="game-label" style={{ marginBottom: 4 }}>CURRENT LEVEL</p>
                <p style={{ fontSize: 36, fontWeight: 700, color: levelColor, letterSpacing: -1, textShadow: `0 0 20px ${levelColor}60` }}>{xp?.level}</p>
                <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", letterSpacing: 1, marginTop: 2 }}>
                  {xp?.totalXP} XP TOTAL
                </p>
              </div>
            </div>
            <div style={{ flex: 1, maxWidth: 300 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <p className="game-label">PROGRESS TO {xp?.nextLevel}</p>
                <p className="mono" style={{ fontSize: 10, color: levelColor }}>{xp?.progressToNext}%</p>
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3 }}>
                <div style={{ height: "100%", width: `${xp?.progressToNext}%`, background: levelColor, borderRadius: 3, boxShadow: `0 0 8px ${levelColor}80`, transition: "width 0.8s" }} />
              </div>
              <p className="mono" style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", marginTop: 6, letterSpacing: 0.5 }}>
                {xp?.xpForNextLevel} XP NEEDED FOR {xp?.nextLevel}
              </p>
            </div>
          </div>
        </NC>

        {/* XP log */}
        <NC accent="#a78bfa">
          <p className="game-label" style={{ marginBottom: 16 }}>// RECENT XP EARNED</p>
          {xp?.recentXP?.length === 0 ? (
            <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.15)", letterSpacing: 1 }}>
              NO XP EARNED YET — START PRACTICING
            </p>
          ) : (
            xp?.recentXP?.map((log, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: 0.5 }}>{log.description}</p>
                <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: "#a78bfa" }}>+{log.xpEarned} XP</span>
              </div>
            ))
          )}
          <div style={{ marginTop: 16, padding: "12px 16px", background: "rgba(167,139,250,0.04)", border: "1px solid rgba(167,139,250,0.1)", borderRadius: 4 }}>
            <p className="game-label" style={{ marginBottom: 8 }}>XP EARNING GUIDE</p>
            {[
              { action: "Correct practice answer", xp: "+10 XP" },
              { action: "Mock test completed", xp: "+50 XP" },
              { action: "Roadmap day completed", xp: "+30 XP" },
              { action: "3-day streak", xp: "+50 XP" },
              { action: "7-day streak", xp: "+100 XP" },
            ].map(item => (
              <div key={item.action} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                <p className="mono" style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 0.5 }}>{item.action}</p>
                <p className="mono" style={{ fontSize: 10, color: "#a78bfa" }}>{item.xp}</p>
              </div>
            ))}
          </div>
        </NC>

        {/* LeetCode integration */}
        <NC accent="#ffd700">
          <p className="game-label" style={{ marginBottom: 16 }}>// LEETCODE INTEGRATION</p>

          {leetcode?.connected ? (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, padding: "10px 14px", background: "rgba(0,255,200,0.04)", border: "1px solid rgba(0,255,200,0.15)", borderRadius: 4 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#00ffc8", boxShadow: "0 0 6px #00ffc8" }} />
                <p className="mono" style={{ fontSize: 12, color: "#00ffc8", letterSpacing: 1 }}>CONNECTED: {leetcode.username}</p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
                {[
                  { label: "EASY", value: leetcode.stats?.easy || 0, color: "#34d399" },
                  { label: "MEDIUM", value: leetcode.stats?.medium || 0, color: "#ffd700" },
                  { label: "HARD", value: leetcode.stats?.hard || 0, color: "#ff6b6b" },
                ].map(s => (
                  <div key={s.label} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 4, padding: "10px 14px", textAlign: "center" }}>
                    <p className="game-label" style={{ marginBottom: 6 }}>{s.label}</p>
                    <p style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</p>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={syncLeetCode} disabled={syncing} className="btn-neon" style={{ flex: 1, padding: "10px", borderRadius: 4, fontSize: 11, letterSpacing: 1 }}>
                  {syncing ? "SYNCING..." : "↺ SYNC NOW"}
                </button>
                <button onClick={disconnectLeetCode} className="btn-neon btn-neon-red" style={{ padding: "10px 14px", borderRadius: 4, fontSize: 11, letterSpacing: 1 }}>
                  DISCONNECT
                </button>
              </div>

              {lcSuccess && (
                <p className="mono" style={{ fontSize: 11, color: "#00ffc8", marginTop: 10, letterSpacing: 0.5 }}>{lcSuccess}</p>
              )}
            </div>
          ) : (
            <div>
              <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", letterSpacing: 0.5, marginBottom: 16, lineHeight: 1.7 }}>
                CONNECT YOUR LEETCODE ACCOUNT TO AUTO-SYNC SOLVED PROBLEMS WITH YOUR ROADMAP
              </p>
              <div style={{ marginBottom: 12 }}>
                <label className="game-label" style={{ display: "block", marginBottom: 8 }}>LEETCODE USERNAME</label>
                <input
                  className="input-neon"
                  type="text"
                  placeholder="your_leetcode_username"
                  value={lcUsername}
                  onChange={e => setLcUsername(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && connectLeetCode()}
                />
              </div>
              {lcError && <p className="mono" style={{ fontSize: 11, color: "#ff6b6b", marginBottom: 10, letterSpacing: 0.5 }}>{lcError}</p>}
              <button onClick={connectLeetCode} disabled={connecting || !lcUsername.trim()} className="btn-neon" style={{ width: "100%", padding: 12, borderRadius: 4, fontSize: 12, letterSpacing: 2 }}>
                {connecting ? "CONNECTING..." : "CONNECT LEETCODE →"}
              </button>
            </div>
          )}
        </NC>
      </div>

      {/* badges */}
      <NC accent="#00ffc8">
        <p className="game-label" style={{ marginBottom: 20 }}>// ACHIEVEMENT BADGES</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          {xp?.allBadges?.map(badge => (
            <div key={badge.id} style={{
              padding: "16px 14px",
              background: badge.unlocked ? "rgba(0,255,200,0.04)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${badge.unlocked ? "rgba(0,255,200,0.2)" : "rgba(255,255,255,0.05)"}`,
              borderRadius: 8,
              textAlign: "center",
              opacity: badge.unlocked ? 1 : 0.4,
              transition: "all 0.2s",
              position: "relative",
            }}>
              {badge.unlocked && (
                <div style={{ position: "absolute", top: 6, right: 6, width: 6, height: 6, borderRadius: "50%", background: "#00ffc8", boxShadow: "0 0 6px #00ffc8" }} />
              )}
              <p style={{ fontSize: 28, marginBottom: 8 }}>{badge.icon}</p>
              <p style={{ fontSize: 13, fontWeight: 700, color: badge.unlocked ? "white" : "rgba(255,255,255,0.4)", marginBottom: 4, letterSpacing: 0.3 }}>{badge.name}</p>
              <p className="mono" style={{ fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 0.5, lineHeight: 1.5 }}>{badge.description}</p>
              {badge.unlocked && badge.unlockedAt && (
                <p className="mono" style={{ fontSize: 9, color: "#00ffc8", marginTop: 6, letterSpacing: 0.5 }}>
                  UNLOCKED {new Date(badge.unlockedAt).toLocaleDateString()}
                </p>
              )}
              {!badge.unlocked && (
                <p className="mono" style={{ fontSize: 9, color: "rgba(255,255,255,0.15)", marginTop: 6, letterSpacing: 0.5 }}>LOCKED</p>
              )}
            </div>
          ))}
        </div>
      </NC>
    </div>
  );
};

export default Profile;
