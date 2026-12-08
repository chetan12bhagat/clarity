import { NextRequest, NextResponse } from "next/server";
import { SUPPORTED_LANGUAGES, type CodeLanguage } from "@/lib/playground/languages";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

const MAX_SOURCE_BYTES = 64 * 1024; // 64 KB
const MAX_OUTPUT_BYTES = 100 * 1024; // 100 KB
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;

const runBuckets = new Map<string, number[]>();

function checkRateLimit(userKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (runBuckets.get(userKey) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    runBuckets.set(userKey, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  runBuckets.set(userKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

function truncateOutput(text: string | null | undefined): string {
  if (!text) return "";
  const buf = Buffer.from(text, "utf8");
  if (buf.length <= MAX_OUTPUT_BYTES) return text;
  return `${buf.subarray(0, MAX_OUTPUT_BYTES).toString("utf8")}\n\n[Output truncated at 100 KB]`;
}

export async function POST(request: NextRequest) {
  try {
    let userKey = "preview-user";

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabase();
      const {
        data: { user },
      } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

      if (!user) {
        return NextResponse.json(
          { error: "Please sign in to run code on the server." },
          { status: 401 }
        );
      }
      userKey = user.id;
    }

    const rate = checkRateLimit(userKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached (20 runs/minute). Please wait ${rate.retryAfterSec}s before running again.`,
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as {
      language?: string;
      source_code?: string;
      stdin?: string;
    };

    const language = body.language as CodeLanguage;
    const langConfig = SUPPORTED_LANGUAGES[language];
    if (!langConfig) {
      return NextResponse.json({ error: "Unsupported language." }, { status: 400 });
    }

    const sourceCode = typeof body.source_code === "string" ? body.source_code : "";
    if (!sourceCode.trim()) {
      return NextResponse.json({ error: "Source code cannot be empty." }, { status: 400 });
    }
    if (Buffer.byteLength(sourceCode, "utf8") > MAX_SOURCE_BYTES) {
      return NextResponse.json(
        { error: "Source code exceeds the 64 KB limit." },
        { status: 400 }
      );
    }

    const stdin = typeof body.stdin === "string" ? body.stdin : "";
    if (Buffer.byteLength(stdin, "utf8") > MAX_SOURCE_BYTES) {
      return NextResponse.json({ error: "Input (stdin) exceeds 64 KB." }, { status: 400 });
    }

    const judge0Url = process.env.JUDGE0_URL;
    const judge0Key = process.env.JUDGE0_API_KEY;

    if (!judge0Url) {
      return NextResponse.json(
        {
          error:
            "Code runner is unavailable right now. Your code is saved. Try again in a minute.",
        },
        { status: 503 }
      );
    }

    const endpoint = `${judge0Url.replace(/\/$/, "")}/submissions?base64_encoded=false&wait=true`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (judge0Key) {
      if (judge0Url.includes("rapidapi.com")) {
        headers["X-RapidAPI-Key"] = judge0Key;
        headers["X-RapidAPI-Host"] = new URL(judge0Url).host;
      } else {
        headers["X-Auth-Token"] = judge0Key;
      }
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        language_id: langConfig.judge0Id,
        source_code: sourceCode,
        stdin,
        cpu_time_limit: 10,
        memory_limit: 262144,
        enable_network: false,
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            "Code runner is unavailable right now. Your code is saved. Try again in a minute.",
        },
        { status: 503 }
      );
    }

    const data = (await res.json()) as {
      stdout?: string | null;
      stderr?: string | null;
      compile_output?: string | null;
      status?: { description?: string };
      time?: string | null;
      memory?: number | null;
    };

    return NextResponse.json({
      stdout: truncateOutput(data.stdout),
      stderr: truncateOutput(data.stderr),
      compile_output: truncateOutput(data.compile_output),
      status: data.status?.description ?? "Finished",
      time: data.time ?? null,
      memory: data.memory ?? null,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Code runner is unavailable right now. Your code is saved. Try again in a minute.",
      },
      { status: 503 }
    );
  }
}
