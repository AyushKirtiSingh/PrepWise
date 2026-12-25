import { useState, useEffect, useRef, useCallback } from "react";
import api from "../utils/api";

const LANG_OPTIONS = [
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python 3" },
  { id: "cpp", label: "C++17" },
];

const TYPE_META = {
  MCQ: { label: "MCQ", cls: "badge-neutral", color: "var(--text-primary)" },
  written: { label: "Written", cls: "badge-neutral", color: "var(--text-primary)" },
  coding: { label: "Coding", cls: "badge-accent", color: "var(--accent-text)" },
};

const getVerdictColor = (verdict) => {
  if (verdict === "Accepted") return "var(--accent-text)";
  if (verdict === "Wrong Answer" || verdict === "Runtime Error") return "var(--danger)";
  if (verdict === "Not Attempted" || verdict === "Not Answered") return "var(--text-muted)";
  return "var(--warning)";
};

const formatTimer = (s) => {
  const safe = Math.max(0, Math.floor(s));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const sec = safe % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  }
  return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
};

const formatCountdown = (unlockIso, nowMs) => {
  const diffMs = Date.parse(unlockIso) - nowMs;
  if (diffMs <= 0) return null;
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m ${secs}s`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  return `${mins}m ${secs}s`;
};

const formatUnlockDate = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });

const MockTest = () => {
  const [phase, setPhase] = useState("schedule"); // "schedule" | "active" | "result"
  const [schedule, setSchedule] = useState([]);
  const [activeTrack, setActiveTrack] = useState(null);
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [nowMs, setNowMs] = useState(Date.now());
  const [serverOffsetMs, setServerOffsetMs] = useState(0);

  const [activeTest, setActiveTest] = useState(null);
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [writtenAnswers, setWrittenAnswers] = useState({});
  const [codeLangs, setCodeLangs] = useState({});
  const [codeDrafts, setCodeDrafts] = useState({});
  const [runResults, setRunResults] = useState({});
  const [runningQId, setRunningQId] = useState(null);
  const [activeTestTabs, setActiveTestTabs] = useState({});
  const [sectionTab, setSectionTab] = useState("all");
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const timerRef = useRef(null);
  const submitGuardRef = useRef(false);
  const stateRef = useRef({});

  useEffect(() => {
    stateRef.current = {
      activeTest,
      mcqAnswers,
      writtenAnswers,
      codeLangs,
      codeDrafts,
      timeLeft,
    };
  }, [activeTest, mcqAnswers, writtenAnswers, codeLangs, codeDrafts, timeLeft]);

  const fetchData = useCallback(async () => {
    try {
      const [schedRes, histRes] = await Promise.all([
        api.get("/mocktest/schedule"),
        api.get("/mocktest"),
      ]);
      setSchedule(schedRes.data.tests || []);
      setActiveTrack(schedRes.data.activeTrack || null);
      setSummary(schedRes.data.summary || null);
      setHistory(histRes.data.tests || []);
      if (schedRes.data.serverTime) {
        setServerOffsetMs(Date.parse(schedRes.data.serverTime) - Date.now());
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load mock test schedule.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const tick = setInterval(() => {
      setNowMs(Date.now() + serverOffsetMs);
    }, 1000);
    return () => clearInterval(tick);
  }, [serverOffsetMs]);

  useEffect(() => {
    const justUnlocked = schedule.some(
      (t) => t.locked && Date.parse(t.unlockAt) <= nowMs
    );
    if (justUnlocked) {
      fetchData();
    }
  }, [nowMs, schedule, fetchData]);

  const handleSubmit = useCallback(async () => {
    if (submitGuardRef.current) return;
    const {
      activeTest: curTest,
      mcqAnswers: curMcq,
      writtenAnswers: curWritten,
      codeLangs: curLangs,
      codeDrafts: curDrafts,
      timeLeft: curLeft,
    } = stateRef.current;

    if (!curTest) return;

    submitGuardRef.current = true;
    clearInterval(timerRef.current);
    setSubmitting(true);
    setErrorMsg("");

    const timeTaken = Math.max(1, curTest.duration - curLeft);

    const answersPayload = curTest.questions.map((q) => {
      if (q.type === "written") {
        return {
          questionId: q.id,
          writtenAnswer: curWritten[q.id] || "",
        };
      }
      if (q.type === "coding") {
        const lang = curLangs[q.id] || "javascript";
        const code = curDrafts[q.id]?.[lang] ?? q.starterCode?.[lang] ?? "";
        return {
          questionId: q.id,
          language: lang,
          code,
        };
      }
      return {
        questionId: q.id,
        userAnswerIndex: curMcq[q.id] !== undefined ? curMcq[q.id] : -1,
      };
    });

    try {
      const res = await api.post("/mocktest/submit", {
        testId: curTest.id,
        answers: answersPayload,
        timeTaken,
      });
      setResult(res.data.result);
      setPhase("result");
      fetchData();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to submit mock test.");
    }
    setSubmitting(false);
    submitGuardRef.current = false;
  }, [fetchData]);

  useEffect(() => {
    if (phase === "active") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [phase, handleSubmit]);

  const startTest = async (testMeta) => {
    if (testMeta.locked) return;
    setErrorMsg("");
    try {
      const res = await api.get(`/mocktest/schedule/${testMeta.id}`);
      const data = res.data;

      const initLangs = {};
      const initDrafts = {};
      (data.questions || []).forEach((q) => {
        if (q.type === "coding") {
          initLangs[q.id] = "javascript";
          initDrafts[q.id] = { ...(q.starterCode || {}) };
        }
      });

      setActiveTest(data);
      setMcqAnswers({});
      setWrittenAnswers({});
      setCodeLangs(initLangs);
      setCodeDrafts(initDrafts);
      setRunResults({});
      setActiveTestTabs({});
      setSectionTab("all");
      setTimeLeft(data.duration);
      setResult(null);
      submitGuardRef.current = false;
      setPhase("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "This mock test is currently locked.");
      fetchData();
    }
  };

  const handleRunSample = async (q) => {
    if (!activeTest || runningQId) return;
    const lang = codeLangs[q.id] || "javascript";
    const code = codeDrafts[q.id]?.[lang] ?? q.starterCode?.[lang] ?? "";
    setRunningQId(q.id);
    setActiveTestTabs((prev) => ({ ...prev, [q.id]: 0 }));
    try {
      const res = await api.post("/mocktest/run", {
        testId: activeTest.id,
        questionId: q.id,
        language: lang,
        code,
      });
      setRunResults((prev) => ({ ...prev, [q.id]: res.data }));
    } catch (err) {
      setRunResults((prev) => ({
        ...prev,
        [q.id]: {
          verdict: "Runtime Error",
          error: err.response?.data?.message || "Failed to execute code.",
          testResults: [],
        },
      }));
    }
    setRunningQId(null);
  };

  const isQuestionAttempted = (q) => {
    if (q.type === "MCQ") return mcqAnswers[q.id] !== undefined;
    if (q.type === "written") return Boolean((writtenAnswers[q.id] || "").trim());
    if (q.type === "coding") {
      const lang = codeLangs[q.id] || "javascript";
      const cur = (codeDrafts[q.id]?.[lang] || "").trim();
      const starter = (q.starterCode?.[lang] || "").trim();
      return Boolean(runResults[q.id]) || (cur.length > 0 && cur !== starter);
    }
    return false;
  };

  const handleCodeKeyDown = (e, qId, lang) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.target;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const indent = lang === "python" ? "    " : "  ";
      const cur = codeDrafts[qId]?.[lang] || "";
      const nextVal = `${cur.slice(0, start)}${indent}${cur.slice(end)}`;
      setCodeDrafts((prev) => ({
        ...prev,
        [qId]: { ...(prev[qId] || {}), [lang]: nextVal },
      }));
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + indent.length;
      });
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 32, height: 32, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading weekly mock tests...</p>
        </div>
      </div>
    );
  }

  // ─── ACTIVE MIXED EXAM VIEW ───────────────────────────
  if (phase === "active" && activeTest) {
    const questions = activeTest.questions || [];
    const attemptedCount = questions.filter(isQuestionAttempted).length;
    const total = questions.length;
    const timePct = (timeLeft / activeTest.duration) * 100;
    const timerColor = timePct > 40 ? "var(--accent-text)" : timePct > 15 ? "var(--warning)" : "var(--danger)";

    const visibleQuestions = sectionTab === "all"
      ? questions
      : questions.filter((q) => q.type === sectionTab);

    return (
      <div className="page-enter" style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 24px 64px" }}>
        {/* Sticky exam bar */}
        <div style={{ position: "sticky", top: 66, zIndex: 50, marginBottom: 18 }}>
          <div className="saas-card" style={{ padding: "14px 20px", boxShadow: "var(--shadow-elevated)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
              <div>
                <p style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>
                  Week {activeTest.week} · {activeTest.company}
                  {activeTest.soloPractice ? " · Solo Practice" : ""}
                </p>
                <p className="tabular" style={{ fontSize: 18, fontWeight: 700 }}>
                  {attemptedCount}/{total} attempted
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ padding: "6px 14px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-surface-2)", minWidth: 100, textAlign: "center" }}>
                  <span className="tabular mono" style={{ fontSize: 16, fontWeight: 700, color: timerColor }}>
                    {formatTimer(timeLeft)}
                  </span>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="btn-primary"
                  style={{ padding: "8px 18px" }}
                >
                  {submitting ? "Grading..." : "Submit Test"}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[
                  { id: "all", label: `All (${questions.length})` },
                  { id: "MCQ", label: `MCQs (${questions.filter((q) => q.type === "MCQ").length})` },
                  { id: "written", label: `Written (${questions.filter((q) => q.type === "written").length})` },
                  { id: "coding", label: `Coding (${questions.filter((q) => q.type === "coding").length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setSectionTab(tab.id)}
                    style={{
                      padding: "5px 11px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: sectionTab === tab.id ? 600 : 500,
                      cursor: "pointer",
                      border: `1px solid ${sectionTab === tab.id ? "var(--accent-border)" : "var(--border)"}`,
                      background: sectionTab === tab.id ? "var(--accent-soft)" : "var(--bg-surface-2)",
                      color: sectionTab === tab.id ? "var(--accent-text)" : "var(--text-secondary)",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {questions.map((q, idx) => {
                  const done = isQuestionAttempted(q);
                  return (
                    <div
                      key={q.id}
                      title={`Q${idx + 1} (${q.type})`}
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: done ? "var(--accent)" : "var(--border-strong)",
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="progress-track" style={{ marginTop: 10 }}>
              <div className="progress-fill" style={{ width: `${timePct}%`, background: timerColor }} />
            </div>
          </div>
        </div>

        {errorMsg && (
          <div style={{ background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: 8, padding: "10px 14px", marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: "var(--danger)" }}>{errorMsg}</p>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {visibleQuestions.map((q) => {
            const globalIdx = questions.findIndex((x) => x.id === q.id);
            const tMeta = TYPE_META[q.type] || TYPE_META.MCQ;

            if (q.type === "coding") {
              const lang = codeLangs[q.id] || "javascript";
              const curCode = codeDrafts[q.id]?.[lang] ?? q.starterCode?.[lang] ?? "";
              const lineCount = Math.max(10, curCode.split("\n").length);
              const runRes = runResults[q.id];
              const activeTab = activeTestTabs[q.id] || 0;

              return (
                <div key={q.id} className="saas-card" style={{ padding: 22 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{ fontSize: 12, color: "var(--accent-text)", fontWeight: 700 }}>Q{globalIdx + 1}</span>
                      <span className={tMeta.cls} style={{ fontSize: 11, padding: "2px 8px" }}>{tMeta.label}</span>
                      <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>{q.topic}</span>
                      <span className={q.difficulty === "hard" ? "badge-danger" : q.difficulty === "medium" ? "badge-warning" : "badge-accent"} style={{ fontSize: 11, padding: "2px 8px" }}>
                        {q.difficulty}
                      </span>
                    </div>
                    {q.source && <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{q.source}</span>}
                  </div>

                  <h3 style={{ fontSize: 19, fontWeight: 700, marginBottom: 8 }}>{q.question}</h3>
                  <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6, whiteSpace: "pre-line", marginBottom: 14 }}>
                    {q.description}
                  </p>

                  {q.examples?.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10, marginBottom: 14 }}>
                      {q.examples.map((ex, i) => (
                        <div key={i} style={{ background: "var(--bg-surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 12px" }}>
                          <p className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 3 }}>
                            <span style={{ color: "var(--text-muted)" }}>Input: </span>{ex.input}
                          </p>
                          <p className="mono" style={{ fontSize: 12, color: "var(--accent-text)" }}>
                            <span style={{ color: "var(--text-muted)" }}>Output: </span>{ex.output}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Embedded compiler */}
                  <div style={{ border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden", marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, padding: "9px 12px", background: "var(--bg-surface-2)", borderBottom: "1px solid var(--border)" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {LANG_OPTIONS.map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => setCodeLangs((prev) => ({ ...prev, [q.id]: l.id }))}
                            style={{
                              padding: "4px 10px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: lang === l.id ? 600 : 500,
                              cursor: "pointer",
                              border: `1px solid ${lang === l.id ? "var(--accent-border)" : "var(--border)"}`,
                              background: lang === l.id ? "var(--accent-soft)" : "var(--bg-surface)",
                              color: lang === l.id ? "var(--accent-text)" : "var(--text-secondary)",
                            }}
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          onClick={() =>
                            setCodeDrafts((prev) => ({
                              ...prev,
                              [q.id]: { ...(prev[q.id] || {}), [lang]: q.starterCode?.[lang] || "" },
                            }))
                          }
                          className="btn-secondary"
                          style={{ padding: "4px 10px", fontSize: 11 }}
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRunSample(q)}
                          disabled={runningQId === q.id}
                          className="btn-primary"
                          style={{ padding: "5px 12px", fontSize: 12 }}
                        >
                          {runningQId === q.id ? "Running..." : "Run Sample Tests"}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: "flex", background: "var(--code-bg)", maxHeight: 340, overflow: "auto" }}>
                      <div className="mono" style={{ padding: "12px 8px 12px 10px", color: "var(--text-muted)", fontSize: 12, lineHeight: "20px", textAlign: "right", userSelect: "none", borderRight: "1px solid var(--border)", minWidth: 34 }}>
                        {Array.from({ length: lineCount }, (_, idx) => <div key={idx}>{idx + 1}</div>)}
                      </div>
                      <textarea
                        value={curCode}
                        onChange={(e) =>
                          setCodeDrafts((prev) => ({
                            ...prev,
                            [q.id]: { ...(prev[q.id] || {}), [lang]: e.target.value },
                          }))
                        }
                        onKeyDown={(e) => handleCodeKeyDown(e, q.id, lang)}
                        spellCheck={false}
                        className="mono"
                        style={{ flex: 1, background: "transparent", color: "var(--text-primary)", border: "none", outline: "none", resize: "vertical", padding: "12px 14px", fontSize: 12.5, lineHeight: "20px", minHeight: 210, whiteSpace: "pre" }}
                      />
                    </div>
                  </div>

                  <p className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: runRes ? 10 : 0 }}>
                    Function: <span style={{ color: "var(--accent-text)" }}>{q.functionName}</span> · {q.totalTestCount} total tests (hidden tests graded on submit)
                  </p>

                  {runRes && (
                    <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: getVerdictColor(runRes.verdict) }}>
                          Sample: {runRes.verdict}
                          {runRes.totalTests > 0 ? ` (${runRes.passedTests}/${runRes.totalTests} passed)` : ""}
                        </span>
                        {typeof runRes.runtimeMs === "number" && (
                          <span className="tabular" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            {runRes.runtimeMs}ms
                          </span>
                        )}
                      </div>

                      {runRes.error && (
                        <pre className="mono" style={{ fontSize: 12, color: "var(--danger)", whiteSpace: "pre-wrap", marginBottom: 8 }}>
                          {runRes.error}
                        </pre>
                      )}

                      {runRes.testResults?.length > 0 && (
                        <>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                            {runRes.testResults.map((tc, tIdx) => (
                              <button
                                key={tc.index}
                                type="button"
                                onClick={() => setActiveTestTabs((prev) => ({ ...prev, [q.id]: tIdx }))}
                                style={{
                                  padding: "3px 10px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 500,
                                  cursor: "pointer",
                                  border: `1px solid ${activeTab === tIdx ? (tc.passed ? "var(--accent-border)" : "var(--danger-border)") : "var(--border)"}`,
                                  background: tc.passed ? "var(--accent-soft)" : "var(--danger-soft)",
                                  color: tc.passed ? "var(--accent-text)" : "var(--danger)",
                                }}
                              >
                                {tc.passed ? "✓" : "✗"} Case {tc.index}
                              </button>
                            ))}
                          </div>
                          {(() => {
                            const tc = runRes.testResults[activeTab] || runRes.testResults[0];
                            if (!tc) return null;
                            return (
                              <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                                <div>Input: {tc.input}</div>
                                <div style={{ color: "var(--accent-text)" }}>Expected: {tc.expected}</div>
                                <div style={{ color: tc.passed ? "var(--accent-text)" : "var(--danger)" }}>Output: {tc.actual}</div>
                              </div>
                            );
                          })()}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            if (q.type === "written") {
              const text = writtenAnswers[q.id] || "";
              const words = text.trim().split(/\s+/).filter(Boolean).length;
              return (
                <div key={q.id} className="saas-card" style={{ padding: 22 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
                    <span style={{ fontSize: 12, color: "var(--accent-text)", fontWeight: 700 }}>Q{globalIdx + 1}</span>
                    <span className={tMeta.cls} style={{ fontSize: 11, padding: "2px 8px" }}>{tMeta.label}</span>
                    <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>{q.topic}</span>
                    <span className={q.difficulty === "hard" ? "badge-danger" : q.difficulty === "medium" ? "badge-warning" : "badge-accent"} style={{ fontSize: 11, padding: "2px 8px" }}>
                      {q.difficulty}
                    </span>
                  </div>

                  <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{q.question}</p>
                  {q.description && (
                    <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>{q.description}</p>
                  )}

                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span className="section-label">Your Response</span>
                    <span style={{ fontSize: 12, color: words >= (q.minWords || 10) ? "var(--accent-text)" : "var(--text-muted)" }}>
                      {words} / {q.minWords || 10}+ words
                    </span>
                  </div>
                  <textarea
                    className="input-saas"
                    rows={4}
                    value={text}
                    onChange={(e) => setWrittenAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Write your clear, concise technical answer here..."
                    style={{ resize: "vertical", lineHeight: 1.55 }}
                  />
                </div>
              );
            }

            // MCQ
            return (
              <div key={q.id} className="saas-card" style={{ padding: 20 }}>
                <div style={{ display: "flex", gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      border: `1px solid ${mcqAnswers[q.id] !== undefined ? "var(--accent-border)" : "var(--border)"}`,
                      background: mcqAnswers[q.id] !== undefined ? "var(--accent-soft)" : "var(--bg-surface-2)",
                      color: mcqAnswers[q.id] !== undefined ? "var(--accent-text)" : "var(--text-muted)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {globalIdx + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                      <span className={tMeta.cls} style={{ fontSize: 11, padding: "2px 8px" }}>{tMeta.label}</span>
                      <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>{q.topic}</span>
                      <span className={q.difficulty === "hard" ? "badge-danger" : q.difficulty === "medium" ? "badge-warning" : "badge-accent"} style={{ fontSize: 11, padding: "2px 8px" }}>
                        {q.difficulty}
                      </span>
                    </div>

                    <p style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5, marginBottom: 14 }}>
                      {q.question}
                    </p>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 8 }}>
                      {q.options?.map((opt, optIdx) => {
                        const selected = mcqAnswers[q.id] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            style={{
                              background: selected ? "var(--accent-soft)" : "var(--bg-surface-2)",
                              border: `1px solid ${selected ? "var(--accent-border)" : "var(--border)"}`,
                              borderRadius: 8,
                              padding: "11px 14px",
                              textAlign: "left",
                              fontSize: 14,
                              fontWeight: selected ? 600 : 500,
                              color: selected ? "var(--accent-text)" : "var(--text-primary)",
                              cursor: "pointer",
                              display: "flex",
                              gap: 10,
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 6,
                                background: selected ? "var(--accent)" : "var(--bg-surface)",
                                color: selected ? "#ffffff" : "var(--text-muted)",
                                border: selected ? "none" : "1px solid var(--border)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 11,
                                flexShrink: 0,
                                fontWeight: 700,
                              }}
                            >
                              {["A", "B", "C", "D"][optIdx]}
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="btn-primary"
          style={{ width: "100%", marginTop: 24, padding: "14px 20px", fontSize: 15 }}
        >
          {submitting ? "Grading MCQs, Written & Code..." : "Submit Full Mock Test"}
        </button>
      </div>
    );
  }

  // ─── RESULT & MIXED REVIEW VIEW ───────────────────────
  if (phase === "result" && result) {
    return (
      <div className="page-enter" style={{ maxWidth: 980, margin: "0 auto", padding: "32px 24px 60px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
          <div>
            <p className="section-label" style={{ marginBottom: 6 }}>Personal Result</p>
            <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.6, marginBottom: 4 }}>
              Week {result.week} — {result.company}
            </h1>
            <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Completed &amp; logged to Consistency Tracker · Time taken: {formatTimer(result.timeTaken)}
            </p>
          </div>
          <button onClick={() => setPhase("schedule")} className="btn-secondary" style={{ padding: "8px 16px" }}>
            ← Back to Schedule
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 20 }}>
          <div className="saas-card" style={{ padding: 20 }}>
            <p className="section-label" style={{ marginBottom: 8 }}>Score</p>
            <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
              {result.score}
              <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-muted)" }}>/{result.totalQuestions}</span>
            </p>
          </div>
          <div className="saas-card" style={{ padding: 20 }}>
            <p className="section-label" style={{ marginBottom: 8 }}>Accuracy</p>
            <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: result.accuracy >= 70 ? "var(--accent-text)" : result.accuracy >= 50 ? "var(--warning)" : "var(--danger)", lineHeight: 1.1 }}>
              {result.accuracy}%
            </p>
          </div>
          <div className="saas-card" style={{ padding: 20 }}>
            <p className="section-label" style={{ marginBottom: 8 }}>Level</p>
            <p style={{ fontSize: 24, fontWeight: 700, textTransform: "capitalize", lineHeight: 1.2 }}>
              {result.level}
            </p>
          </div>
          <div className="saas-card" style={{ padding: 20 }}>
            <p className="section-label" style={{ marginBottom: 8 }}>Readiness</p>
            <p className="tabular" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>
              {result.readinessScore}%
            </p>
          </div>
        </div>

        {result.typeBreakdown?.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 20 }}>
            {result.typeBreakdown.map((tb) => {
              const meta = TYPE_META[tb.type] || TYPE_META.MCQ;
              const pct = tb.total > 0 ? Math.round((tb.correct / tb.total) * 100) : 0;
              return (
                <div key={tb.type} className="saas-card" style={{ padding: 18 }}>
                  <p className="section-label" style={{ marginBottom: 8 }}>{meta.label} Section</p>
                  <p className="tabular" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>
                    {tb.correct}
                    <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text-muted)" }}>/{tb.total}</span>
                  </p>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 22 }}>
          <div className="saas-card" style={{ padding: 22 }}>
            <p className="section-label" style={{ marginBottom: 16 }}>Topic Breakdown</p>
            {result.topicBreakdown.map((t) => {
              const acc = Math.round((t.correct / t.total) * 100);
              const color = acc >= 70 ? "var(--accent-text)" : acc >= 50 ? "var(--warning)" : "var(--danger)";
              return (
                <div key={t.topic} style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{t.topic}</span>
                    <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color }}>{t.correct}/{t.total} ({acc}%)</span>
                  </div>
                  <div className="progress-track" style={{ marginTop: 4 }}>
                    <div className="progress-fill" style={{ width: `${acc}%`, background: color }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="saas-card" style={{ padding: 22 }}>
            <p className="section-label" style={{ marginBottom: 16 }}>Personal Feedback</p>
            {result.feedback.map((f, i) => (
              <div key={i} style={{ display: "flex", gap: 10, padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: f.includes("Strong") || f.includes("improvement") ? "var(--accent)" : f.includes("Focus") ? "var(--danger)" : "var(--warning)",
                    marginTop: 7,
                    flexShrink: 0,
                  }}
                />
                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>{f}</p>
              </div>
            ))}
          </div>
        </div>

        {result.review?.length > 0 && (
          <div className="saas-card" style={{ padding: 22 }}>
            <p className="section-label" style={{ marginBottom: 16 }}>Full Answer Review</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {result.review.map((item, idx) => {
                const tMeta = TYPE_META[item.type] || TYPE_META.MCQ;
                return (
                  <div
                    key={item.questionId}
                    style={{
                      padding: "14px 16px",
                      borderRadius: 8,
                      background: item.isCorrect ? "var(--accent-soft)" : "var(--danger-soft)",
                      border: `1px solid ${item.isCorrect ? "var(--accent-border)" : "var(--danger-border)"}`,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>Q{idx + 1} · {item.topic}</span>
                        <span className={tMeta.cls} style={{ fontSize: 11, padding: "2px 8px" }}>{tMeta.label}</span>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600, color: getVerdictColor(item.verdict) }}>
                        {item.verdict || (item.isCorrect ? "Accepted" : "Wrong Answer")}
                      </span>
                    </div>

                    <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{item.question}</p>

                    {item.type === "MCQ" && (
                      <>
                        <p style={{ fontSize: 13, color: item.isCorrect ? "var(--accent-text)" : "var(--danger)", marginBottom: 4 }}>
                          Your answer: {item.userAnswerIndex >= 0 ? item.options[item.userAnswerIndex] : "Not answered"}
                        </p>
                        {!item.isCorrect && (
                          <p style={{ fontSize: 13, color: "var(--accent-text)", marginBottom: 4 }}>
                            Correct answer: {item.options[item.correctAnswerIndex]}
                          </p>
                        )}
                      </>
                    )}

                    {item.type === "written" && (
                      <div style={{ marginBottom: 6 }}>
                        <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 6 }}>
                          Your answer: {item.writtenAnswer || "Not answered"}
                        </p>
                        {item.modelAnswer && (
                          <p style={{ fontSize: 13, color: "var(--accent-text)", marginBottom: 4 }}>
                            Model answer: {item.modelAnswer}
                          </p>
                        )}
                      </div>
                    )}

                    {item.type === "coding" && (
                      <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Language: {item.language?.toUpperCase()} · Passed: {item.passedTests}/{item.totalTests} test cases
                        {item.runtimeMs ? ` · ${item.runtimeMs}ms` : ""}
                      </p>
                    )}

                    <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>{item.explanation}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ─── SCHEDULE HUB VIEW ────────────────────────────────
  const avgAccuracy = history.length > 0
    ? Math.round(history.reduce((sum, h) => sum + (h.accuracy || 0), 0) / history.length)
    : 0;

  const filteredTests = schedule.filter((t) => {
    if (filter === "available") return t.status === "available";
    if (filter === "past") return t.status === "past";
    if (filter === "upcoming") return t.status === "upcoming";
    if (filter === "completed") return t.completed;
    return true;
  });

  return (
    <div className="page-enter" style={{ maxWidth: 1160, margin: "0 auto", padding: "32px 24px 64px" }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          {activeTrack && <span className="badge-accent" style={{ padding: "3px 10px" }}>{activeTrack.label}</span>}
          <span className="badge-neutral" style={{ padding: "3px 10px" }}>
            90 min · 15 questions (10 MCQ · 2 Written · 3 Coding) · {summary?.totalTests || 18} weekly sets
          </span>
        </div>
        <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.6 }}>
          Company Mock Tests
        </h1>
      </div>

      {errorMsg && (
        <div style={{ background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: 8, padding: "10px 14px", marginBottom: 16 }}>
          <p style={{ fontSize: 13, color: "var(--danger)" }}>{errorMsg}</p>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 20 }}>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Completed</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
            {summary?.completedCount || 0}
            <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-muted)" }}> / {summary?.totalTests || 0}</span>
          </p>
        </div>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Open Now</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>
            {(summary?.availableCount || 0) + (summary?.pastCount || 0)}
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            {summary?.availableCount || 0} current · {summary?.pastCount || 0} past solo
          </p>
        </div>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Upcoming Locked</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--warning)", lineHeight: 1.1 }}>
            {summary?.upcomingCount || 0}
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            1 new test every Monday
          </p>
        </div>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Avg Accuracy</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>
            {avgAccuracy}%
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            Personal tracking only
          </p>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
        {[
          { id: "all", label: `All (${summary?.totalTests || 0})` },
          { id: "available", label: `Current Week (${summary?.availableCount || 0})` },
          { id: "past", label: `Past · Solo Practice (${summary?.pastCount || 0})` },
          { id: "upcoming", label: `Locked Upcoming (${summary?.upcomingCount || 0})` },
          { id: "completed", label: `Completed (${summary?.completedCount || 0})` },
        ].map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              style={{
                padding: "7px 14px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: active ? 600 : 500,
                cursor: "pointer",
                border: `1px solid ${active ? "var(--accent-border)" : "var(--border)"}`,
                background: active ? "var(--accent-soft)" : "var(--bg-surface)",
                color: active ? "var(--accent-text)" : "var(--text-secondary)",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(330px, 1fr))", gap: 16, marginBottom: 28 }}>
        {filteredTests.map((t) => {
          const countdown = t.locked ? formatCountdown(t.unlockAt, nowMs) : null;
          const bd = t.breakdown || { MCQ: 10, written: 2, coding: 3 };

          return (
            <div
              key={t.id}
              className="saas-card"
              style={{
                padding: 22,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: t.locked ? 0.8 : 1,
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>
                      Week {t.week}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
                      {t.company}
                    </span>
                  </div>

                  {t.completed ? (
                    <span className="badge-accent" style={{ fontSize: 11, padding: "2px 8px" }}>
                      ✓ Completed
                    </span>
                  ) : t.status === "upcoming" ? (
                    <span className="badge-warning" style={{ fontSize: 11, padding: "2px 8px" }}>
                      Locked
                    </span>
                  ) : t.status === "past" ? (
                    <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>
                      Solo Practice
                    </span>
                  ) : (
                    <span className="badge-accent" style={{ fontSize: 11, padding: "2px 8px" }}>
                      This Week
                    </span>
                  )}
                </div>

                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6, lineHeight: 1.3 }}>
                  {t.title}
                </h3>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: 12 }}>
                  {t.description}
                </p>

                <div style={{ display: "flex", gap: 12, fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
                  <span>{t.totalQuestions} questions</span>
                  <span>{Math.round(t.duration / 60)} min</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                  <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>{bd.MCQ} MCQ</span>
                  <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>{bd.written} Written</span>
                  <span className="badge-accent" style={{ fontSize: 11, padding: "2px 8px" }}>{bd.coding} Coding</span>
                </div>

                {t.completed && (
                  <div style={{ padding: "8px 12px", borderRadius: 8, background: "var(--accent-soft)", border: "1px solid var(--accent-border)", marginBottom: 14 }}>
                    <p className="tabular" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)" }}>
                      Best: {t.bestScore}/{t.totalQuestions} ({t.bestAccuracy}%) · Latest: {t.lastAccuracy}%
                    </p>
                  </div>
                )}

                {t.locked && (
                  <div style={{ padding: "10px 12px", borderRadius: 8, background: "var(--warning-soft)", border: "1px solid var(--warning-border)", marginBottom: 14 }}>
                    <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 3 }}>
                      Unlocks: {formatUnlockDate(t.unlockAt)}
                    </p>
                    <p className="tabular" style={{ fontSize: 13, fontWeight: 700, color: "var(--warning)" }}>
                      {countdown ? `Opens in ${countdown}` : "Unlocking..."}
                    </p>
                  </div>
                )}
              </div>

              {t.locked ? (
                <button
                  disabled
                  className="btn-secondary"
                  style={{ width: "100%", padding: "10px 14px", fontSize: 12 }}
                >
                  Locked until schedule
                </button>
              ) : (
                <button
                  onClick={() => startTest(t)}
                  className="btn-primary"
                  style={{ width: "100%", padding: "10px 14px" }}
                >
                  {t.completed ? "Practice Again →" : t.status === "past" ? "Start Solo Practice →" : "Start Test →"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {history.length > 0 && (
        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 14 }}>Personal Attempt History</p>
          <div style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 580 }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>
                {["Mock Test", "Score", "Accuracy", "Level", "Mode"].map((h) => (
                  <p key={h} className="section-label" style={{ fontSize: 11 }}>{h}</p>
                ))}
              </div>
              {history.slice(0, 10).map((h, i) => (
                <div key={h._id || i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", padding: "10px 12px", borderBottom: "1px solid var(--border)", alignItems: "center" }}>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>
                    {h.title || (h.company ? `${h.company} Mock Test` : `Mock Test ${history.length - i}`)}
                  </p>
                  <p className="tabular" style={{ fontSize: 13, color: "var(--text-secondary)" }}>{h.score}/{h.totalQuestions}</p>
                  <p className="tabular" style={{ fontSize: 13, fontWeight: 600, color: h.accuracy >= 70 ? "var(--accent-text)" : h.accuracy >= 50 ? "var(--warning)" : "var(--danger)" }}>{h.accuracy}%</p>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)", textTransform: "capitalize" }}>{h.level}</p>
                  <span className={h.isPastTest ? "badge-neutral" : "badge-accent"} style={{ fontSize: 11, padding: "2px 8px", width: "fit-content" }}>
                    {h.isPastTest ? "Solo Practice" : "Weekly"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MockTest;
