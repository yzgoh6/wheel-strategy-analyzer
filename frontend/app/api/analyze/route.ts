import { NextRequest, NextResponse } from "next/server";
import { execFileSync } from "child_process";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Rate limiting (in-memory, per IP, 5 req/min)
// ---------------------------------------------------------------------------
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const buckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (bucket.count >= MAX_REQUESTS) return false;
  bucket.count++;
  return true;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "127.0.0.1";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute before trying again." },
      { status: 429 },
    );
  }

  const symbol = req.nextUrl.searchParams.get("symbol");
  const costBasis = req.nextUrl.searchParams.get("cost_basis");

  if (!symbol || !/^[A-Za-z]{1,5}$/.test(symbol)) {
    return NextResponse.json({ error: "Invalid symbol" }, { status: 400 });
  }

  const scriptPath = path.resolve(process.cwd(), "..", "backend", "wheel_analyzer.py");
  const tmpFile = path.join(os.tmpdir(), `wheel-${crypto.randomUUID()}.json`);

  const args = [scriptPath, symbol.toUpperCase(), "--output", tmpFile];
  if (costBasis && !isNaN(Number(costBasis))) {
    args.push("--cost-basis", String(Number(costBasis)));
  }

  try {
    execFileSync("python3", args, { timeout: 60000, stdio: "pipe" });
    const raw = fs.readFileSync(tmpFile, "utf-8");
    fs.unlinkSync(tmpFile);
    const data = JSON.parse(raw);
    return NextResponse.json(data);
  } catch (e: unknown) {
    if (e && typeof e === "object" && "code" in e) {
      const code = (e as { code: string }).code;
      if (code === "ENOENT") {
        return NextResponse.json(
          { error: "Python 3 is not installed or not on PATH. Install it from python.org and ensure 'python3' is accessible." },
          { status: 500 },
        );
      }
      if (code === "EACCES") {
        return NextResponse.json(
          { error: "Permission denied when running the Python backend. Check file permissions." },
          { status: 500 },
        );
      }
      if (code === "ETIMEDOUT") {
        return NextResponse.json(
          { error: "Analysis timed out (60s). The ticker may have too many options or the network is slow." },
          { status: 500 },
        );
      }
    }
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
