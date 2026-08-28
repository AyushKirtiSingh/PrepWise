import { useState, useEffect, useCallback } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";

const NC = ({ children, accent = "#00ffc8", style = {} }) => (
  <div className="neon-card" style={{ "--accent": accent, padding: 24, ...style }}>{children}</div>
);

const TOPICS = ["all", "DSA", "DBMS", "OS", "System Design", "General", "Mock Test"];

const Discussion = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState("all");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [view, setView] = useState("list"); // list | post | create
  const [selectedPost, setSelectedPost] = useState(null);
  const [newPost, setNewPost] = useState({ title: "", content: "", topic: "DSA", tags: "" });
  const [reply, setReply] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/discussion?topic=${topic}&sort=${sort}&page=${page}`);
      setPosts(res.data.posts);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch (e) { console.log(e); }
    setLoading(false);
  }, [topic, sort, page]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const openPost = async (postId) => {
    try {
      const res = await api.get(`/discussion/${postId}`);
      setSelectedPost(res.data.post);
      setView("post");
    } catch (e) { console.log(e); }
  };

  const createPost = async () => {
    if (!newPost.title.trim() || !newPost.content.trim()) {
      setError("Title and content are required");
      return;
    }
    setSubmitting(true); setError("");
    try {
      await api.post("/discussion", {
        ...newPost,
        tags: newPost.tags.split(",").map(t => t.trim()).filter(Boolean),
      });
      setNewPost({ title: "", content: "", topic: "DSA", tags: "" });
      setView("list");
      fetchPosts();
    } catch (e) { setError(e.response?.data?.message || "Failed to create post"); }
    setSubmitting(false);
  };

  const addReply = async () => {
    if (!reply.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/discussion/${selectedPost._id}/reply`, { content: reply });
      setReply("");
      const res = await api.get(`/discussion/${selectedPost._id}`);
      setSelectedPost(res.data.post);
    } catch (e) { console.log(e); }
    setSubmitting(false);
  };

  const upvote = async (postId) => {
    try {
      await api.patch(`/discussion/${postId}/upvote`);
      if (selectedPost?._id === postId) {
        const res = await api.get(`/discussion/${postId}`);
        setSelectedPost(res.data.post);
      }
      fetchPosts();
    } catch (e) { console.log(e); }
  };

  const acceptReply = async (postId, replyId) => {
    try {
      await api.patch(`/discussion/${postId}/reply/${replyId}/accept`);
      const res = await api.get(`/discussion/${postId}`);
      setSelectedPost(res.data.post);
    } catch (e) { console.log(e); }
  };

  const deletePost = async (postId) => {
    try {
      await api.delete(`/discussion/${postId}`);
      setView("list");
      fetchPosts();
    } catch (e) { console.log(e); }
  };

  const topicColor = (t) => ({
    DSA: "#00ffc8", DBMS: "#ffd700", OS: "#a78bfa",
    "System Design": "#60a5fa", General: "#ff6b6b", "Mock Test": "#fb923c",
  }[t] || "#888");

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  // CREATE POST VIEW
  if (view === "create") return (
    <div className="page-enter" style={{ maxWidth: 760, margin: "0 auto", padding: "40px 32px", position: "relative", zIndex: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
        <button onClick={() => { setView("list"); setError(""); }} className="btn-neon" style={{ padding: "8px 16px", borderRadius: 4, fontSize: 11, letterSpacing: 1 }}>← BACK</button>
        <h1 style={{ fontSize: 32, fontWeight: 700, color: "white", letterSpacing: -0.5 }}>New <span className="neon-green neon-text">Post</span></h1>
      </div>

      <NC accent="#00ffc8">
        {error && <div style={{ background: "rgba(255,107,107,0.06)", border: "1px solid rgba(255,107,107,0.2)", borderRadius: 4, padding: "10px 14px", marginBottom: 16 }}>
          <p className="mono" style={{ color: "#ff6b6b", fontSize: 12 }}>{error}</p>
        </div>}

        <div style={{ marginBottom: 16 }}>
          <label className="game-label" style={{ display: "block", marginBottom: 8 }}>TOPIC</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {TOPICS.filter(t => t !== "all").map(t => (
              <button key={t} onClick={() => setNewPost(p => ({ ...p, topic: t }))} className="mono" style={{ padding: "6px 14px", borderRadius: 2, border: `1px solid ${newPost.topic === t ? topicColor(t) : "rgba(255,255,255,0.06)"}`, background: newPost.topic === t ? `${topicColor(t)}10` : "transparent", color: newPost.topic === t ? topicColor(t) : "rgba(255,255,255,0.3)", fontSize: 10, cursor: "pointer", letterSpacing: 1, textTransform: "uppercase", transition: "all 0.15s" }}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="game-label" style={{ display: "block", marginBottom: 8 }}>TITLE</label>
          <input className="input-neon" type="text" placeholder="What is your question or topic?" value={newPost.title} onChange={e => setNewPost(p => ({ ...p, title: e.target.value }))} />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="game-label" style={{ display: "block", marginBottom: 8 }}>CONTENT</label>
          <textarea className="input-neon" placeholder="Describe your doubt or topic in detail..." value={newPost.content} onChange={e => setNewPost(p => ({ ...p, content: e.target.value }))} style={{ minHeight: 160, resize: "vertical", lineHeight: 1.6 }} />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label className="game-label" style={{ display: "block", marginBottom: 8 }}>TAGS (COMMA SEPARATED)</label>
          <input className="input-neon" type="text" placeholder="e.g. arrays, binary-search, interview" value={newPost.tags} onChange={e => setNewPost(p => ({ ...p, tags: e.target.value }))} />
        </div>

        <button onClick={createPost} disabled={submitting} className="btn-neon" style={{ width: "100%", padding: 14, borderRadius: 4, fontSize: 13, letterSpacing: 2 }}>
          {submitting ? "POSTING..." : "POST →"}
        </button>
      </NC>
    </div>
  );

  // SINGLE POST VIEW
  if (view === "post" && selectedPost) return (
    <div className="page-enter" style={{ maxWidth: 860, margin: "0 auto", padding: "40px 32px", position: "relative", zIndex: 10 }}>
      <button onClick={() => { setView("list"); setSelectedPost(null); }} className="btn-neon" style={{ padding: "8px 16px", borderRadius: 4, fontSize: 11, letterSpacing: 1, marginBottom: 24 }}>← BACK TO FORUM</button>

      <NC accent={topicColor(selectedPost.topic)} style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className="mono" style={{ fontSize: 9, padding: "3px 10px", borderRadius: 2, letterSpacing: 1, background: `${topicColor(selectedPost.topic)}10`, color: topicColor(selectedPost.topic), border: `1px solid ${topicColor(selectedPost.topic)}30` }}>
              {selectedPost.topic}
            </span>
            {selectedPost.isResolved && (
              <span className="mono" style={{ fontSize: 9, padding: "3px 10px", borderRadius: 2, letterSpacing: 1, background: "rgba(0,255,200,0.08)", color: "#00ffc8", border: "1px solid rgba(0,255,200,0.2)" }}>
                ✓ RESOLVED
              </span>
            )}
          </div>
          {selectedPost.userId === user?.id && (
            <button onClick={() => deletePost(selectedPost._id)} className="btn-neon btn-neon-red" style={{ fontSize: 10, padding: "4px 10px", borderRadius: 2, letterSpacing: 1 }}>DELETE</button>
          )}
        </div>

        <h2 style={{ fontSize: 22, fontWeight: 700, color: "white", letterSpacing: -0.3, marginBottom: 12, lineHeight: 1.4 }}>{selectedPost.title}</h2>
        <p style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", lineHeight: 1.7, marginBottom: 16 }}>{selectedPost.content}</p>

        {selectedPost.tags?.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
            {selectedPost.tags.map(tag => (
              <span key={tag} className="mono" style={{ fontSize: 9, padding: "2px 8px", borderRadius: 2, background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.3)", border: "1px solid rgba(255,255,255,0.06)", letterSpacing: 0.5 }}>#{tag}</span>
            ))}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", letterSpacing: 0.5 }}>BY {selectedPost.userName.toUpperCase()}</p>
            <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.2)" }}>{timeAgo(selectedPost.createdAt)}</p>
            <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.2)" }}>{selectedPost.views} VIEWS</p>
          </div>
          <button onClick={() => upvote(selectedPost._id)} className="btn-neon" style={{ fontSize: 11, padding: "5px 14px", borderRadius: 4, letterSpacing: 1 }}>
            ▲ {selectedPost.upvotes} UPVOTE
          </button>
        </div>
      </NC>

      {/* replies */}
      <p className="game-label" style={{ marginBottom: 12 }}>{selectedPost.replies?.length} REPLIES</p>

      {selectedPost.replies?.map((r) => (
        <div key={r._id} style={{
          marginBottom: 10,
          padding: "16px 20px",
          background: r.isAccepted ? "rgba(0,255,200,0.04)" : "rgba(255,255,255,0.02)",
          border: `1px solid ${r.isAccepted ? "rgba(0,255,200,0.2)" : "rgba(255,255,255,0.05)"}`,
          borderRadius: 6,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: 4, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "rgba(255,255,255,0.4)", fontWeight: 700 }}>
                {r.userName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: "white" }}>{r.userName}</p>
                <p className="mono" style={{ fontSize: 10, color: "rgba(255,255,255,0.2)" }}>{timeAgo(r.createdAt)}</p>
              </div>
              {r.isAccepted && (
                <span className="mono" style={{ fontSize: 9, padding: "2px 8px", borderRadius: 2, background: "rgba(0,255,200,0.08)", color: "#00ffc8", border: "1px solid rgba(0,255,200,0.2)", letterSpacing: 1 }}>✓ ACCEPTED</span>
              )}
            </div>
            {selectedPost.userId === user?.id && !selectedPost.isResolved && (
              <button onClick={() => acceptReply(selectedPost._id, r._id)} className="btn-neon" style={{ fontSize: 9, padding: "4px 10px", borderRadius: 2, letterSpacing: 1 }}>ACCEPT</button>
            )}
          </div>
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", lineHeight: 1.6 }}>{r.content}</p>
        </div>
      ))}

      {/* add reply */}
      <NC accent="#a78bfa" style={{ marginTop: 16 }}>
        <p className="game-label" style={{ marginBottom: 12 }}>ADD YOUR REPLY</p>
        <textarea className="input-neon" placeholder="Share your knowledge or answer..." value={reply} onChange={e => setReply(e.target.value)} style={{ minHeight: 100, resize: "vertical", marginBottom: 12, lineHeight: 1.6 }} />
        <button onClick={addReply} disabled={submitting || !reply.trim()} className="btn-neon" style={{ padding: "10px 24px", borderRadius: 4, fontSize: 12, letterSpacing: 1.5 }}>
          {submitting ? "POSTING..." : "POST REPLY →"}
        </button>
      </NC>
    </div>
  );

  // LIST VIEW
  return (
    <div className="page-enter" style={{ maxWidth: 960, margin: "0 auto", padding: "40px 32px", position: "relative", zIndex: 10 }}>

      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 40 }}>
        <div>
          <p className="mono" style={{ fontSize: 11, color: "rgba(0,255,200,0.4)", letterSpacing: 3, marginBottom: 10 }}>// COMMUNITY FORUM</p>
          <h1 style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1, color: "white", marginBottom: 6 }}>
            <span className="neon-green neon-text">Discussion</span> Board
          </h1>
          <p className="mono" style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
            {total} POSTS · ASK DOUBTS · SHARE KNOWLEDGE
          </p>
        </div>
        <button onClick={() => setView("create")} className="btn-neon" style={{ padding: "10px 20px", borderRadius: 4, fontSize: 12, letterSpacing: 1.5 }}>
          + NEW POST
        </button>
      </div>

      {/* filters */}
      <NC accent="#00ffc8" style={{ marginBottom: 16, padding: "16px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {TOPICS.map(t => (
              <button key={t} onClick={() => { setTopic(t); setPage(1); }} className="mono" style={{ padding: "5px 12px", borderRadius: 2, border: `1px solid ${topic === t ? (t === "all" ? "#00ffc8" : topicColor(t)) : "rgba(255,255,255,0.06)"}`, background: topic === t ? `${t === "all" ? "#00ffc8" : topicColor(t)}10` : "transparent", color: topic === t ? (t === "all" ? "#00ffc8" : topicColor(t)) : "rgba(255,255,255,0.3)", fontSize: 10, cursor: "pointer", letterSpacing: 1, textTransform: "uppercase", transition: "all 0.15s" }}>
                {t}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {["latest", "popular"].map(s => (
              <button key={s} onClick={() => setSort(s)} className="mono" style={{ padding: "5px 12px", borderRadius: 2, border: `1px solid ${sort === s ? "rgba(0,255,200,0.3)" : "rgba(255,255,255,0.06)"}`, background: sort === s ? "rgba(0,255,200,0.05)" : "transparent", color: sort === s ? "#00ffc8" : "rgba(255,255,255,0.3)", fontSize: 10, cursor: "pointer", letterSpacing: 1, textTransform: "uppercase" }}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </NC>

      {/* posts list */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 40 }}>
          <div style={{ width: 30, height: 30, border: "2px solid rgba(0,255,200,0.15)", borderTopColor: "#00ffc8", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto" }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : posts.length === 0 ? (
        <NC style={{ textAlign: "center", padding: 48 }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>💬</p>
          <p className="mono" style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", letterSpacing: 1, marginBottom: 20 }}>NO POSTS YET. BE THE FIRST TO ASK!</p>
          <button onClick={() => setView("create")} className="btn-neon" style={{ padding: "10px 24px", borderRadius: 4, fontSize: 12, letterSpacing: 1.5 }}>
            CREATE FIRST POST →
          </button>
        </NC>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {posts.map(post => (
            <div key={post._id} onClick={() => openPost(post._id)} style={{
              padding: "18px 20px",
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.05)",
              borderRadius: 6,
              cursor: "pointer",
              transition: "all 0.2s",
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.borderColor = "rgba(0,255,200,0.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.02)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)"; }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <span className="mono" style={{ fontSize: 9, padding: "2px 8px", borderRadius: 2, background: `${topicColor(post.topic)}10`, color: topicColor(post.topic), border: `1px solid ${topicColor(post.topic)}30`, letterSpacing: 1 }}>
                      {post.topic}
                    </span>
                    {post.isResolved && (
                      <span className="mono" style={{ fontSize: 9, padding: "2px 8px", borderRadius: 2, background: "rgba(0,255,200,0.06)", color: "#00ffc8", border: "1px solid rgba(0,255,200,0.15)", letterSpacing: 1 }}>✓ RESOLVED</span>
                    )}
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", letterSpacing: 0.2, marginBottom: 6, lineHeight: 1.4 }}>{post.title}</h3>
                  <p style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", lineHeight: 1.5, marginBottom: 10 }}>
                    {post.content.substring(0, 120)}{post.content.length > 120 ? "..." : ""}
                  </p>
                  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                    <p className="mono" style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 0.5 }}>BY {post.userName.toUpperCase()}</p>
                    <p className="mono" style={{ fontSize: 10, color: "rgba(255,255,255,0.2)" }}>{timeAgo(post.createdAt)}</p>
                    <p className="mono" style={{ fontSize: 10, color: "rgba(255,255,255,0.2)" }}>{post.views} VIEWS</p>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, marginLeft: 20, flexShrink: 0 }}>
                  <div style={{ textAlign: "center" }}>
                    <p style={{ fontSize: 18, fontWeight: 700, color: "#a78bfa" }}>▲ {post.upvotes}</p>
                    <p className="mono" style={{ fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>VOTES</p>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <p style={{ fontSize: 18, fontWeight: 700, color: "#ffd700" }}>{post.replies?.length || 0}</p>
                    <p className="mono" style={{ fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>REPLIES</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* pagination */}
      {pages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 20 }}>
          {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
            <button key={p} onClick={() => setPage(p)} className="mono" style={{ width: 36, height: 36, borderRadius: 4, border: `1px solid ${page === p ? "rgba(0,255,200,0.3)" : "rgba(255,255,255,0.06)"}`, background: page === p ? "rgba(0,255,200,0.06)" : "transparent", color: page === p ? "#00ffc8" : "rgba(255,255,255,0.3)", fontSize: 12, cursor: "pointer", fontWeight: 700 }}>
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Discussion;
