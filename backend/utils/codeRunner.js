const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const EXECUTION_TIMEOUT_MS = 2500;
const COMPILE_TIMEOUT_MS = 8000;
const MAX_OUTPUT_BUFFER = 256 * 1024;
const RESULT_MARKER = "__PREPWISE_RESULT__";

const deepEqual = (a, b) => {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) < 1e-6;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
};

const formatValue = (val) => {
  if (val === undefined) return "undefined";
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
};

const runJavaScript = (code, problem, testCases) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "prepwise-js-"));
  try {
    const runnerPath = path.join(tmpDir, "runner.js");
    const harness = `
"use strict";
const __logs = [];
const __origLog = console.log;
console.log = (...args) => __logs.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "));

${code}

const __tests = ${JSON.stringify(testCases.map((tc) => tc.args))};
const __fn = typeof ${problem.functionName} === "function" ? ${problem.functionName} : null;
if (!__fn) {
  process.stderr.write("Function '${problem.functionName}' is not defined.");
  process.exit(2);
}

const __results = [];
for (let i = 0; i < __tests.length; i++) {
  __logs.length = 0;
  const __start = process.hrtime.bigint();
  try {
    const __clonedArgs = JSON.parse(JSON.stringify(__tests[i]));
    const __out = __fn(...__clonedArgs);
    const __ms = Number(process.hrtime.bigint() - __start) / 1e6;
    __results.push({ ok: true, output: __out === undefined ? null : __out, stdout: __logs.join("\\n").slice(0, 500), runtimeMs: Number(__ms.toFixed(2)) });
  } catch (err) {
    const __ms = Number(process.hrtime.bigint() - __start) / 1e6;
    __results.push({ ok: false, error: err && err.stack ? err.stack.split("\\n").slice(0, 4).join("\\n") : String(err), stdout: __logs.join("\\n").slice(0, 500), runtimeMs: Number(__ms.toFixed(2)) });
  }
}
process.stdout.write("${RESULT_MARKER}" + JSON.stringify(__results));
`;
    fs.writeFileSync(runnerPath, harness, "utf8");

    const started = Date.now();
    const proc = spawnSync(process.execPath, [runnerPath], {
      timeout: EXECUTION_TIMEOUT_MS,
      killSignal: "SIGKILL",
      maxBuffer: MAX_OUTPUT_BUFFER,
      encoding: "utf8",
      cwd: tmpDir,
    });
    const totalRuntimeMs = Date.now() - started;

    if (proc.error && proc.error.code === "ETIMEDOUT") {
      return {
        verdict: "Time Limit Exceeded",
        accepted: false,
        passedTests: 0,
        totalTests: testCases.length,
        error: `Execution exceeded ${EXECUTION_TIMEOUT_MS}ms time limit.`,
        runtimeMs: EXECUTION_TIMEOUT_MS,
        testResults: [],
      };
    }

    const stdout = proc.stdout || "";
    const markerIdx = stdout.indexOf(RESULT_MARKER);
    if (proc.status !== 0 || markerIdx === -1) {
      return {
        verdict: "Runtime Error",
        accepted: false,
        passedTests: 0,
        totalTests: testCases.length,
        error: (proc.stderr || stdout || proc.error?.message || "Execution failed").trim().slice(0, 1000),
        runtimeMs: totalRuntimeMs,
        testResults: [],
      };
    }

    const rawResults = JSON.parse(stdout.slice(markerIdx + RESULT_MARKER.length));
    return evaluateResults(rawResults, testCases, totalRuntimeMs);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
};

