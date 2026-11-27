import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const code = new URL(request.url).searchParams.get("code")?.trim();

  if (!code || code.length > 160) {
    return NextResponse.json(
      { valid: false, message: "Enter a valid certificate verification code." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_course_certificate", {
    p_code: code,
  });

  if (error) {
    return NextResponse.json(
      { valid: false, message: "Certificate verification is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const record = Array.isArray(data) ? data[0] : data;

  if (!record?.is_valid) {
    return NextResponse.json(
      { valid: false, message: "No matching certificate was found." },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      valid: true,
      certificate: {
        learner_name: record.learner_name,
        course_title: record.course_title,
        final_score: record.final_score,
        issued_at: record.issued_at,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}