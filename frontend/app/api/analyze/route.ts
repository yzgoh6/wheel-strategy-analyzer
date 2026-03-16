import { NextRequest, NextResponse } from "next/server";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol");
  const costBasis = req.nextUrl.searchParams.get("cost_basis");

  if (!symbol || !/^[A-Za-z]{1,5}$/.test(symbol)) {
    return NextResponse.json({ error: "Invalid symbol" }, { status: 400 });
  }

  const scriptPath = path.resolve(process.cwd(), "..", "backend", "wheel_analyzer.py");
  const outputPath = path.resolve(process.cwd(), "public", "data.json");

  const args = [scriptPath, symbol.toUpperCase(), "--output", outputPath];
  if (costBasis && !isNaN(Number(costBasis))) {
    args.push("--cost-basis", String(Number(costBasis)));
  }

  try {
    execFileSync("python3", args, { timeout: 60000, stdio: "pipe" });
    const raw = fs.readFileSync(outputPath, "utf-8");
    const data = JSON.parse(raw);
    return NextResponse.json(data);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