const runPython = (code, problem, testCases) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "prepwise-py-"));
  try {
    const runnerPath = path.join(tmpDir, "runner.py");
    const serializedArgs = JSON.stringify(testCases.map((tc) => tc.args));
    const harness = `
import io, json, sys, time, traceback, contextlib, copy

${code}

__fn = globals().get(${JSON.stringify(problem.functionName)})
if not callable(__fn):
    sys.stderr.write("Function '${problem.functionName}' is not defined.")
    sys.exit(2)

__tests = json.loads(${JSON.stringify(serializedArgs)})
__results = []
for __args in __tests:
    __buf = io.StringIO()
    __start = time.perf_counter()
    try:
        with contextlib.redirect_stdout(__buf):
            __out = __fn(*copy.deepcopy(__args))
        __ms = (time.perf_counter() - __start) * 1000.0
        __results.append({
            "ok": True,
            "output": __out,
            "stdout": __buf.getvalue()[:500],
            "runtimeMs": round(__ms, 2)
        })
    except Exception:
        __ms = (time.perf_counter() - __start) * 1000.0
        __results.append({
            "ok": False,
            "error": traceback.format_exc(limit=3)[:600],
            "stdout": __buf.getvalue()[:500],
            "runtimeMs": round(__ms, 2)
        })

sys.stdout.write("${RESULT_MARKER}" + json.dumps(__results))
`;
    fs.writeFileSync(runnerPath, harness, "utf8");

    const started = Date.now();
    const proc = spawnSync("python3", ["-I", runnerPath], {
      timeout: EXECUTION_TIMEOUT_MS,
      killSignal: "SIGKILL",
      maxBuffer: MAX_OUTPUT_BUFFER,
      encoding: "utf8",
      cwd: tmpDir,
    });
    const totalRuntimeMs = Date.now() - started;

    if (proc.error && proc.error.code === "ETIMEDOUT") {
      return {
        verdict: "Time Limit Exceeded",
        accepted: false,
        passedTests: 0,
        totalTests: testCases.length,
        error: `Execution exceeded ${EXECUTION_TIMEOUT_MS}ms time limit.`,
        runtimeMs: EXECUTION_TIMEOUT_MS,
        testResults: [],
      };
    }

    const stdout = proc.stdout || "";
    const markerIdx = stdout.indexOf(RESULT_MARKER);
    if (proc.status !== 0 || markerIdx === -1) {
      return {
        verdict: "Runtime Error",
        accepted: false,
        passedTests: 0,
        totalTests: testCases.length,
        error: (proc.stderr || stdout || proc.error?.message || "Execution failed").trim().slice(0, 1000),
        runtimeMs: totalRuntimeMs,
        testResults: [],
      };
    }

    const rawResults = JSON.parse(stdout.slice(markerIdx + RESULT_MARKER.length));
    return evaluateResults(rawResults, testCases, totalRuntimeMs);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
};

