import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function sendAnnouncement(formData: FormData) {
  "use server";
  const { supabase } = await requireAdmin();
  const title = String(formData.get("title") || "").trim();
  const message = String(formData.get("message") || "").trim();
  const recipient = String(formData.get("recipient_id") || "").trim();

  if (!title || !message || title.length > 160 || message.length > 5000) {
    throw new Error("Enter a title and message within the allowed length.");
  }

  let recipientId: string | null = null;
  if (recipient) {
    const { data: student } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", recipient)
      .eq("role", "student")
      .maybeSingle();
    if (!student) throw new Error("The selected student was not found.");
    recipientId = student.id;
  }

  const { error } = await supabase.from("notifications").insert({
    recipient_id: recipientId,
    title,
    message,
    notification_type: "announcement",
    course_id: null,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin/notifications");
  revalidatePath("/dashboard");
}

export default async function AdminNotificationsPage() {
  const { supabase } = await requireAdmin();
  const [
    { data: students },
    { data: notifications, error },
  ] = await Promise.all([
    supabase.from("profiles").select("id,full_name").eq("role", "student").order("full_name"),
    supabase
      .from("notifications")
      .select("id,recipient_id,title,message,notification_type,created_at")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const studentNames = new Map((students || []).map((item) => [item.id, item.full_name]));

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin/dashboard" className="text-sm font-bold text-[#8b6aa2]">
          â† Back to administration
        </Link>
        <h1 className="mt-5 text-3xl font-black text-[#321039]">Notifications and announcements</h1>
        <p className="mt-2 text-sm text-gray-500">
          Send a platform-wide announcement or a private message to one student.
        </p>

        <form action={sendAnnouncement} className="mt-7 grid gap-4 rounded-2xl border border-[#eee7f3] bg-white p-6 shadow-sm">
          <label className="grid gap-2 text-sm font-bold text-[#321039]">
            Announcement title
            <input name="title" required maxLength={160} className="rounded-xl border border-[#e5dce9] p-3 font-normal" placeholder="Important platform update" />
          </label>
          <label className="grid gap-2 text-sm font-bold text-[#321039]">
            Message
            <textarea name="message" required maxLength={5000} rows={5} className="rounded-xl border border-[#e5dce9] p-3 font-normal" placeholder="Write your announcement..." />
          </label>
          <label className="grid gap-2 text-sm font-bold text-[#321039]">
            Recipient
            <select name="recipient_id" defaultValue="" className="rounded-xl border border-[#e5dce9] bg-white p-3 font-normal">
              <option value="">All students</option>
              {(students || []).map((student) => (
                <option key={student.id} value={student.id}>
                  {student.full_name || "Unnamed student"}
                </option>
              ))}
            </select>
          </label>
          <button className="w-fit rounded-xl bg-[#48144f] px-6 py-3 text-sm font-bold text-white">
            Send announcement
          </button>
        </form>

        <section className="mt-9">
          <h2 className="text-xl font-black text-[#321039]">Recent notifications</h2>
          {error ? (
            <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error.message}</p>
          ) : (
            <div className="mt-4 space-y-3">
              {(notifications || []).map((item) => (
                <article key={item.id} className="rounded-xl border border-[#eee7f3] bg-white p-5">
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-bold text-[#321039]">{item.title}</h3>
                    <span className="text-xs text-gray-400">
                      {new Date(item.created_at).toLocaleString("en-NG")}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{item.message}</p>
                  <p className="mt-3 text-xs font-semibold text-[#8b6aa2]">
                    {item.recipient_id
                      ? `To: ${studentNames.get(item.recipient_id) || "Student"}`
                      : "To: All students"}
                  </p>
                </article>
              ))}
              {!notifications?.length && (
                <p className="rounded-xl border border-dashed border-[#d9c9e0] p-8 text-center text-sm text-gray-500">
                  No announcements have been sent yet.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}