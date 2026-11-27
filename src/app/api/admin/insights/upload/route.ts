import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const { supabase, claims } = await requireAdmin();
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Choose an image." },
      { status: 400 }
    );
  }

  if (file.size > 8 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Images must be 8 MB or smaller." },
      { status: 400 }
    );
  }

  const allowed = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  if (!allowed.includes(file.type)) {
    return NextResponse.json(
      { error: "Use JPG, PNG, WebP or GIF." },
      { status: 400 }
    );
  }

  const userId = String(claims.sub);
  const safeName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(-100);

  const path = `${userId}/${crypto.randomUUID()}-${safeName}`;

  const { error } = await supabase.storage
    .from("insights-media")
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    );
  }

  const { data } = supabase.storage
    .from("insights-media")
    .getPublicUrl(path);

  return NextResponse.json(
    { url: data.publicUrl, path },
    { status: 201 }
  );
}