import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  isAdminRequest,
} from "@/lib/adminSession";
import { verifyAdminPasscode } from "@/lib/ratesService";

export async function GET() {
  const authed = await isAdminRequest();
  return NextResponse.json({ authed });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { passcode?: string };
    const passcode = String(body.passcode || "").trim();
    if (!passcode) {
      return NextResponse.json({ error: "Please enter the admin passcode." }, { status: 400 });
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const ok = envPasscode
      ? passcode === envPasscode
      : await verifyAdminPasscode(passcode);

    if (!ok) {
      return NextResponse.json({ error: "Invalid passcode. Please try again." }, { status: 401 });
    }

    const token = createAdminSessionToken();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to verify passcode." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
