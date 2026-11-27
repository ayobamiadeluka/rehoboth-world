
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: "Assignment ID is required." },
        { status: 400 }
      );
    }

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const instructions =
      typeof body.instructions === "string"
        ? body.instructions.trim()
        : "";

    const weight = Number(body.weight);

    if (!title) {
      return NextResponse.json(
        { error: "Assignment title is required." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(weight) || weight <= 0) {
      return NextResponse.json(
        { error: "Assignment weight must be greater than zero." },
        { status: 400 }
      );
    }

    if (typeof body.is_published !== "boolean") {
      return NextResponse.json(
        { error: "Publication status is invalid." },
        { status: 400 }
      );
    }

    let dueAt: string | null = null;

    if (body.due_at !== null && body.due_at !== "") {
      if (typeof body.due_at !== "string") {
        return NextResponse.json(
          { error: "Invalid submission deadline." },
          { status: 400 }
        );
      }

      const parsedDate = new Date(body.due_at);

      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { error: "Invalid submission deadline." },
          { status: 400 }
        );
      }

      dueAt = parsedDate.toISOString();
    }

    const { data, error } = await supabase
      .from("assignments")
      .update({
        title,
        instructions: instructions || null,
        weight,
        due_at: dueAt,
        is_published: body.is_published,
      })
      .eq("id", id)
      .select(
        "id, course_id, title, instructions, weight, due_at, is_published, created_at"
      )
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "Assignment not found or update not permitted." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      item: data,
      message: "Assignment updated successfully.",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not update assignment.";

    return NextResponse.json({ error: message }, { status: 403 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const { supabase } = await requireAdmin();
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Assignment ID is required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("assignments")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "Assignment not found or deletion not permitted." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Assignment and its associated submissions deleted.",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not delete assignment.";

    return NextResponse.json({ error: message }, { status: 403 });
  }
}
