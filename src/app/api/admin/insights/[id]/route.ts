import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const body = await request.json();

  const update: Record<string, unknown> = {};

  if (typeof body.title === "string") update.title = body.title.trim().slice(0, 200);

  if (typeof body.slug === "string") {
    const slug = body.slug.trim().toLowerCase();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return fail("Invalid article slug.");
    }

    update.slug = slug;
  }

  if (typeof body.excerpt === "string") update.excerpt = body.excerpt.slice(0, 1000) || null;
  if (typeof body.content === "string") update.content = body.content;
  if (typeof body.cover_image_url === "string") update.cover_image_url = body.cover_image_url || null;
  if (typeof body.category === "string") update.category = body.category.slice(0, 100) || null;

  if (Array.isArray(body.tags)) {
    update.tags = body.tags
      .filter((tag: unknown) => typeof tag === "string")
      .slice(0, 30);
  }

  if (typeof body.author_name === "string") update.author_name = body.author_name.slice(0, 120) || null;

  if (body.reading_time_minutes !== undefined) {
    update.reading_time_minutes = Math.max(
      1,
      Math.min(999, Number(body.reading_time_minutes) || 1)
    );
  }

  if (typeof body.is_featured === "boolean") update.is_featured = body.is_featured;
  if (typeof body.seo_title === "string") update.seo_title = body.seo_title.slice(0, 200) || null;
  if (typeof body.seo_description === "string") update.seo_description = body.seo_description.slice(0, 300) || null;
  if (Array.isArray(body.images)) update.images = body.images;

  if (["draft", "published", "archived"].includes(body.status)) {
    update.status = body.status;

    if (body.status === "published") {
      update.published_at = new Date().toISOString();
    }
  }

  const { data, error } = await supabase
    .from("blog_posts")
    .update(update)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    if (error.code === "23505") return fail("That article slug is already in use.");
    return fail(error.message);
  }

  if (!data) return fail("Article not found.", 404);

  return NextResponse.json({ item: data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { supabase } = await requireAdmin();
  const { id } = await params;

  const { data, error } = await supabase
    .from("blog_posts")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return fail(error.message);
  if (!data) return fail("Article not found.", 404);

  return NextResponse.json({ success: true });
}