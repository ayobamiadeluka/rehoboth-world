import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const form = await request.formData();

  const organisation_name = String(form.get("organisation_name") || "").trim();
  const contact_name = String(form.get("contact_name") || "").trim();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const phone = String(form.get("phone") || "").trim();
  const website = String(form.get("website") || "").trim();
  const partnership_type = String(form.get("partnership_type") || "").trim();
  const proposal = String(form.get("proposal") || "").trim();
  const file = form.get("attachment");

  if (
    !organisation_name ||
    !contact_name ||
    !email ||
    !partnership_type ||
    !proposal
  ) {
    return NextResponse.json(
      { error: "Please complete all required fields." },
      { status: 400 }
    );
  }

  if (
    organisation_name.length > 180 ||
    contact_name.length > 140 ||
    email.length > 254 ||
    phone.length > 40 ||
    website.length > 300 ||
    partnership_type.length > 100 ||
    proposal.length > 6000
  ) {
    return NextResponse.json(
      { error: "One or more fields exceed the allowed length." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  if (website && !/^https?:\/\/.+/i.test(website)) {
    return NextResponse.json(
      { error: "Website must begin with https:// or http://." },
      { status: 400 }
    );
  }

  let attachmentPath: string | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE_SIZE || !allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Attachment must be a PDF, DOC or DOCX file under 5 MB." },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
    attachmentPath = `incoming/${randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("partnership-proposals")
      .upload(attachmentPath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "The attachment could not be uploaded. Please try again." },
        { status: 400 }
      );
    }
  }

  const { error } = await supabase.from("partnership_enquiries").insert({
    organisation_name,
    contact_name,
    email,
    phone: phone || null,
    website: website || null,
    partnership_type,
    proposal,
    attachment_url: attachmentPath,
    status: "new",
  });

  if (error) {
    if (attachmentPath) {
      await supabase.storage.from("partnership-proposals").remove([attachmentPath]);
    }

    return NextResponse.json(
      { error: "Your proposal could not be submitted. Please try again." },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { message: "Your partnership proposal has been submitted successfully." },
    { status: 201 }
  );
}