const runCpp = (code, problem, testCases) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "prepwise-cpp-"));
  try {
    const srcPath = path.join(tmpDir, "solution.cpp");
    const binPath = path.join(tmpDir, "solution");
    const fullSource = `
#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <map>
#include <set>
#include <stack>
#include <queue>
#include <algorithm>
#include <cctype>
#include <climits>
#include <cmath>
using namespace std;

${code}

${problem.cppHarness || ""}
`;
    fs.writeFileSync(srcPath, fullSource, "utf8");

    const compile = spawnSync("g++", ["-std=c++17", "-O2", srcPath, "-o", binPath], {
      timeout: COMPILE_TIMEOUT_MS,
      killSignal: "SIGKILL",
      maxBuffer: MAX_OUTPUT_BUFFER,
      encoding: "utf8",
      cwd: tmpDir,
    });

    if (compile.error || compile.status !== 0) {
      return {
        verdict: "Compilation Error",
        accepted: false,
        passedTests: 0,
        totalTests: testCases.length,
        error: (compile.stderr || compile.error?.message || "Compilation failed").trim().slice(0, 1200),
        runtimeMs: 0,
        testResults: [],
      };
    }

    const rawResults = [];
    let totalRuntimeMs = 0;

    for (const tc of testCases) {
      const started = Date.now();
      const proc = spawnSync(binPath, [], {
        input: tc.cppInput || "",
        timeout: EXECUTION_TIMEOUT_MS,
        killSignal: "SIGKILL",
        maxBuffer: MAX_OUTPUT_BUFFER,
        encoding: "utf8",
        cwd: tmpDir,
      });
      const elapsed = Date.now() - started;
      totalRuntimeMs += elapsed;

      if (proc.error && proc.error.code === "ETIMEDOUT") {
        return {
          verdict: "Time Limit Exceeded",
          accepted: false,
          passedTests: 0,
          totalTests: testCases.length,
          error: `Test case exceeded ${EXECUTION_TIMEOUT_MS}ms time limit.`,
          runtimeMs: totalRuntimeMs,
          testResults: [],
        };
      }

      if (proc.status !== 0) {
        rawResults.push({
          ok: false,
          error: (proc.stderr || "Runtime error (non-zero exit code)").trim().slice(0, 600),
          stdout: (proc.stdout || "").slice(0, 500),
          runtimeMs: elapsed,
        });
        continue;
      }

      const trimmed = (proc.stdout || "").trim();
      let parsed = trimmed;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        // leave as trimmed string if not valid JSON
      }

      rawResults.push({
        ok: true,
        output: parsed,
        stdout: "",
        runtimeMs: elapsed,
      });
    }

    return evaluateResults(rawResults, testCases, totalRuntimeMs);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
};

const evaluateResults = (rawResults, testCases, totalRuntimeMs) => {
  let passedCount = 0;
  let firstRuntimeError = null;
  const testResults = testCases.map((tc, i) => {
    const r = rawResults[i] || { ok: false, error: "No output returned", runtimeMs: 0 };
    const passed = r.ok && deepEqual(r.output, tc.expected);
    if (passed) passedCount += 1;
    if (!r.ok && !firstRuntimeError) firstRuntimeError = r.error;

    return {
      index: i + 1,
      isSample: Boolean(tc.isSample),
      passed,
      input: tc.isSample ? tc.args.map(formatValue).join(", ") : "Hidden test case",
      expected: tc.isSample ? formatValue(tc.expected) : "Hidden",
      actual: r.ok
        ? (tc.isSample || !passed ? (tc.isSample ? formatValue(r.output) : "Mismatch") : "Hidden")
        : `Error: ${r.error}`,
      stdout: tc.isSample ? (r.stdout || "") : "",
      runtimeMs: r.runtimeMs || 0,
      error: r.ok ? null : r.error,
    };
  });

  const totalCount = testCases.length;
  let verdict = "Accepted";
  if (firstRuntimeError) verdict = "Runtime Error";
  else if (passedCount < totalCount) verdict = "Wrong Answer";

  return {
    verdict,
    accepted: verdict === "Accepted",
    passedTests: passedCount,
    totalTests: totalCount,
    runtimeMs: Math.round(totalRuntimeMs),
    error: firstRuntimeError,
    testResults,
  };
};

const runCode = ({ language, code, problem, mode = "sample" }) => {
  if (!code || typeof code !== "string" || !code.trim()) {
    return {
      verdict: "Runtime Error",
      accepted: false,
      passedTests: 0,
      totalTests: 0,
      runtimeMs: 0,
      error: "Please write your solution before running.",
      testResults: [],
    };
  }

  const cases = mode === "submit"
    ? problem.testCases
    : problem.testCases.filter((tc) => tc.isSample);

  if (language === "javascript") return runJavaScript(code, problem, cases);
  if (language === "python") return runPython(code, problem, cases);
  if (language === "cpp") return runCpp(code, problem, cases);

  return {
    verdict: "Runtime Error",
    accepted: false,
    passedTests: 0,
    totalTests: cases.length,
    runtimeMs: 0,
    error: `Unsupported language: ${language}`,
    testResults: [],
  };
};

module.exports = { runCode, deepEqual };

