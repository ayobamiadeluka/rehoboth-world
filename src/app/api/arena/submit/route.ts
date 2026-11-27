import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return NextResponse.json({ error: "Please sign in before submitting the Arena." }, { status: 401 });
  }

  let body: { assessmentId?: string; answers?: Record<string, number> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  if (
    !body.assessmentId ||
    typeof body.assessmentId !== "string" ||
    !body.answers ||
    typeof body.answers !== "object" ||
    Array.isArray(body.answers)
  ) {
    return NextResponse.json({ error: "Assessment and answers are required." }, { status: 400 });
  }

  const rpcClient = supabase as unknown as {
    rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
  };
  const { data, error } = await rpcClient.rpc("submit_lesson_arena", {
    p_assessment_id: body.assessmentId,
    p_answers: body.answers,
  });

  if (error) {
    return NextResponse.json({ error: error.message || "The Arena could not be submitted." }, { status: 400 });
  }

  return NextResponse.json({ result: data });
}
