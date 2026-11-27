import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const allowedStatuses = ["new", "contacted", "closed"] as const;

export async function GET() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("consultancy_enquiries")
    .select("id, name, email, service_type, message, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ enquiries: data || [] });
}

export async function PATCH(request: Request) {
  const { supabase } = await requireAdmin();

  try {
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.status || "");

    if (!id || !allowedStatuses.includes(status as (typeof allowedStatuses)[number])) {
      return Response.json(
        { error: "A valid enquiry ID and status are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("consultancy_enquiries")
      .update({ status })
      .eq("id", id)
      .select("id, name, email, service_type, message, status, created_at")
      .single();

    if (error) {
      return Response.json({ error: error.message }, { status: 400 });
    }

    return Response.json({ item: data });
  } catch {
    return Response.json(
      { error: "Unable to update this enquiry." },
      { status: 500 }
    );
  }
}