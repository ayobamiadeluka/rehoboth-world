import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { supabase } = await requireAdmin();

    const { data, error } = await supabase
      .from("courses")
      .select("id,title,slug,short_description,description,thumbnail_url,price_kobo,access_duration_days,status,created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ courses: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Administrator authentication required." },
      { status: 401 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const body = await request.json();

    const title = String(body.title ?? "").trim();
    const slug = String(body.slug ?? "").trim().toLowerCase();
    const short_description = String(body.short_description ?? "").trim();
    const description = String(body.description ?? "").trim();
    const thumbnail_url = String(body.thumbnail_url ?? "").trim();
    const price_kobo = Number(body.price_kobo ?? 0);
    const access_duration_days = Number(body.access_duration_days ?? 90);

    if (!title || title.length > 160) {
      return NextResponse.json({ error: "Enter a course title of at most 160 characters." }, { status: 400 });
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return NextResponse.json({ error: "Use a valid URL slug, for example digital-marketing." }, { status: 400 });
    }

    if (!Number.isSafeInteger(price_kobo) || price_kobo < 0) {
      return NextResponse.json({ error: "Course price must be a non-negative whole number in kobo." }, { status: 400 });
    }

    if (!Number.isInteger(access_duration_days) || access_duration_days < 1 || access_duration_days > 3650) {
      return NextResponse.json({ error: "Access duration must be between 1 and 3650 days." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("courses")
      .insert({
        title,
        slug,
        short_description,
        description,
        thumbnail_url: thumbnail_url || null,
        price_kobo,
        access_duration_days,
        status: "draft"
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.code === "23505" ? "That course slug is already in use." : error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ course: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Administrator authentication required." },
      { status: 401 }
    );
  }
}