import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const lessonId = new URL(request.url).searchParams.get("lessonId");
    if (!lessonId) return NextResponse.json({ error: "A lesson ID is required." }, { status: 400 });

    const rpcClient = supabase as unknown as {
      rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
    };
    const { data, error } = await rpcClient.rpc("admin_get_lesson_arena", {
      p_lesson_id: lessonId,
    });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Administrator access required." },
      { status: 403 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    let body: {
      lessonId?: string;
      title?: string;
      questions?: Array<{
        prompt: string;
        options: string[];
        correctOptionIndex: number;
        explanation?: string;
      }>;
      isPublished?: boolean;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid Arena details." }, { status: 400 });
    }

    if (!body.lessonId || !body.title || !Array.isArray(body.questions)) {
      return NextResponse.json({ error: "Lesson, title and questions are required." }, { status: 400 });
    }

    const rpcClient = supabase as unknown as {
      rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
    };
    const { data, error } = await rpcClient.rpc("admin_save_lesson_arena", {
      p_lesson_id: body.lessonId,
      p_title: body.title,
      p_questions: body.questions,
      p_is_published: body.isPublished === true,
    });

    if (error) throw error;
    return NextResponse.json({ result: data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save the Arena." },
      { status: 400 }
    );
  }
}
