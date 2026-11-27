import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

type Context = { params: Promise<{ id: string }> };

const allowedStatuses = [
  "new",
  "under_review",
  "contacted",
  "accepted",
  "declined",
  "closed",
];

export async function PATCH(request: NextRequest, context: Context) {
  const { supabase } = await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const update: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    reviewed_at: new Date().toISOString(),
  };

  if (typeof body.status === "string") {
    if (!allowedStatuses.includes(body.status)) {
      return NextResponse.json({ error: "Invalid proposal status." }, { status: 400 });
    }
    update.status = body.status;
  }

  if (typeof body.admin_notes === "string") {
    update.admin_notes = body.admin_notes.slice(0, 5000);
  }

  const { data, error } = await supabase
    .from("partnership_enquiries")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ item: data });
}

export async function GET(
  _request: NextRequest,
  context: Context
) {
  const { supabase } = await requireAdmin();
  const { id } = await context.params;

  const { data, error } = await supabase
    .from("partnership_enquiries")
    .select("attachment_url")
    .eq("id", id)
    .maybeSingle();

  if (error || !data?.attachment_url) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  const { data: signed, error: signedError } = await supabase.storage
    .from("partnership-proposals")
    .createSignedUrl(data.attachment_url, 300);

  if (signedError || !signed?.signedUrl) {
    return NextResponse.json({ error: "Could not open attachment." }, { status: 400 });
  }

  return NextResponse.redirect(signed.signedUrl);
}