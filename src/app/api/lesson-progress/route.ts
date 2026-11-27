import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return NextResponse.json({ error: "Please sign in to update your learning progress." }, { status: 401 });
  }

  let body: { lessonId?: string; action?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.lessonId || typeof body.lessonId !== "string" || body.action !== "view") {
    return NextResponse.json(
      { error: "Lesson completion is awarded only after passing the lesson Arena." },
      { status: 403 }
    );
  }

  const rpcClient = supabase as unknown as {
    rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
  };
  const { data, error } = await rpcClient.rpc("record_lesson_view", {
    p_lesson_id: body.lessonId,
  });

  if (error) {
    return NextResponse.json({ error: error.message || "Could not record lesson activity." }, { status: 403 });
  }

  return NextResponse.json({ progress: data });
}
