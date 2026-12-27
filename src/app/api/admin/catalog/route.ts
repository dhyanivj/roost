import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";
import { saveCatalogProducts } from "@/lib/catalogService";
import { DynamicProduct } from "@/lib/linenData";

export async function POST(req: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { items?: DynamicProduct[] };
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "Catalog must contain at least one product." }, { status: 400 });
    }

    const saved = await saveCatalogProducts(body.items);
    return NextResponse.json({ ok: true, items: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save catalog." },
      { status: 500 }
    );
  }
}
