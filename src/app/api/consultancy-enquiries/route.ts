
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      return Response.json(
        { error: "Please log in to submit a consultancy enquiry." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const serviceType = String(body.service_type || "").trim();
    const message = String(body.message || "").trim();

    if (!name || !email || !serviceType || !message) {
      return Response.json(
        { error: "Please complete all required fields." },
        { status: 400 }
      );
    }

    if (name.length > 120 || email.length > 254) {
      return Response.json(
        { error: "Your name or email address is too long." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (serviceType.length > 120 || message.length > 5000) {
      return Response.json(
        { error: "Please shorten your enquiry and try again." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("consultancy_enquiries")
      .insert({
        name,
        email,
        service_type: serviceType,
        message,
        status: "new",
      });

    if (error) {
      console.error("Consultancy enquiry error:", error.message);

      return Response.json(
        { error: "We could not submit your enquiry. Please try again." },
        { status: 500 }
      );
    }

    return Response.json(
      {
        success: true,
        message: "Your enquiry has been submitted successfully.",
      },
      { status: 201 }
    );
  } catch {
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
