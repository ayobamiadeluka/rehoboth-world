
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("consultancy_content")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ item: data });
}

export async function PATCH(request: NextRequest) {
  const { supabase, claims } = await requireAdmin();
  const body = await request.json();

  const allowedTextFields = [
    "founder_name",
    "founder_title",
    "headline",
    "introduction",
    "philosophy",
    "approach",
    "vision",
    "portrait_url",
    "banner_image_url",
    "cta_heading",
    "cta_text",
  ];

  const update: Record<string, unknown> = {
    id: 1,
    updated_by: claims.sub,
    updated_at: new Date().toISOString(),
  };

  for (const field of allowedTextFields) {
    if (typeof body[field] === "string") {
      update[field] = body[field].trim() || null;
    }
  }

  if (Array.isArray(body.focus_areas)) {
    update.focus_areas = body.focus_areas
      .filter(
        (area: unknown) =>
          typeof area === "object" &&
          area !== null &&
          typeof (area as { title?: unknown }).title === "string"
      )
      .slice(0, 20);
  }

  const { data, error } = await supabase
    .from("consultancy_content")
    .upsert(update, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ item: data });
}
    