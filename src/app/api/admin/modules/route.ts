import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId");

    if (!courseId) {
      return NextResponse.json({ error: "Course ID is required." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("modules")
      .select("id,course_id,title,description,position,created_at")
      .eq("course_id", courseId)
      .order("position", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ modules: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Administrator authentication required." }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const body = await request.json();

    const courseId = String(body.course_id ?? "");
    const title = String(body.title ?? "").trim();
    const description = String(body.description ?? "").trim();
    const position = Number(body.position ?? 0);

    if (!courseId || !title || title.length > 160 || !Number.isInteger(position) || position < 0) {
      return NextResponse.json({ error: "Provide a valid course, module title and position." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("modules")
      .insert({ course_id: courseId, title, description, position })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ module: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Administrator authentication required." }, { status: 401 });
  }
}