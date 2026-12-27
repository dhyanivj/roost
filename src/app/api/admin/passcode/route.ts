import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";
import { updateAdminPasscode } from "@/lib/ratesService";

export async function POST(req: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { newPasscode?: string };
    const nextPasscode = String(body.newPasscode || "").trim();
    if (nextPasscode.length < 4) {
      return NextResponse.json({ error: "Passcode must be at least 4 characters." }, { status: 400 });
    }

    await updateAdminPasscode(nextPasscode);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update passcode." },
      { status: 500 }
    );
  }
}
