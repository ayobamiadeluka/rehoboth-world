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
    .order("created_at", { ascending: false });

  if (error) return fail(error.message, 500);

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const body = await request.json();

  const title = String(body.title ?? "").trim();
  const slug = String(body.slug ?? "").trim().toLowerCase();
  const content = String(body.content ?? "").trim();

  if (!title || !slug || !content) {
    return fail("Title, slug and article content are required.");
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return fail("Use lowercase letters, numbers and hyphens for the slug.");
  }

  const status = ["draft", "published", "archived"].includes(body.status)
    ? body.status
    : "draft";

  const publishedAt =
    status === "published"
      ? new Date().toISOString()
      : null;

  const payload = {
    title: title.slice(0, 200),
    slug,
    excerpt: String(body.excerpt ?? "").slice(0, 1000) || null,
    content,
    cover_image_url: String(body.cover_image_url ?? "") || null,
    category: String(body.category ?? "").slice(0, 100) || null,
    tags: Array.isArray(body.tags)
      ? body.tags.filter((tag: unknown) => typeof tag === "string").slice(0, 30)
      : [],
    author_name: String(body.author_name ?? "").slice(0, 120) || null,
    reading_time_minutes: Math.max(1, Math.min(999, Number(body.reading_time_minutes) || 1)),
    is_featured: Boolean(body.is_featured),
    seo_title: String(body.seo_title ?? "").slice(0, 200) || null,
    seo_description: String(body.seo_description ?? "").slice(0, 300) || null,
    images: Array.isArray(body.images) ? body.images : [],
    status,
    published_at: publishedAt,
  };

  const { data, error } = await supabase
    .from("blog_posts")
    .insert(payload)
    .select()
    .single();

  if (error) {
    if (error.code === "23505") return fail("That article slug is already in use.");
    return fail(error.message, 400);
  }

  return NextResponse.json({ item: data }, { status: 201 });
}
