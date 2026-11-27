import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const { supabase } = await requireAdmin();

  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose an image." }, { status: 400 });
  }

  if (file.size > 8 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Images must be 8 MB or smaller." },
      { status: 400 }
    );
  }

  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];

  if (!allowed.includes(file.type)) {
    return NextResponse.json(
      { error: "Use JPG, PNG, WebP or GIF." },
      { status: 400 }
    );
  }

  const extension = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `articles/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("insights-media")
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const { data } = supabase.storage
    .from("insights-media")
    .getPublicUrl(path);

  return NextResponse.json({
    path,
    url: data.publicUrl,
    name: file.name,
  });
}
