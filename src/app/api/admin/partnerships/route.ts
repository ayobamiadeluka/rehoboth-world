import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const { supabase } = await requireAdmin();

  const [{ data: content, error: contentError }, { data: enquiries, error: enquiriesError }] =
    await Promise.all([
      supabase.from("partnership_content").select("*").eq("id", 1).maybeSingle(),
      supabase.from("partnership_enquiries").select("*").order("created_at", { ascending: false }),
    ]);

  if (contentError || enquiriesError) {
    return NextResponse.json(
      { error: contentError?.message || enquiriesError?.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ content, enquiries: enquiries || [] });
}

export async function PATCH(request: NextRequest) {
  const { supabase, claims } = await requireAdmin();
  const body = await request.json();

  const fields = [
    "headline",
    "introduction",
    "collaboration_vision",
    "collaboration_approach",
    "cta_heading",
    "cta_text",
    "banner_image_url",
    "logo_image_url",
  ];

  const update: Record<string, unknown> = {
    id: 1,
    updated_by: claims.sub,
    updated_at: new Date().toISOString(),
  };

  for (const field of fields) {
    if (typeof body[field] === "string") {
      update[field] = body[field].trim() || null;
    }
  }

  if (Array.isArray(body.partnership_types)) {
    update.partnership_types = body.partnership_types
      .filter((item: unknown) => typeof item === "string")
      .map((item: string) => item.trim())
      .filter(Boolean)
      .slice(0, 20);
  }

  const { data, error } = await supabase
    .from("partnership_content")
    .upsert(update, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ content: data });
}