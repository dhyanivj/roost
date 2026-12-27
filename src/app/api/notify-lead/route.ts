import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

interface NotifyItem {
  categoryName: string;
  spec: string;
  size: string;
  qty: number;
  unitRate: number;
  lineBase: number;
}

interface NotifyPayload {
  customerName: string;
  phone: string;
  city: string;
  quoteType: string;
  items: NotifyItem[];
  baseSubtotal: number;
  tierBadge: string;
  grandTotal: number;
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatINR(n: number): string {
  return "₹" + Math.round(n || 0).toLocaleString("en-IN");
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<NotifyPayload>;
    const customerName = String(body.customerName || "").trim();
    const phone = String(body.phone || "").trim();
    const city = String(body.city || "").trim();

    if (!customerName || !phone || !city) {
      return NextResponse.json({ ok: false, error: "Missing lead fields" }, { status: 400 });
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const notifyTo = process.env.LEAD_NOTIFY_TO || smtpUser;

    if (!smtpUser || !smtpPass || !notifyTo) {
      return NextResponse.json({
        ok: false,
        skipped: true,
        reason: "SMTP_PASS is not configured in .env.local",
      });
    }

    const smtpHost = process.env.SMTP_HOST || "smtp.hostinger.com";
    const smtpPort = Number(process.env.SMTP_PORT || 465);

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const items = Array.isArray(body.items) ? body.items : [];
    const digits = phone.replace(/\D/g, "");
    const waNumber = digits.length === 10 ? `91${digits}` : digits;
    const waHref = `https://wa.me/${waNumber}`;

    const rowsHtml = items
      .map(
        (it) => `
        <tr>
          <td style="padding:8px 10px;border:1px solid #e8e1d7;"><strong>${escapeHtml(it.categoryName)}</strong></td>
          <td style="padding:8px 10px;border:1px solid #e8e1d7;">${escapeHtml(it.spec)}</td>
          <td style="padding:8px 10px;border:1px solid #e8e1d7;">${escapeHtml(it.size)}</td>
          <td style="padding:8px 10px;border:1px solid #e8e1d7;text-align:right;">${Number(it.qty || 0)}</td>
          <td style="padding:8px 10px;border:1px solid #e8e1d7;text-align:right;">${formatINR(it.unitRate)}</td>
          <td style="padding:8px 10px;border:1px solid #e8e1d7;text-align:right;"><strong>${formatINR(it.lineBase)}</strong></td>
        </tr>`
      )
      .join("");

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;color:#1e1814;max-width:640px;margin:0 auto;padding:20px;border:1px solid #e8e1d7;border-radius:10px;background:#ffffff;">
        <div style="border-bottom:2px solid #5c3419;padding-bottom:12px;margin-bottom:16px;">
          <div style="font-size:11px;letter-spacing:0.08em;color:#706458;text-transform:uppercase;">Roost Hotel Linen · New Lead Alert</div>
          <h2 style="margin:4px 0 0;color:#5c3419;">New Quotation PDF Downloaded</h2>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:14px;">
          <tr><td style="padding:5px 0;color:#706458;width:140px;">Buyer / Property:</td><td><strong>${escapeHtml(customerName)}</strong></td></tr>
          <tr><td style="padding:5px 0;color:#706458;">Phone / WhatsApp:</td><td><a href="${waHref}" style="color:#15803d;font-weight:600;text-decoration:none;">${escapeHtml(phone)} (Open WhatsApp)</a></td></tr>
          <tr><td style="padding:5px 0;color:#706458;">City:</td><td><strong>${escapeHtml(city)}</strong></td></tr>
          <tr><td style="padding:5px 0;color:#706458;">Quote Type:</td><td>${escapeHtml(String(body.quoteType || "Quotation"))}</td></tr>
          <tr><td style="padding:5px 0;color:#706458;">Tier Applied:</td><td>${escapeHtml(String(body.tierBadge || ""))}</td></tr>
          <tr><td style="padding:5px 0;color:#706458;">Grand Total:</td><td><strong style="font-size:16px;color:#5c3419;">${formatINR(Number(body.grandTotal || 0))}</strong> (incl. 5% GST)</td></tr>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:16px;">
          <thead>
            <tr style="background:#f7f3ec;color:#706458;text-transform:uppercase;font-size:11px;">
              <th style="padding:8px 10px;border:1px solid #e8e1d7;text-align:left;">Item</th>
              <th style="padding:8px 10px;border:1px solid #e8e1d7;text-align:left;">Spec</th>
              <th style="padding:8px 10px;border:1px solid #e8e1d7;text-align:left;">Size</th>
              <th style="padding:8px 10px;border:1px solid #e8e1d7;text-align:right;">Qty</th>
              <th style="padding:8px 10px;border:1px solid #e8e1d7;text-align:right;">Rate</th>
              <th style="padding:8px 10px;border:1px solid #e8e1d7;text-align:right;">Base</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <p style="font-size:12px;color:#706458;margin:0;">View and update lead status/notes in your Roost <strong>/admin</strong> dashboard.</p>
      </div>
    `;

    const textLines = [
      `New Roost Hotel Linen Lead (${body.quoteType || "Quotation"})`,
      `Name / Property: ${customerName}`,
      `Phone: ${phone}`,
      `City: ${city}`,
      `Tier: ${body.tierBadge || ""}`,
      `Grand Total (incl. 5% GST): ${formatINR(Number(body.grandTotal || 0))}`,
      "",
      "Items:",
      ...items.map((it) => `- ${it.categoryName} | ${it.spec} | ${it.size} x ${it.qty} = ${formatINR(it.lineBase)}`),
    ].join("\n");

    await transporter.sendMail({
      from: `"Roost Hotel Linen" <${smtpUser}>`,
      to: notifyTo,
      subject: `New Roost Lead: ${customerName} (${city}) — ${formatINR(Number(body.grandTotal || 0))}`,
      text: textLines,
      html,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to send lead email" },
      { status: 500 }
    );
  }
}
