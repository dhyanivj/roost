import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";
import { SiteSettings } from "@/lib/linenData";
import { saveSiteSettings } from "@/lib/siteSettingsService";

export async function POST(req: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { settings?: SiteSettings };
    if (!body.settings || typeof body.settings !== "object") {
      return NextResponse.json({ error: "Invalid site settings payload." }, { status: 400 });
    }

    const digits = String(body.settings.whatsappNumber || "").replace(/\D/g, "");
    if (digits.length < 10) {
      return NextResponse.json(
        { error: "WhatsApp number must have at least 10 digits (include country code, e.g. 91...)." },
        { status: 400 }
      );
    }

    const saved = await saveSiteSettings(body.settings);
    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save site settings." },
      { status: 500 }
    );
  }
}
