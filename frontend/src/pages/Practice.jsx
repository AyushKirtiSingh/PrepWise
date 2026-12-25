import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../utils/api";

const TYPE_META = {
  MCQ: { label: "MCQ", cls: "badge-neutral" },
  written: { label: "Written", cls: "badge-neutral" },
  coding: { label: "Coding", cls: "badge-accent" },
};

const DIFF_META = {
  easy: { label: "Easy", cls: "badge-accent" },
  medium: { label: "Medium", cls: "badge-warning" },
  hard: { label: "Hard", cls: "badge-danger" },
};

const LANG_OPTIONS = [
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python 3" },
  { id: "cpp", label: "C++17" },
];

const getVerdictColor = (verdict) => {
  if (verdict === "Accepted") return "var(--accent-text)";
  if (verdict === "Wrong Answer" || verdict === "Runtime Error") return "var(--danger)";
  return "var(--warning)";
};

const PAGE_SIZE = 20;

const Practice = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState("browse"); // "browse" | "solve" | "all_done"
  const [curriculum, setCurriculum] = useState(null);
  const [records, setRecords] = useState(null);
  const [topicAnalysis, setTopicAnalysis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [sectionFilter, setSectionFilter] = useState(searchParams.get("topic") || "all");
  const [typeFilter, setTypeFilter] = useState(searchParams.get("type") || "all");
  const [difficultyFilter, setDifficultyFilter] = useState(searchParams.get("difficulty") || "all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCounts, setVisibleCounts] = useState({});

  const [activeQuestion, setActiveQuestion] = useState(null);
  const [nextUnsolvedId, setNextUnsolvedId] = useState(null);
  const [questionLoading, setQuestionLoading] = useState(false);
  const [sessionQueue, setSessionQueue] = useState([]);
  const [startTime, setStartTime] = useState(null);
  const [notice, setNotice] = useState("");

  const [selectedOption, setSelectedOption] = useState(null);
  const [writtenText, setWrittenText] = useState("");

  const [language, setLanguage] = useState("javascript");
  const [codeDrafts, setCodeDrafts] = useState({});
  const [runResult, setRunResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [activeTestTab, setActiveTestTab] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const overviewReqRef = useRef(0);

  const fetchOverview = useCallback(async () => {
    const reqId = ++overviewReqRef.current;
    try {
      const noCache = { headers: { "Cache-Control": "no-cache" } };
      const [curRes, recRes, topRes] = await Promise.all([
        api.get("/practice/curriculum", noCache),
        api.get("/practice", noCache),
        api.get("/practice/topics", noCache),
      ]);
      if (reqId !== overviewReqRef.current) return;
      setCurriculum(curRes.data);
      setRecords(recRes.data);
      setTopicAnalysis(topRes.data.topicAnalysis || []);
      setNextUnsolvedId(curRes.data.nextUnsolvedId || null);
      setLoadError("");
    } catch (e) {
      console.log(e);
      setLoadError(
        e.response?.data?.message ||
          (e.response?.status === 404
            ? "Practice API endpoint not found. Make sure the latest PrepWise backend is deployed."
            : "Failed to load Practice Arena data.")
      );
    }
    if (reqId === overviewReqRef.current) {
      setLoading(false);
    }
  }, []);

  const applySubmitProgress = useCallback((data, questionId) => {
    if (!data) return;
    if (data.nextUnsolvedId !== undefined) {
      setNextUnsolvedId(data.nextUnsolvedId || null);
    }

    const solvedNow = Boolean(data.solved);
    const nextStatus = data.questionStatus?.status || data.status || (solvedNow ? "solved" : "attempted");
    const nextVerdict = data.questionStatus?.lastVerdict || data.verdict || null;

    setActiveQuestion((prev) => {
      if (!prev || prev.id !== questionId) return prev;
      return {
        ...prev,
        solved: solvedNow,
        status: nextStatus,
        attempts: data.questionStatus?.attempts ?? (prev.attempts || 0) + 1,
        lastVerdict: nextVerdict,
      };
    });

    if (solvedNow) {
      setSessionQueue((prev) => prev.filter((id) => id !== questionId));
    }

    if (data.summary) {
      setCurriculum((prev) => {
        if (!prev) return prev;
        const updatedSections = (prev.sections || []).map((sec) => {
          const hasQuestion = sec.questions?.some((q) => q.id === questionId);
          if (!hasQuestion) return sec;
          const nextQuestions = sec.questions.map((q) =>
            q.id === questionId
              ? {
                  ...q,
                  solved: solvedNow,
                  status: nextStatus,
                  attempts: data.questionStatus?.attempts ?? (q.attempts || 0) + 1,
                  lastVerdict: nextVerdict,
                }
              : q
          );
          const secSolved =
            data.sectionProgress?.id === sec.id
              ? data.sectionProgress.solved
              : nextQuestions.filter((q) => q.solved).length;
          const secTotal = sec.total ?? nextQuestions.length;
          return {
            ...sec,
            solved: secSolved,
            remaining: secTotal - secSolved,
            completed: secTotal > 0 && secSolved === secTotal,
            questions: nextQuestions,
          };
        });
        return {
          ...prev,
          summary: { ...prev.summary, ...data.summary },
          nextUnsolvedId: data.nextUnsolvedId ?? prev.nextUnsolvedId,
          sections: updatedSections,
        };
      });
    }

    if (data.practiceStats) {
      setRecords((prev) => ({
        ...(prev || {}),
        ...data.practiceStats,
        records: prev?.records || [],
      }));
    }

    if (Array.isArray(data.topicAnalysis)) {
      setTopicAnalysis(data.topicAnalysis);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const resetSolverState = (q) => {
    setSelectedOption(null);
    setWrittenText("");
    setRunResult(null);
    setSubmitResult(null);
    setSubmitError("");
    setActiveTestTab(0);
    setStartTime(Date.now());
    if (q?.type === "coding") {
      const defaultLang = q.lastLanguage && q.starterCode?.[q.lastLanguage] ? q.lastLanguage : "javascript";
      setLanguage(defaultLang);
      const initialDrafts = { ...(q.starterCode || {}) };
      if (q.lastCode && q.lastLanguage && initialDrafts[q.lastLanguage] !== undefined) {
        initialDrafts[q.lastLanguage] = q.lastCode;
      }
      setCodeDrafts(initialDrafts);
    }
  };

  const openQuestion = async (questionId, keepQueue = true) => {
    if (!questionId) return;
    setQuestionLoading(true);
    setNotice("");
    try {
      const res = await api.get(`/practice/question/${questionId}`);
      const q = res.data.question;
      setActiveQuestion(q);
      setNextUnsolvedId(res.data.nextUnsolvedId || null);
      if (!keepQueue) setSessionQueue([]);
      resetSolverState(q);
      setMode("solve");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      console.log(e);
      setNotice("Could not load question. Please try again.");
    }
    setQuestionLoading(false);
  };

  const startPracticeUnsolved = async (opts = {}) => {
    const topic = opts.topic ?? sectionFilter;
    const type = opts.type ?? typeFilter;
    const difficulty = opts.difficulty ?? difficultyFilter;
    const includeSolved = Boolean(opts.includeSolved);

    setQuestionLoading(true);
    setNotice("");
    try {
      const params = new URLSearchParams();
      if (topic && topic !== "all") params.set("topic", topic);
      if (type && type !== "all") params.set("type", type);
      if (difficulty && difficulty !== "all") params.set("difficulty", difficulty);
      if (includeSolved) params.set("includeSolved", "true");

      const res = await api.get(`/practice/questions?${params.toString()}`);
      const list = res.data.questions || [];

      if (res.data.allSolved && !includeSolved) {
        setNextUnsolvedId(res.data.nextUnsolvedId || null);
        setActiveQuestion(null);
        setSessionQueue([]);
        setMode("all_done");
        setQuestionLoading(false);
        return;
      }

      if (list.length === 0) {
        setNotice("No questions match the selected filters.");
        setQuestionLoading(false);
        return;
      }

      setSessionQueue(list.map((item) => item.id));
      const first = list[0];
      setActiveQuestion(first);
      setNextUnsolvedId(list[1]?.id || res.data.nextUnsolvedId || null);
      resetSolverState(first);
      setMode("solve");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      console.log(e);
      setNotice("Failed to start practice session.");
    }
    setQuestionLoading(false);
  };

  const goToNextUnsolved = async () => {
    const nextFromQueue = sessionQueue.find((id) => id !== activeQuestion?.id);
    const targetId = submitResult?.nextUnsolvedId || nextFromQueue || nextUnsolvedId;
    if (!targetId) {
      await fetchOverview();
      setMode("all_done");
      return;
    }
    setSessionQueue((prev) => prev.filter((id) => id !== activeQuestion?.id));
    await openQuestion(targetId, true);
  };

  const handleSubmitMCQ = async (optionIdx) => {
    if (selectedOption !== null || submitting || !activeQuestion) return;
    setSelectedOption(optionIdx);
    setSubmitting(true);
    setSubmitError("");
    const timeTaken = Math.max(1, Math.round((Date.now() - (startTime || Date.now())) / 1000));
    try {
      const res = await api.post("/practice/submit", {
        questionId: activeQuestion.id,
        userAnswerIndex: optionIdx,
        timeTaken,
      });
      setSubmitResult(res.data);
      applySubmitProgress(res.data, activeQuestion.id);
      await fetchOverview();
    } catch (e) {
      setSelectedOption(null);
      setSubmitError(e.response?.data?.message || "Submission failed. Please try again.");
    }
    setSubmitting(false);
  };

  const handleSubmitWritten = async () => {
    if (submitting || !activeQuestion || !writtenText.trim()) return;
    setSubmitting(true);
    setSubmitError("");
    const timeTaken = Math.max(1, Math.round((Date.now() - (startTime || Date.now())) / 1000));
    try {
      const res = await api.post("/practice/submit", {
        questionId: activeQuestion.id,
        writtenAnswer: writtenText,
        timeTaken,
      });
      setSubmitResult(res.data);
      applySubmitProgress(res.data, activeQuestion.id);
      await fetchOverview();
    } catch (e) {
      setSubmitError(e.response?.data?.message || "Submission failed. Please try again.");
    }
    setSubmitting(false);
  };

  const handleRunSample = async () => {
    if (running || !activeQuestion) return;
    setRunning(true);
    setSubmitResult(null);
    setActiveTestTab(0);
    try {
      const code = codeDrafts[language] ?? activeQuestion.starterCode?.[language] ?? "";
      const res = await api.post("/practice/run", {
        questionId: activeQuestion.id,
        language,
        code,
      });
      setRunResult(res.data);
    } catch (e) {
      setRunResult({
        verdict: "Runtime Error",
        error: e.response?.data?.message || "Failed to execute code.",
        testResults: [],
      });
    }
    setRunning(false);
  };

  const handleSubmitCode = async () => {
    if (submitting || !activeQuestion) return;
    setSubmitting(true);
    setRunResult(null);
    setActiveTestTab(0);
    const timeTaken = Math.max(1, Math.round((Date.now() - (startTime || Date.now())) / 1000));
    try {
      const code = codeDrafts[language] ?? activeQuestion.starterCode?.[language] ?? "";
      const res = await api.post("/practice/submit", {
        questionId: activeQuestion.id,
        language,
        code,
        timeTaken,
      });
      setSubmitResult(res.data);
      applySubmitProgress(res.data, activeQuestion.id);
      await fetchOverview();
    } catch (e) {
      setSubmitResult({
        verdict: "Runtime Error",
        isCorrect: false,
        explanation: e.response?.data?.message || "Submission failed.",
        testResults: [],
      });
    }
    setSubmitting(false);
  };

  const handleCodeKeyDown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.target;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const indent = language === "python" ? "    " : "  ";
      const val = codeDrafts[language] || "";
      const nextVal = `${val.slice(0, start)}${indent}${val.slice(end)}`;
      setCodeDrafts((prev) => ({ ...prev, [language]: nextVal }));
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + indent.length;
      });
    }
  };

  const statusScoreColor = (s) =>
    s === "strong" ? "var(--accent-text)" : s === "average" ? "var(--warning)" : "var(--danger)";

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 32, height: 32, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading Practice Arena...</p>
        </div>
      </div>
    );
  }

  // ─── ALL SOLVED VIEW ──────────────────────────────────
  if (mode === "all_done") {
    return (
      <div className="page-enter" style={{ maxWidth: 640, margin: "0 auto", padding: "60px 24px" }}>
        <div className="saas-card" style={{ textAlign: "center", padding: "44px 32px" }}>
          <p className="section-label" style={{ marginBottom: 10 }}>Set Completed</p>
          <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5, marginBottom: 10 }}>
            All matching questions solved
          </h2>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 24 }}>
            You completed every matching question without repeating already-solved items. Jump to the next unsolved question or review solved items anytime.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            {nextUnsolvedId && (
              <button onClick={() => openQuestion(nextUnsolvedId, false)} className="btn-primary" style={{ padding: "10px 20px" }}>
                Next Unsolved →
              </button>
            )}
            <button onClick={() => startPracticeUnsolved({ includeSolved: true })} className="btn-secondary" style={{ padding: "10px 18px" }}>
              Review Solved
            </button>
            <button onClick={() => { setMode("browse"); fetchOverview(); }} className="btn-secondary" style={{ padding: "10px 18px" }}>
              ← Back to Arena
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── ACTIVE SOLVER VIEW ───────────────────────────────
  if (mode === "solve" && activeQuestion) {
    const q = activeQuestion;
    const tMeta = TYPE_META[q.type] || TYPE_META.MCQ;
    const dMeta = DIFF_META[q.difficulty] || DIFF_META.medium;
    const activeCodeResult = submitResult?.type === "coding" ? submitResult : runResult;
    const currentCode = codeDrafts[language] ?? q.starterCode?.[language] ?? "";
    const lineCount = Math.max(12, currentCode.split("\n").length);
    const writtenWordCount = writtenText.trim().split(/\s+/).filter(Boolean).length;

    return (
      <div className="page-enter" style={{ maxWidth: q.type === "coding" ? 1320 : 860, margin: "0 auto", padding: "24px 24px 60px" }}>
        {/* Top bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button
              onClick={() => { setMode("browse"); fetchOverview(); }}
              className="btn-secondary"
              style={{ padding: "7px 14px", fontSize: 12 }}
            >
              ← Arena
            </button>
            <span style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>
              {q.track} · {q.topic}
            </span>
            {q.solved && (
              <span className="badge-accent" style={{ fontSize: 11, padding: "3px 10px" }}>
                ✓ Solved
              </span>
            )}
          </div>

          {(nextUnsolvedId || submitResult?.nextUnsolvedId) && (
            <button
              onClick={goToNextUnsolved}
              disabled={questionLoading}
              className="btn-primary"
              style={{ padding: "7px 16px", fontSize: 12 }}
            >
              Next Unsolved →
            </button>
          )}
        </div>

        {/* CODING SOLVER */}
        {q.type === "coding" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16, alignItems: "start" }}>
            <div className="saas-card" style={{ padding: 24 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
                <span className={tMeta.cls} style={{ fontSize: 11, padding: "2px 9px" }}>{tMeta.label}</span>
                <span className={dMeta.cls} style={{ fontSize: 11, padding: "2px 9px" }}>{dMeta.label}</span>
                <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 9px" }}>{q.source}</span>
                {q.sourceUrl && (
                  <a href={q.sourceUrl} target="_blank" rel="noreferrer" style={{ marginLeft: "auto", fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
                    Source ↗
                  </a>
                )}
              </div>

              <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 10, lineHeight: 1.3 }}>{q.question}</h2>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.65, whiteSpace: "pre-line", marginBottom: 20 }}>
                {q.description}
              </p>

              <div style={{ marginBottom: 18 }}>
                <p className="section-label" style={{ marginBottom: 10 }}>Examples</p>
                {q.examples?.map((ex, idx) => (
                  <div key={idx} style={{ background: "var(--bg-surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
                    <p className="mono" style={{ fontSize: 12, color: "var(--text-primary)", marginBottom: 4 }}>
                      <span style={{ color: "var(--text-muted)" }}>Input: </span>{ex.input}
                    </p>
                    <p className="mono" style={{ fontSize: 12, color: "var(--accent-text)", marginBottom: ex.explanation ? 4 : 0 }}>
                      <span style={{ color: "var(--text-muted)" }}>Output: </span>{ex.output}
                    </p>
                    {ex.explanation && (
                      <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{ex.explanation}</p>
                    )}
                  </div>
                ))}
              </div>

              {q.constraints?.length > 0 && (
                <div>
                  <p className="section-label" style={{ marginBottom: 8 }}>Constraints</p>
                  <ul className="mono" style={{ paddingLeft: 18, color: "var(--text-secondary)", lineHeight: 1.8 }}>
                    {q.constraints.map((c, idx) => (
                      <li key={idx} style={{ fontSize: 12 }}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 18 }}>
                Function: <span style={{ color: "var(--accent-text)" }}>{q.functionName}</span> · {q.totalTestCount} test cases
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="saas-card" style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, padding: "10px 14px", borderBottom: "1px solid var(--border)", background: "var(--bg-surface-2)" }}>
                  <div style={{ display: "flex", gap: 6 }}>
                    {LANG_OPTIONS.map((lang) => (
                      <button
                        key={lang.id}
                        onClick={() => setLanguage(lang.id)}
                        style={{
                          padding: "5px 12px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: language === lang.id ? 600 : 500,
                          cursor: "pointer",
                          border: `1px solid ${language === lang.id ? "var(--accent-border)" : "var(--border)"}`,
                          background: language === lang.id ? "var(--accent-soft)" : "var(--bg-surface)",
                          color: language === lang.id ? "var(--accent-text)" : "var(--text-secondary)",
                        }}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCodeDrafts((prev) => ({ ...prev, [language]: q.starterCode?.[language] || "" }))}
                    className="btn-secondary"
                    style={{ padding: "5px 10px", fontSize: 11 }}
                  >
                    Reset
                  </button>
                </div>

                <div style={{ display: "flex", background: "var(--code-bg)", minHeight: 310, maxHeight: 440, overflow: "auto" }}>
                  <div className="mono" style={{ padding: "14px 10px 14px 12px", color: "var(--text-muted)", fontSize: 12, lineHeight: "21px", textAlign: "right", userSelect: "none", borderRight: "1px solid var(--border)", minWidth: 38 }}>
                    {Array.from({ length: lineCount }, (_, i) => <div key={i}>{i + 1}</div>)}
                  </div>
                  <textarea
                    value={currentCode}
                    onChange={(e) => setCodeDrafts((prev) => ({ ...prev, [language]: e.target.value }))}
                    onKeyDown={handleCodeKeyDown}
                    spellCheck={false}
                    className="mono"
                    style={{ flex: 1, background: "transparent", color: "var(--text-primary)", border: "none", outline: "none", resize: "vertical", padding: "14px 16px", fontSize: 13, lineHeight: "21px", minHeight: 310, tabSize: language === "python" ? 4 : 2, whiteSpace: "pre" }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, padding: "10px 14px", borderTop: "1px solid var(--border)", background: "var(--bg-surface-2)" }}>
                  <p style={{ fontSize: 11, color: "var(--text-muted)" }}>Tab to indent · 2.5s time limit</p>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={handleRunSample}
                      disabled={running || submitting}
                      className="btn-secondary"
                      style={{ padding: "8px 16px", fontSize: 12 }}
                    >
                      {running ? "Running..." : "Run Sample"}
                    </button>
                    <button onClick={handleSubmitCode} disabled={running || submitting} className="btn-primary" style={{ padding: "8px 18px", fontSize: 12 }}>
                      {submitting ? "Judging..." : "Submit Solution"}
                    </button>
                  </div>
                </div>
              </div>

              {activeCodeResult && (
                <div className="saas-card" style={{ padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontSize: 18, fontWeight: 700, color: getVerdictColor(activeCodeResult.verdict) }}>
                        {activeCodeResult.verdict}
                      </span>
                      {typeof activeCodeResult.totalTests === "number" && activeCodeResult.totalTests > 0 && (
                        <span className="tabular" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                          {activeCodeResult.passedTests}/{activeCodeResult.totalTests} test cases passed
                        </span>
                      )}
                    </div>
                    {typeof activeCodeResult.runtimeMs === "number" && (
                      <span className="tabular" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        Runtime: {activeCodeResult.runtimeMs}ms
                      </span>
                    )}
                  </div>

                  {submitResult?.accepted && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, padding: "10px 14px", borderRadius: 8, background: "var(--accent-soft)", border: "1px solid var(--accent-border)", marginBottom: 14 }}>
                      <p style={{ fontSize: 13, fontWeight: 500, color: "var(--accent-text)" }}>
                        Marked as solved &amp; logged to Consistency Tracker
                      </p>
                      {submitResult.nextUnsolvedId && (
                        <button onClick={goToNextUnsolved} className="btn-primary" style={{ padding: "6px 12px", fontSize: 12 }}>
                          Next Unsolved →
                        </button>
                      )}
                    </div>
                  )}

                  {activeCodeResult.error && (
                    <pre className="mono" style={{ background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: 8, padding: "10px 12px", color: "var(--danger)", fontSize: 12, lineHeight: 1.6, overflowX: "auto", marginBottom: 12, whiteSpace: "pre-wrap" }}>
                      {activeCodeResult.error}
                    </pre>
                  )}

                  {activeCodeResult.testResults?.length > 0 && (
                    <div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                        {activeCodeResult.testResults.map((tc, idx) => (
                          <button
                            key={tc.index}
                            onClick={() => setActiveTestTab(idx)}
                            style={{
                              padding: "5px 11px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 500,
                              cursor: "pointer",
                              border: `1px solid ${activeTestTab === idx ? (tc.passed ? "var(--accent-border)" : "var(--danger-border)") : "var(--border)"}`,
                              background: tc.passed ? "var(--accent-soft)" : "var(--danger-soft)",
                              color: tc.passed ? "var(--accent-text)" : "var(--danger)",
                            }}
                          >
                            {tc.passed ? "✓" : "✗"} Case {tc.index}{tc.isSample ? "" : " (Hidden)"}
                          </button>
                        ))}
                      </div>

                      {(() => {
                        const tc = activeCodeResult.testResults[activeTestTab] || activeCodeResult.testResults[0];
                        if (!tc) return null;
                        return (
                          <div style={{ background: "var(--bg-surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "12px 14px" }}>
                            <p className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 6 }}>
                              <span style={{ color: "var(--text-muted)" }}>Input: </span>{tc.input}
                            </p>
                            <p className="mono" style={{ fontSize: 12, color: "var(--accent-text)", marginBottom: 6 }}>
                              <span style={{ color: "var(--text-muted)" }}>Expected: </span>{tc.expected}
                            </p>
                            <p className="mono" style={{ fontSize: 12, color: tc.passed ? "var(--accent-text)" : "var(--danger)" }}>
                              <span style={{ color: "var(--text-muted)" }}>Output: </span>{tc.actual}
                            </p>
                            {tc.stdout && (
                              <pre className="mono" style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--border)", fontSize: 12, color: "var(--text-secondary)", whiteSpace: "pre-wrap" }}>
                                Console: {tc.stdout}
                              </pre>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* MCQ & WRITTEN SOLVER */
          <div className="saas-card" style={{ padding: 28 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              <span className={tMeta.cls} style={{ fontSize: 11, padding: "2px 9px" }}>{tMeta.label}</span>
              <span className={dMeta.cls} style={{ fontSize: 11, padding: "2px 9px" }}>{dMeta.label}</span>
              <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 9px" }}>{q.source}</span>
            </div>

            <h2 style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.45, marginBottom: 12 }}>
              {q.question}
            </h2>
            {q.description && (
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 18 }}>
                {q.description}
              </p>
            )}

            {q.type === "MCQ" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {q.options?.map((opt, idx) => {
                  let bg = "var(--bg-surface-2)", border = "var(--border)", color = "var(--text-primary)";
                  if (selectedOption !== null && submitResult) {
                    if (submitResult.isCorrect && idx === selectedOption) {
                      bg = "var(--accent-soft)"; border = "var(--accent-border)"; color = "var(--accent-text)";
                    } else if (!submitResult.isCorrect && idx === selectedOption) {
                      bg = "var(--danger-soft)"; border = "var(--danger-border)"; color = "var(--danger)";
                    } else if (opt === submitResult.correctAnswer) {
                      bg = "var(--accent-soft)"; border = "var(--accent-border)"; color = "var(--accent-text)";
                    }
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => handleSubmitMCQ(idx)}
                      disabled={selectedOption !== null || submitting}
                      style={{
                        background: bg,
                        border: `1px solid ${border}`,
                        borderRadius: 8,
                        padding: "12px 16px",
                        textAlign: "left",
                        fontSize: 14,
                        fontWeight: 500,
                        color,
                        cursor: selectedOption !== null ? "default" : "pointer",
                        display: "flex",
                        gap: 12,
                        alignItems: "center",
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          background: "var(--bg-surface)",
                          border: "1px solid var(--border)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        {["A", "B", "C", "D"][idx]}
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === "written" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <p className="section-label">Your Written Answer</p>
                  <span style={{ fontSize: 12, color: writtenWordCount >= (q.minWords || 10) ? "var(--accent-text)" : "var(--text-muted)" }}>
                    {writtenWordCount} / {q.minWords || 10}+ words
                  </span>
                </div>
                <textarea
                  value={writtenText}
                  onChange={(e) => setWrittenText(e.target.value)}
                  placeholder="Type your concise technical explanation here..."
                  rows={6}
                  className="input-saas"
                  style={{ resize: "vertical", lineHeight: 1.6, marginBottom: 14 }}
                />
                <button
                  onClick={handleSubmitWritten}
                  disabled={submitting || !writtenText.trim()}
                  className="btn-primary"
                  style={{ padding: "10px 22px" }}
                >
                  {submitting ? "Evaluating..." : "Submit Answer"}
                </button>
              </div>
            )}

            {submitError && (
              <div style={{ marginTop: 14, padding: "10px 14px", borderRadius: 8, background: "var(--danger-soft)", border: "1px solid var(--danger-border)" }}>
                <p style={{ fontSize: 13, color: "var(--danger)" }}>{submitError}</p>
              </div>
            )}

            {submitResult && (
              <div
                style={{
                  marginTop: 20,
                  padding: "16px 18px",
                  borderRadius: 8,
                  background: submitResult.isCorrect ? "var(--accent-soft)" : "var(--danger-soft)",
                  border: `1px solid ${submitResult.isCorrect ? "var(--accent-border)" : "var(--danger-border)"}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                  <span style={{ fontSize: 17, fontWeight: 700, color: submitResult.isCorrect ? "var(--accent-text)" : "var(--danger)" }}>
                    {submitResult.verdict}
                  </span>
                  {submitResult.scorePercent !== undefined && (
                    <span className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      Concept match: {submitResult.scorePercent}%
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 13, color: "var(--text-primary)", lineHeight: 1.6, marginBottom: 10 }}>
                  {submitResult.explanation}
                </p>

                {q.type === "written" && (submitResult.matchedConcepts?.length > 0 || submitResult.missingConcepts?.length > 0) && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                    {submitResult.matchedConcepts?.map((c) => (
                      <span key={c} className="badge-accent" style={{ fontSize: 11, padding: "3px 9px" }}>
                        ✓ {c}
                      </span>
                    ))}
                    {submitResult.missingConcepts?.map((c) => (
                      <span key={c} className="badge-warning" style={{ fontSize: 11, padding: "3px 9px" }}>
                        + Missing: {c}
                      </span>
                    ))}
                  </div>
                )}

                {submitResult.modelAnswer && (
                  <div style={{ padding: "12px 14px", background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 8, marginBottom: 12 }}>
                    <p className="section-label" style={{ marginBottom: 6 }}>Model Answer</p>
                    <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>{submitResult.modelAnswer}</p>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
                  <p style={{ fontSize: 12, color: submitResult.isCorrect ? "var(--accent-text)" : "var(--text-secondary)" }}>
                    {submitResult.isCorrect
                      ? "Marked as solved & logged to Consistency Tracker."
                      : "Try again or jump to the next unsolved question."}
                  </p>
                  <div style={{ display: "flex", gap: 8 }}>
                    {q.type === "MCQ" && !submitResult.isCorrect && (
                      <button
                        onClick={() => { setSelectedOption(null); setSubmitResult(null); }}
                        className="btn-secondary"
                        style={{ padding: "6px 14px", fontSize: 12 }}
                      >
                        Retry
                      </button>
                    )}
                    {submitResult.nextUnsolvedId && (
                      <button onClick={goToNextUnsolved} className="btn-primary" style={{ padding: "6px 14px", fontSize: 12 }}>
                        Next Unsolved →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ─── BROWSE MODE ──────────────────────────────────────
  const activeTrack = curriculum?.activeTrack || { id: "SWE", label: "Software Engineer" };
  const summary = curriculum?.summary || { totalQuestions: 0, totalSolved: 0, totalUnsolved: 0, progressPercent: 0, typeCounts: {} };
  const allSections = curriculum?.sections || [];
  const needle = searchQuery.trim().toLowerCase();

  const filteredSections = allSections
    .filter((sec) => sectionFilter === "all" || sec.id === sectionFilter)
    .map((sec) => ({
      ...sec,
      visibleQuestions: sec.questions.filter((q) => {
        if (typeFilter !== "all" && q.type !== typeFilter) return false;
        if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter) return false;
        if (statusFilter === "solved" && !q.solved) return false;
        if (statusFilter === "unsolved" && q.solved) return false;
        if (needle && !q.question.toLowerCase().includes(needle) && !q.source.toLowerCase().includes(needle)) return false;
        return true;
      }),
    }))
    .filter((sec) => sec.visibleQuestions.length > 0);

  return (
    <div className="page-enter" style={{ maxWidth: 1180, margin: "0 auto", padding: "32px 24px 64px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span className="badge-accent" style={{ padding: "3px 10px" }}>{activeTrack.label}</span>
            <span className="badge-neutral" style={{ padding: "3px 10px" }}>
              {summary.totalQuestions} questions · MCQs, Written &amp; Coding
            </span>
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.6 }}>
            Practice Arena
          </h1>
        </div>

        <button
          onClick={() => startPracticeUnsolved()}
          disabled={questionLoading}
          className="btn-primary"
          style={{ padding: "10px 20px" }}
        >
          {questionLoading ? "Loading..." : "Start Practice (Unsolved) →"}
        </button>
      </div>

      {loadError && (
        <div
          style={{
            background: "var(--danger-soft)",
            border: "1px solid var(--danger-border)",
            borderRadius: 8,
            padding: "12px 16px",
            marginBottom: 16,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <p style={{ fontSize: 13, color: "var(--danger)" }}>{loadError}</p>
          <button onClick={fetchOverview} className="btn-secondary" style={{ fontSize: 12, padding: "5px 12px" }}>
            Retry
          </button>
        </div>
      )}

      {notice && (
        <div style={{ background: "var(--warning-soft)", border: "1px solid var(--warning-border)", borderRadius: 8, padding: "10px 14px", marginBottom: 16 }}>
          <p style={{ fontSize: 13, color: "var(--warning)" }}>{notice}</p>
        </div>
      )}

      {/* Top stats strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 20 }}>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Solved</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
            {summary.totalSolved}
            <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-muted)" }}> / {summary.totalQuestions}</span>
          </p>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${summary.totalSolved > 0 ? Math.max(summary.progressPercent, 1) : 0}%` }} />
          </div>
        </div>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Unsolved Remaining</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{summary.totalUnsolved}</p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            {summary.typeCounts?.MCQ || 0} MCQ · {summary.typeCounts?.written || 0} Written · {summary.typeCounts?.coding || 0} Coding
          </p>
        </div>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Overall Accuracy</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{records?.accuracy || 0}%</p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>{records?.total || 0} total attempts</p>
        </div>
        <div className="saas-card" style={{ padding: 20 }}>
          <p className="section-label" style={{ marginBottom: 8 }}>Completion</p>
          <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>{summary.progressPercent}%</p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>Across {allSections.length} topics</p>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="saas-card" style={{ marginBottom: 20, padding: 18 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          <button
            onClick={() => setSectionFilter("all")}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: sectionFilter === "all" ? 600 : 500,
              cursor: "pointer",
              border: `1px solid ${sectionFilter === "all" ? "var(--accent-border)" : "var(--border)"}`,
              background: sectionFilter === "all" ? "var(--accent-soft)" : "var(--bg-surface-2)",
              color: sectionFilter === "all" ? "var(--accent-text)" : "var(--text-secondary)",
            }}
          >
            All ({summary.totalSolved}/{summary.totalQuestions})
          </button>
          {allSections.map((sec) => {
            const active = sectionFilter === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => setSectionFilter(sec.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: active ? 600 : 500,
                  cursor: "pointer",
                  border: `1px solid ${active ? "var(--accent-border)" : "var(--border)"}`,
                  background: active ? "var(--accent-soft)" : "var(--bg-surface-2)",
                  color: active ? "var(--accent-text)" : "var(--text-secondary)",
                }}
              >
                {sec.shortName} ({sec.solved}/{sec.total})
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <input
            type="text"
            className="input-saas"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions or concepts..."
            style={{ flex: "1 1 240px", padding: "8px 12px", fontSize: 13 }}
          />
          <select className="select-saas" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ width: "auto", padding: "8px 12px", fontSize: 13 }}>
            <option value="all">All Types</option>
            <option value="MCQ">MCQ</option>
            <option value="written">Written</option>
            <option value="coding">Coding</option>
          </select>
          <select className="select-saas" value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)} style={{ width: "auto", padding: "8px 12px", fontSize: 13 }}>
            <option value="all">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <select className="select-saas" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: "auto", padding: "8px 12px", fontSize: 13 }}>
            <option value="all">All Status</option>
            <option value="unsolved">Unsolved</option>
            <option value="solved">Solved</option>
          </select>
        </div>
      </div>

      {/* Topic / Section-Wise Question Lists */}
      <div style={{ display: "flex", flexDirection: "column", gap: 18, marginBottom: 24 }}>
        {filteredSections.length === 0 ? (
          <div className="saas-card" style={{ textAlign: "center", padding: 36 }}>
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              No questions match the current filters.
            </p>
          </div>
        ) : (
          filteredSections.map((sec) => {
            const limit = visibleCounts[sec.id] || PAGE_SIZE;
            const displayed = sec.visibleQuestions.slice(0, limit);
            const hasMore = sec.visibleQuestions.length > limit;

            return (
              <div key={sec.id} className="saas-card" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <h2 style={{ fontSize: 18, fontWeight: 700 }}>{sec.name}</h2>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {sec.solved}/{sec.total} solved · {sec.visibleQuestions.length} shown
                    </span>
                  </div>
                  {sec.remaining > 0 && (
                    <button
                      onClick={() => startPracticeUnsolved({ topic: sec.id })}
                      className="btn-secondary"
                      style={{ fontSize: 12, padding: "6px 12px" }}
                    >
                      Start {sec.shortName} (Unsolved) →
                    </button>
                  )}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {displayed.map((q) => {
                    const tMeta = TYPE_META[q.type] || TYPE_META.MCQ;
                    const dMeta = DIFF_META[q.difficulty] || DIFF_META.medium;

                    return (
                      <div
                        key={q.id}
                        onClick={() => openQuestion(q.id, false)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 14,
                          padding: "10px 14px",
                          borderRadius: 8,
                          background: q.solved ? "var(--accent-soft)" : "var(--bg-surface-2)",
                          border: `1px solid ${q.solved ? "var(--accent-border)" : "var(--border)"}`,
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: "50%",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              fontWeight: 700,
                              flexShrink: 0,
                              color: q.solved ? "var(--accent-text)" : q.status === "attempted" ? "var(--warning)" : "var(--text-muted)",
                              border: `1px solid ${q.solved ? "var(--accent-border)" : q.status === "attempted" ? "var(--warning-border)" : "var(--border-strong)"}`,
                              background: "var(--bg-surface)",
                            }}
                            title={q.solved ? "Solved" : q.status === "attempted" ? "Attempted" : "Unsolved"}
                          >
                            {q.solved ? "✓" : q.status === "attempted" ? "↻" : ""}
                          </span>

                          <span className={tMeta.cls} style={{ fontSize: 11, padding: "2px 8px", flexShrink: 0 }}>
                            {tMeta.label}
                          </span>

                          <span style={{ fontSize: 14, fontWeight: 500, color: q.solved ? "var(--text-secondary)" : "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {q.question}
                          </span>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{q.source}</span>
                          <span className={dMeta.cls} style={{ fontSize: 11, padding: "2px 8px" }}>
                            {dMeta.label}
                          </span>
                          <span style={{ fontSize: 12, fontWeight: 600, color: q.solved ? "var(--accent-text)" : "var(--text-secondary)", minWidth: 56, textAlign: "right" }}>
                            {q.solved ? "Review" : "Solve →"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {hasMore && (
                  <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 14 }}>
                    <button
                      onClick={() => setVisibleCounts((prev) => ({ ...prev, [sec.id]: (prev[sec.id] || PAGE_SIZE) + 25 }))}
                      className="btn-secondary"
                      style={{ padding: "7px 14px", fontSize: 12 }}
                    >
                      Show 25 more ({sec.visibleQuestions.length - limit} left)
                    </button>
                    <button
                      onClick={() => setVisibleCounts((prev) => ({ ...prev, [sec.id]: sec.visibleQuestions.length }))}
                      className="btn-secondary"
                      style={{ padding: "7px 14px", fontSize: 12, color: "var(--accent-text)" }}
                    >
                      Show all {sec.visibleQuestions.length}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Topic performance + Recent submissions */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 16 }}>Topic Performance</p>
          {topicAnalysis.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>No attempts yet — start solving to track topic accuracy.</p>
          ) : (
            topicAnalysis.map((t) => (
              <div key={t.topic} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{t.topic}</span>
                  <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: statusScoreColor(t.status) }}>{t.accuracy}%</span>
                </div>
                <div className="progress-track" style={{ marginTop: 4 }}>
                  <div className="progress-fill" style={{ width: `${t.accuracy}%`, background: statusScoreColor(t.status) }} />
                </div>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>{t.correct}/{t.total} accepted</p>
              </div>
            ))
          )}
        </div>

        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 16 }}>Recent Submissions</p>
          {!records?.records?.length ? (
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>No submissions yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {records.records.slice(0, 6).map((r, idx) => (
                <div key={r._id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.title || r.questionId}
                    </p>
                    <p style={{ fontSize: 11, color: "var(--text-muted)" }}>
                      {r.topic} · {r.type}{r.language ? ` · ${r.language}` : ""}
                    </p>
                  </div>
                  <span className={r.isCorrect ? "badge-accent" : "badge-danger"} style={{ fontSize: 11, padding: "2px 8px", flexShrink: 0 }}>
                    {r.verdict || (r.isCorrect ? "Accepted" : "Wrong Answer")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Practice;
