import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";
import { FormulaConfig } from "@/lib/linenData";
import { saveFormulaConfig } from "@/lib/ratesService";

export async function POST(req: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      config?: FormulaConfig;
      note?: string;
    };

    if (!body.config || typeof body.config !== "object") {
      return NextResponse.json({ error: "Invalid formula configuration payload." }, { status: 400 });
    }

    const { marginDivisor, overheadPct, gstPct } = body.config;
    if (typeof marginDivisor !== "number" || !Number.isFinite(marginDivisor) || marginDivisor <= 0 || marginDivisor > 1) {
      return NextResponse.json({ error: "Margin divisor must be between 0.01 and 1.00." }, { status: 400 });
    }
    if (typeof overheadPct !== "number" || !Number.isFinite(overheadPct) || overheadPct < 0) {
      return NextResponse.json({ error: "Overhead % must be 0 or greater." }, { status: 400 });
    }
    if (typeof gstPct !== "number" || !Number.isFinite(gstPct) || gstPct < 0) {
      return NextResponse.json({ error: "GST % must be 0 or greater." }, { status: 400 });
    }

    const saved = await saveFormulaConfig(body.config, body.note || "");
    return NextResponse.json({ ok: true, config: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save formula configuration." },
      { status: 500 }
    );
  }
}
