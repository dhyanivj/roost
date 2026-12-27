import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";
import { LeadStatus, deleteInquiryLead, updateInquiryLead } from "@/lib/ratesService";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await req.json()) as { status?: LeadStatus; adminNote?: string };
    const updates: { status?: LeadStatus; adminNote?: string } = {};
    if (body.status !== undefined) updates.status = body.status;
    if (body.adminNote !== undefined) updates.adminNote = String(body.adminNote);

    await updateInquiryLead(id, updates);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update lead." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    await deleteInquiryLead(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete lead." },
      { status: 500 }
    );
  }
}
