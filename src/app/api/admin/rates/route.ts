import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";
import { FabricRatesMap } from "@/lib/linenData";
import { saveAllFabricRates } from "@/lib/ratesService";

export async function POST(req: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      rates?: FabricRatesMap;
      transportPerMeter?: number;
      note?: string;
    };

    if (!body.rates || typeof body.rates !== "object") {
      return NextResponse.json({ error: "Invalid rates payload." }, { status: 400 });
    }

    const transport = Number(body.transportPerMeter);
    if (!Number.isFinite(transport) || transport < 0) {
      return NextResponse.json({ error: "Invalid transport rate." }, { status: 400 });
    }

    const result = await saveAllFabricRates(body.rates, transport, body.note || "");
    return NextResponse.json({ ok: true, changedCount: result.changedCount });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save rates." },
      { status: 500 }
    );
  }
}
