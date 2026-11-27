import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("blog_posts")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) return fail(error.message, 500);

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const body = await request.json();

  const title = String(body.title ?? "").trim();
  const slug = String(body.slug ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!title || !slug || !String(body.content ?? "").trim()) {
    return fail("Title, slug and article content are required.");
  }

  const status = ["draft", "published", "archived"].includes(body.status)
    ? body.status
    : "draft";

  const scheduledAt = body.scheduled_at || null;

  const { data, error } = await supabase
    .from("blog_posts")
    .insert({
      title,
      slug,
      excerpt: body.excerpt || null,
      content: String(body.content),
      cover_image_url: body.cover_image_url || null,
      category: body.category || null,
      tags: Array.isArray(body.tags) ? body.tags : [],
      author_name: body.author_name || null,
      reading_time_minutes: body.reading_time_minutes
        ? Number(body.reading_time_minutes)
        : null,
      is_featured: Boolean(body.is_featured),
      seo_title: body.seo_title || null,
      seo_description: body.seo_description || null,
      images: Array.isArray(body.images) ? body.images : [],
      scheduled_at: scheduledAt,
      status,
      published_at:
        status === "published"
          ? scheduledAt || new Date().toISOString()
          : null,
    })
    .select()
    .single();

  if (error) return fail(error.message);

  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const body = await request.json();

  if (!body.id) return fail("Article ID is required.");

  const title = String(body.title ?? "").trim();
  const slug = String(body.slug ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!title || !slug || !String(body.content ?? "").trim()) {
    return fail("Title, slug and article content are required.");
  }

  const status = ["draft", "published", "archived"].includes(body.status)
    ? body.status
    : "draft";

  const scheduledAt = body.scheduled_at || null;

  const { data, error } = await supabase
    .from("blog_posts")
    .update({
      title,
      slug,
      excerpt: body.excerpt || null,
      content: String(body.content),
      cover_image_url: body.cover_image_url || null,
      category: body.category || null,
      tags: Array.isArray(body.tags) ? body.tags : [],
      author_name: body.author_name || null,
      reading_time_minutes: body.reading_time_minutes
        ? Number(body.reading_time_minutes)
        : null,
      is_featured: Boolean(body.is_featured),
      seo_title: body.seo_title || null,
      seo_description: body.seo_description || null,
      images: Array.isArray(body.images) ? body.images : [],
      scheduled_at: scheduledAt,
      status,
      published_at:
        status === "published"
          ? scheduledAt || new Date().toISOString()
          : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", body.id)
    .select()
    .single();

  if (error) return fail(error.message);

  return NextResponse.json({ item: data });
}

export async function DELETE(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const body = await request.json();

  if (!body.id) return fail("Article ID is required.");

  const { error } = await supabase
    .from("blog_posts")
    .delete()
    .eq("id", body.id);

  if (error) return fail(error.message);

  return NextResponse.json({ success: true });
}
