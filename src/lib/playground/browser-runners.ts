import type { RunResult } from "@/lib/types";

export function parseErrorLine(errorText: string): number | null {
  if (!errorText) return null;
  // Matches GCC/G++/Java `Main.java:4:`, Python `line 4`, Node `:4:`
  const patterns = [
    /(?:main\.(?:c|cpp|java|py|js)|<exec>|line)\s*:?\s*(\d+)/i,
    /:(\d+):\d+:/,
    /line\s+(\d+)/i,
  ];
  for (const re of patterns) {
    const match = errorText.match(re);
    if (match?.[1]) {
      const n = Number(match[1]);
      if (Number.isInteger(n) && n > 0) return n;
    }
  }
  return null;
}

export async function runJavaScriptInWorker(
  sourceCode: string,
  stdin: string,
  timeoutMs = 5000
): Promise<RunResult> {
  const start = performance.now();
  const workerScript = `
    self.onmessage = function(e) {
      const { code, stdin } = e.data;
      const logs = [];
      const errs = [];
      const inputLines = (stdin || "").split(/\\r?\\n/);
      let inputIdx = 0;
      const readline = () => (inputIdx < inputLines.length ? inputLines[inputIdx++] : "");
      const console = {
        log: (...args) => logs.push(args.map(a => typeof a === "object" ? JSON.stringify(a) : String(a)).join(" ")),
        error: (...args) => errs.push(args.map(a => String(a)).join(" ")),
        warn: (...args) => logs.push(args.map(a => String(a)).join(" ")),
      };
      try {
        const fn = new Function("console", "readline", code);
        fn(console, readline);
        self.postMessage({ ok: true, stdout: logs.join("\\n"), stderr: errs.join("\\n") });
      } catch (err) {
        self.postMessage({ ok: false, stdout: logs.join("\\n"), stderr: err && err.stack ? err.stack : String(err) });
      }
    };
  `;

  const blob = new Blob([workerScript], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);

  return new Promise<RunResult>((resolve) => {
    const worker = new Worker(url);
    const timer = window.setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        stdout: "",
        stderr: "Execution timed out after 5 seconds.",
        compile_output: "",
        status: "Time limit exceeded",
        time: (timeoutMs / 1000).toFixed(2),
        memory: null,
      });
    }, timeoutMs);

    worker.onmessage = (e) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      const elapsed = ((performance.now() - start) / 1000).toFixed(3);
      const { ok, stdout, stderr } = e.data as {
        ok: boolean;
        stdout: string;
        stderr: string;
      };
      resolve({
        stdout: stdout ?? "",
        stderr: stderr ?? "",
        compile_output: "",
        status: ok ? "Accepted" : "Runtime error",
        time: elapsed,
        memory: null,
      });
    };

    worker.onerror = (err) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        stdout: "",
        stderr: err.message || "Runtime error",
        compile_output: "",
        status: "Runtime error",
        time: null,
        memory: null,
      });
    };

    worker.postMessage({ code: sourceCode, stdin });
  });
}

let pyodidePromise: Promise<{
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdin: (opts: { stdin: () => string }) => void;
}> | null = null;

async function getPyodide() {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-pyodide="true"]');
    const init = async () => {
      try {
        const win = window as unknown as {
          loadPyodide: (opts: { indexURL: string }) => Promise<{
            runPythonAsync: (code: string) => Promise<unknown>;
            setStdin: (opts: { stdin: () => string }) => void;
          }>;
        };
        const py = await win.loadPyodide({
          indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/",
        });
        resolve(py);
      } catch (e) {
        reject(e);
      }
    };

    if (existing) {
      init();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js";
    script.dataset.pyodide = "true";
    script.onload = init;
    script.onerror = () => reject(new Error("Could not load Pyodide"));
    document.head.appendChild(script);
  });
  return pyodidePromise;
}

export async function runPythonInBrowser(
  sourceCode: string,
  stdin: string
): Promise<RunResult> {
  const start = performance.now();
  try {
    const pyodide = await getPyodide();
    const lines = stdin.split(/\r?\n/);
    let idx = 0;
    pyodide.setStdin({ stdin: () => (idx < lines.length ? `${lines[idx++]}\n` : "") });

    const wrapped = `
import sys, io
_buf_out = io.StringIO()
_buf_err = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _buf_out, _buf_err
try:
${sourceCode
  .split("\n")
  .map((l) => `    ${l}`)
  .join("\n")}
except Exception as _e:
    import traceback
    traceback.print_exc(file=_buf_err)
finally:
    sys.stdout, sys.stderr = _old_out, _old_err
(_buf_out.getvalue(), _buf_err.getvalue())
`;
    const res = (await pyodide.runPythonAsync(wrapped)) as [string, string];
    const elapsed = ((performance.now() - start) / 1000).toFixed(3);
    const stdout = res?.[0] ?? "";
    const stderr = res?.[1] ?? "";
    return {
      stdout,
      stderr,
      compile_output: "",
      status: stderr ? "Runtime error" : "Accepted",
      time: elapsed,
      memory: null,
    };
  } catch (err) {
    return {
      stdout: "",
      stderr: err instanceof Error ? err.message : "Failed to run Python in browser.",
      compile_output: "",
      status: "Runtime error",
      time: null,
      memory: null,
    };
  }
}
