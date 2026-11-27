import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const moduleId = searchParams.get("moduleId");

    if (!moduleId) {
      return NextResponse.json({ error: "Module ID is required." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("lessons")
      .select("id,module_id,title,content,youtube_url,resources,position,is_preview,created_at")
      .eq("module_id", moduleId)
      .order("position", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ lessons: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Administrator authentication required." }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const body = await request.json();

    const moduleId = String(body.module_id ?? "");
    const title = String(body.title ?? "").trim();
    const content = String(body.content ?? "").trim();
    const youtubeUrl = String(body.youtube_url ?? "").trim();
    const position = Number(body.position ?? 0);
    const isPreview = body.is_preview === true;

    let resources: unknown = body.resources ?? [];

    if (typeof resources === "string") {
      try {
        resources = JSON.parse(resources);
      } catch {
        return NextResponse.json({ error: "Resources must contain valid JSON." }, { status: 400 });
      }
    }

    if (!Array.isArray(resources)) {
      return NextResponse.json({ error: "Resources must be a JSON array." }, { status: 400 });
    }

    if (!moduleId || !title || title.length > 160 || !Number.isInteger(position) || position < 0) {
      return NextResponse.json({ error: "Provide a valid module, lesson title and position." }, { status: 400 });
    }

    if (youtubeUrl && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(youtubeUrl)) {
      return NextResponse.json({ error: "Enter a valid HTTPS YouTube URL." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("lessons")
      .insert({
        module_id: moduleId,
        title,
        content,
        youtube_url: youtubeUrl || null,
        resources,
        position,
        is_preview: isPreview
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ lesson: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Administrator authentication required." }, { status: 401 });
  }
}