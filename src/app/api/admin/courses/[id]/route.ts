import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();

    const allowed = [
      "title",
      "slug",
      "short_description",
      "description",
      "thumbnail_url",
      "price_kobo",
      "access_duration_days",
      "status"
    ] as const;

    const update: Record<string, unknown> = {};

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(body, key)) {
        update[key] = body[key];
      }
    }

    if (typeof update.title === "string") {
      const title = update.title.trim();
      if (!title || title.length > 160) {
        return NextResponse.json({ error: "Invalid course title." }, { status: 400 });
      }
      update.title = title;
    }

    if (typeof update.slug === "string") {
      const slug = update.slug.trim().toLowerCase();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        return NextResponse.json({ error: "Invalid course slug." }, { status: 400 });
      }
      update.slug = slug;
    }

    if ("price_kobo" in update) {
      const price = Number(update.price_kobo);
      if (!Number.isSafeInteger(price) || price < 0) {
        return NextResponse.json({ error: "Invalid price in kobo." }, { status: 400 });
      }
      update.price_kobo = price;
    }

    if ("access_duration_days" in update) {
      const days = Number(update.access_duration_days);
      if (!Number.isInteger(days) || days < 1 || days > 3650) {
        return NextResponse.json({ error: "Invalid access duration." }, { status: 400 });
      }
      update.access_duration_days = days;
    }

    if ("status" in update && !["draft", "published", "archived"].includes(String(update.status))) {
      return NextResponse.json({ error: "Invalid course status." }, { status: 400 });
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "No valid changes supplied." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("courses")
      .update(update)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.code === "23505" ? "That slug is already in use." : error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ course: data });
  } catch {
    return NextResponse.json({ error: "Administrator authentication required." }, { status: 401 });
  }
}