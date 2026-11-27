
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import "../courses/learning.css";

export const dynamic = "force-dynamic";

type DashboardProps = {
  searchParams: Promise<{ profile?: string; assignment?: string }>;
};

type Course = {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  thumbnail_url: string | null;
};

type Enrollment = {
  id: string;
  course_id: string;
  status: string;
  expires_at: string | null;
  created_at: string;
  courses: Course | Course[] | null;
};

type Notification = {
  id: string;
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
};

type Certificate = {
  id: string;
  course_id: string;
  verification_code: string;
  final_score: number;
  issued_at: string;
  certificate_url: string | null;
  courses: { title: string } | { title: string }[] | null;
};

type Assignment = {
  id: string;
  course_id: string;
  title: string;
  instructions: string | null;
  due_at: string | null;
  weight: number | null;
};

type Submission = {
  id: string;
  assignment_id: string;
  status: string;
  score: number | null;
  feedback: string | null;
  submitted_at: string | null;
};

type Subscription = {
  id: string;
  status: string;
  starts_at: string | null;
  expires_at: string | null;
  subscription_plans:
    | {
        name: string;
        description: string | null;
        duration_days: number | null;
        price_kobo: number | null;
      }
    | {
        name: string;
        description: string | null;
        duration_days: number | null;
        price_kobo: number | null;
      }[]
    | null;
};

type Payment = {
  id: string;
  amount_kobo: number;
  status: string;
  created_at: string;
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Not set";

  return new Date(value).toLocaleDateString("en-NG", {
    dateStyle: "medium",
  });
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(value || 0) / 100);
}

function getRelatedTitle(
  value: { title: string } | { title: string }[] | null
) {
  return Array.isArray(value)
    ? value[0]?.title || "Course"
    : value?.title || "Course";
}

export default async function StudentDashboard({
  searchParams,
}: DashboardProps) {
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError || !authData.user) redirect("/login");

  const userId = authData.user.id;
  const params = await searchParams;

  async function saveProfile(formData: FormData) {
    "use server";

    const client = await createClient();
    const { data } = await client.auth.getUser();

    if (!data.user) redirect("/login");

    const full_name = String(
      formData.get("full_name") || ""
    ).trim();

    const phone = String(formData.get("phone") || "").trim();
    const bio = String(formData.get("bio") || "").trim();

    if (
      !full_name ||
      full_name.length > 120 ||
      phone.length > 40 ||
      bio.length > 1000
    ) {
      redirect("/dashboard?profile=profile-error");
    }

    const { error } = await client
      .from("profiles")
      .update({ full_name, phone, bio })
      .eq("id", data.user.id);

    if (error) redirect("/dashboard?profile=profile-error");

    revalidatePath("/dashboard");
    redirect("/dashboard?profile=updated");
  }

  async function uploadProfilePhoto(formData: FormData) {
    "use server";

    const client = await createClient();
    const { data } = await client.auth.getUser();

    if (!data.user) redirect("/login");

    const file = formData.get("avatar");

    if (
      !(file instanceof File) ||
      file.size === 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      redirect("/dashboard?profile=photo-error");
    }

    const extensions: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    const extension = extensions[file.type];

    if (!extension) redirect("/dashboard?profile=photo-error");

    const filePath = `${data.user.id}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await client.storage
      .from("profile-avatars")
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) redirect("/dashboard?profile=photo-error");

    const { error: updateError } = await client
      .from("profiles")
      .update({ avatar_url: filePath })
      .eq("id", data.user.id);

    if (updateError) {
      await client.storage
        .from("profile-avatars")
        .remove([filePath]);

      redirect("/dashboard?profile=photo-error");
    }

    revalidatePath("/dashboard");
    redirect("/dashboard?profile=photo-uploaded");
  }

  async function submitAssignment(formData: FormData) {
    "use server";

    const client = await createClient();
    const { data: auth } = await client.auth.getUser();

    if (!auth.user) redirect("/login");

    const assignmentId = String(
      formData.get("assignment_id") || ""
    );

    const submissionText = String(
      formData.get("submission_text") || ""
    ).trim();

    const submissionUrl = String(
      formData.get("submission_url") || ""
    ).trim();

    if (
      !assignmentId ||
      (!submissionText && !submissionUrl) ||
      submissionText.length > 10000 ||
      submissionUrl.length > 2000
    ) {
      redirect("/dashboard?assignment=error");
    }

    if (submissionUrl) {
      try {
        const parsedUrl = new URL(submissionUrl);

        if (
          parsedUrl.protocol !== "https:" &&
          parsedUrl.protocol !== "http:"
        ) {
          redirect("/dashboard?assignment=error");
        }
      } catch {
        redirect("/dashboard?assignment=error");
      }
    }

    const { data: assignment } = await client
      .from("assignments")
      .select("id,course_id,is_published,due_at")
      .eq("id", assignmentId)
      .eq("is_published", true)
      .maybeSingle();

    if (!assignment) redirect("/dashboard?assignment=error");

    if (
      assignment.due_at &&
      new Date(assignment.due_at) < new Date()
    ) {
      redirect("/dashboard?assignment=closed");
    }

    const { data: enrollment } = await client
      .from("enrollments")
      .select("id,expires_at,starts_at")
      .eq("student_id", auth.user.id)
      .eq("course_id", assignment.course_id)
      .eq("status", "active")
      .lte("starts_at", new Date().toISOString())
      .maybeSingle();

    if (
      !enrollment ||
      (enrollment.expires_at &&
        new Date(enrollment.expires_at) <= new Date())
    ) {
      redirect("/dashboard?assignment=error");
    }

    const { data: existingSubmission } = await client
      .from("submissions")
      .select("id")
      .eq("assignment_id", assignmentId)
      .eq("student_id", auth.user.id)
      .maybeSingle();

    if (existingSubmission) {
      redirect("/dashboard?assignment=already-submitted");
    }

    const { error } = await client.from("submissions").insert({
      assignment_id: assignmentId,
      student_id: auth.user.id,
      submission_text: submissionText || null,
      submission_url: submissionUrl || null,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    });

    if (error) redirect("/dashboard?assignment=error");

    revalidatePath("/dashboard");
    redirect("/dashboard?assignment=submitted");
  }

  const [
    { data: profile },
    { data: enrollments, error: enrollmentError },
    { data: notifications },
    { data: certificates },
    { data: subscriptions },
    { data: payments },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name,phone,bio,avatar_url")
      .eq("id", userId)
      .maybeSingle(),

    supabase
      .from("enrollments")
      .select(
        "id,course_id,status,expires_at,created_at,courses(id,title,slug,short_description,thumbnail_url)"
      )
      .eq("student_id", userId)
      .order("created_at", { ascending: false }),

    supabase
      .from("notifications")
      .select("id,title,message,created_at,is_read")
      .or(`recipient_id.is.null,recipient_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(50),

    supabase
      .from("certificates")
      .select(
        "id,course_id,verification_code,final_score,issued_at,certificate_url,courses(title)"
      )
      .eq("student_id", userId)
      .order("issued_at", { ascending: false }),

    supabase
      .from("subscriptions")
      .select(
        "id,status,starts_at,expires_at,subscription_plans(name,description,duration_days,price_kobo)"
      )
      .eq("student_id", userId)
      .order("created_at", { ascending: false }),

    supabase
      .from("payments")
      .select("id,amount_kobo,status,created_at")
      .eq("student_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const name =
    profile?.full_name ||
    authData.user.email?.split("@")[0] ||
    "Student";

  const now = new Date();

  const enrollmentRows = (enrollments || []) as unknown as Enrollment[];
  const notificationRows = (notifications || []) as Notification[];
  const certificateRows = (certificates || []) as unknown as Certificate[];
  const subscriptionRows = (subscriptions || []) as unknown as Subscription[];
  const paymentRows = (payments || []) as unknown as Payment[];

  const courseIds = [
    ...new Set(
      enrollmentRows.map((item) => item.course_id).filter(Boolean)
    ),
  ];

  const progressByCourse: Record<
    string,
    { total: number; completed: number }
  > = {};

  let completedLessons = 0;
  let totalLessons = 0;

  let attemptRows: Array<{
    id: string;
    score: number | null;
  }> = [];

  let assignmentRows: Assignment[] = [];
  let submissionRows: Submission[] = [];

  if (courseIds.length) {
    const { data: modules } = await supabase
      .from("modules")
      .select("id,course_id")
      .in("course_id", courseIds);

    const moduleCourse = new Map(
      (modules || []).map((item) => [item.id, item.course_id])
    );

    const moduleIds = (modules || []).map((item) => item.id);

    if (moduleIds.length) {
      const { data: lessons } = await supabase
        .from("lessons")
        .select("id,module_id")
        .in("module_id", moduleIds);

      const lessonCourse = new Map(
        (lessons || []).map((item) => [
          item.id,
          moduleCourse.get(item.module_id),
        ])
      );

      const lessonIds = (lessons || []).map((item) => item.id);

      for (const lesson of lessons || []) {
        const courseId = lessonCourse.get(lesson.id);

        if (courseId) {
          progressByCourse[courseId] ??= {
            total: 0,
            completed: 0,
          };

          progressByCourse[courseId].total += 1;
        }
      }

      totalLessons = (lessons || []).length;

      if (lessonIds.length) {
        const { data: progress } = await supabase
          .from("lesson_progress")
          .select("lesson_id,completed_at")
          .eq("student_id", userId)
          .in("lesson_id", lessonIds);

        for (const item of progress || []) {
          const courseId = lessonCourse.get(item.lesson_id);

          if (courseId && item.completed_at) {
            completedLessons += 1;

            progressByCourse[courseId] ??= {
              total: 0,
              completed: 0,
            };

            progressByCourse[courseId].completed += 1;
          }
        }
      }
    }

    const [{ data: attempts }, { data: assignments }] =
      await Promise.all([
        supabase
          .from("assessment_attempts")
          .select("id,score")
          .eq("student_id", userId)
          .order("submitted_at", { ascending: false })
          .limit(100),

        supabase
          .from("assignments")
          .select(
            "id,course_id,title,instructions,due_at,weight"
          )
          .in("course_id", courseIds)
          .eq("is_published", true)
          .order("created_at", { ascending: false }),
      ]);

    attemptRows = (attempts || []) as typeof attemptRows;
    assignmentRows = (assignments || []) as Assignment[];

    if (assignmentRows.length) {
      const { data: submissions } = await supabase
        .from("submissions")
        .select(
          "id,assignment_id,status,score,feedback,submitted_at"
        )
        .eq("student_id", userId)
        .in(
          "assignment_id",
          assignmentRows.map((item) => item.id)
        );

      submissionRows = (submissions || []) as Submission[];
    }
  }

  const overallProgress = totalLessons
    ? Math.round((completedLessons / totalLessons) * 100)
    : 0;

  const scoredAttempts = attemptRows.filter(
    (item) => item.score !== null
  );

  const averageScore = scoredAttempts.length
    ? Math.round(
        scoredAttempts.reduce(
          (sum, item) => sum + Number(item.score || 0),
          0
        ) / scoredAttempts.length
      )
    : null;

  const unreadCount = notificationRows.filter(
    (item) => !item.is_read
  ).length;

  const profileCompletion = [
    profile?.full_name,
    profile?.phone,
    profile?.bio,
    profile?.avatar_url,
  ].filter((value) => !!value?.trim()).length * 25;

  let avatarUrl: string | null = null;

  if (profile?.avatar_url) {
    const { data } = await supabase.storage
      .from("profile-avatars")
      .createSignedUrl(profile.avatar_url, 3600);

    avatarUrl = data?.signedUrl || null;
  }

  const initials = name
  .split(" ")
  .filter(Boolean)
  .slice(0, 2)
  .map((part: string) => part[0].toUpperCase())
  .join("");

  const profileMessages: Record<string, string> = {
    updated: "Your profile was updated successfully.",
    "photo-uploaded": "Your profile photo was uploaded successfully.",
    "profile-error":
      "Could not update your profile. Please check your details and try again.",
    "photo-error":
      "Photo upload failed. Use a JPG, PNG or WebP image under 5 MB.",
  };

  const assignmentMessages: Record<string, string> = {
    submitted: "Your assignment was submitted successfully.",
    error:
      "We could not submit your assignment. Check your enrolment and submission details.",
    closed: "This assignment is closed because its deadline has passed.",
    "already-submitted":
      "You have already submitted this assignment.",
  };

  return (
    <main className="rw-learning space-y-8">
      <section className="rw-dashboard-heading">
        <div>
          <p className="rw-eyebrow">RECHOBOTHWORLD / STUDENT</p>
          <h1>Hello, {name}</h1>
          <p>Your learning space is ready. Pick up where you left off.</p>
        </div>

        <form action="/auth/signout" method="post">
          <button className="rw-signout" type="submit">
            Sign out
          </button>
        </form>
      </section>

      <nav
        aria-label="Student dashboard sections"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      >
        {[
          ["Notifications", `${unreadCount} unread`, "#notifications"],
          ["Analytics", `${overallProgress}% progress`, "#analytics"],
          ["Certificates", `${certificateRows.length} earned`, "#certificates"],
          ["Assignments", `${assignmentRows.length} available`, "#assignments"],
          ["Course reviews", "Share course feedback", "/student/reviews"],
          ["Subscriptions", `${subscriptionRows.length} records`, "#subscriptions"],
        ].map(([title, detail, href]) => (
          <a
            key={title}
            href={href}
            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-purple-400 hover:shadow-sm"
          >
            <span className="block font-semibold text-slate-900">
              {title}
            </span>
            <span className="mt-1 block text-sm text-slate-500">
              {detail}
            </span>
          </a>
        ))}
      </nav>

      <section className="rw-learning-section" id="profile">
        <div className="mb-6">
          <p className="rw-eyebrow">STUDENT ACCOUNT</p>
          <h2 className="text-2xl font-bold text-slate-900">My Profile</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your personal account information and student identity.
          </p>
        </div>

        {params.profile && profileMessages[params.profile] && (
          <p role="status" className="rw-notice mt-4">
            {profileMessages[params.profile]}
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.5fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-purple-100 bg-purple-50 text-3xl font-bold text-purple-800">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`${name}'s profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials || "S"
                )}
              </div>

              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {name}
              </h3>

              <p className="mt-1 break-all text-sm text-slate-500">
                {authData.user.email || "Email unavailable"}
              </p>

              <span className="mt-3 rounded-full bg-green-50 px-4 py-1 text-xs font-semibold text-green-700">
                Student account
              </span>
            </div>

            <div className="mt-6 w-full space-y-4 border-t border-slate-100 pt-5 text-left">
              <h4 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                Your account details
              </h4>

              <div>
                <p className="text-xs text-slate-400">Full name</p>
                <p className="font-semibold text-slate-800">
                  {profile?.full_name || name}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Email address</p>
                <p className="break-all font-semibold text-slate-800">
                  {authData.user.email || "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Phone number</p>
                <p className="font-semibold text-slate-800">
                  {profile?.phone || "Not added yet"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">About you</p>
                <p className="whitespace-pre-wrap font-semibold text-slate-800">
                  {profile?.bio || "You haven't added a biography yet."}
                </p>
              </div>
            </div>

            <div className="mt-7 border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">
                  Profile completion
                </span>
                <strong className="text-sm text-purple-700">
                  {profileCompletion}%
                </strong>
              </div>

              <div
                className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={profileCompletion}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Profile completion"
              >
                <div
                  className="h-full rounded-full bg-purple-700"
                  style={{ width: `${profileCompletion}%` }}
                />
              </div>
            </div>

            <form
              action={uploadProfilePhoto}
              className="mt-6 border-t border-slate-100 pt-5"
            >
              <label className="block text-sm font-semibold text-slate-800">
                Update profile photo
                <input
                  required
                  name="avatar"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="mt-3 block w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </label>

              <p className="mt-2 text-xs text-slate-500">
                JPG, PNG or WebP. Maximum 5 MB.
              </p>

              <button type="submit" className="rw-button mt-4 w-full">
                Upload new photo
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="rw-eyebrow">PERSONAL DETAILS</p>
            <h3 className="text-xl font-bold text-slate-900">
              Edit your information
            </h3>

            <form action={saveProfile} className="mt-6 grid gap-5">
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Full name
                <input
                  name="full_name"
                  required
                  maxLength={120}
                  defaultValue={profile?.full_name || ""}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-normal outline-none focus:border-purple-500 focus:bg-white"
                />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Email address
                <input
                  type="email"
                  disabled
                  value={authData.user.email || ""}
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 p-3.5 font-normal text-slate-500"
                />
                <span className="text-xs font-normal text-slate-400">
                  Your login email is managed by your account settings.
                </span>
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Phone number
                <input
                  name="phone"
                  type="tel"
                  maxLength={40}
                  defaultValue={profile?.phone || ""}
                  placeholder="Enter your phone number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-normal outline-none focus:border-purple-500 focus:bg-white"
                />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                About me
                <textarea
                  name="bio"
                  rows={5}
                  maxLength={1000}
                  defaultValue={profile?.bio || ""}
                  placeholder="Tell us about yourself, your interests and learning goals..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-normal outline-none focus:border-purple-500 focus:bg-white"
                />
              </label>

              <button type="submit" className="rw-button w-full sm:w-auto">
                Save profile changes
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="rw-learning-section" id="notifications">
        <div className="rw-section-heading">
          <div>
            <p className="rw-eyebrow">UPDATES</p>
            <h2>
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 text-sm font-semibold text-purple-700">
                  {unreadCount} unread
                </span>
              )}
            </h2>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          {notificationRows.length ? (
            <ul className="space-y-4">
              {notificationRows.map((item) => (
                <li
                  key={item.id}
                  className="border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <span className="text-xs text-slate-400">
                      {item.is_read ? "Read" : "Unread"}
                    </span>
                  </div>

                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                    {item.message}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {new Date(item.created_at).toLocaleString("en-NG")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              No notifications yet. Course announcements will appear here.
            </p>
          )}
        </div>
      </section>

      <section className="rw-learning-section" id="analytics">
        <div className="rw-section-heading">
          <div>
            <p className="rw-eyebrow">YOUR PERFORMANCE</p>
            <h2>Learning Analytics</h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Enrolments", enrollmentRows.length],
            ["Lessons completed", completedLessons],
            ["Overall progress", `${overallProgress}%`],
            [
              "Average assessment score",
              averageScore === null ? "—" : `${averageScore}%`,
            ],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold">Course progress</h3>

          <div className="mt-4 space-y-5">
            {enrollmentRows.map((enrollment) => {
              const course = Array.isArray(enrollment.courses)
                ? enrollment.courses[0]
                : enrollment.courses;

              if (!course) return null;

              const stats = progressByCourse[course.id] || {
                total: 0,
                completed: 0,
              };

              const percent = stats.total
                ? Math.round((stats.completed / stats.total) * 100)
                : 0;

              return (
                <div key={enrollment.id}>
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-semibold">{course.title}</span>
                    <span className="text-slate-500">
                      {stats.completed}/{stats.total} lessons · {percent}%
                    </span>
                  </div>

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-purple-700"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {!enrollmentRows.length && (
              <p className="text-sm text-slate-500">
                Your course activity will appear after enrolment.
              </p>
            )}
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Assessment attempts recorded: {attemptRows.length}.
            Average score is calculated from recorded assessment scores.
          </p>
        </div>
      </section>

      <section className="rw-learning-section" id="certificates">
        <div className="rw-section-heading">
          <div>
            <p className="rw-eyebrow">ACHIEVEMENTS</p>
            <h2>Certificates</h2>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {certificateRows.map((certificate) => (
            <article
              key={certificate.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-purple-700">
                Course certificate
              </p>

              <h3 className="mt-2 font-bold text-slate-900">
                {getRelatedTitle(certificate.courses)}
              </h3>

              <p className="mt-2 text-sm text-slate-600">
                Final score: {certificate.final_score}%
              </p>

              <p className="text-sm text-slate-600">
                Issued: {formatDate(certificate.issued_at)}
              </p>

              <p className="mt-3 break-all text-xs text-slate-500">
                Verification code: {certificate.verification_code}
              </p>

              <div className="mt-4 flex flex-wrap gap-4">
                <Link
                  className="rw-primary-link"
                  href={`/verify-certificate?code=${encodeURIComponent(
                    certificate.verification_code
                  )}`}
                >
                  Verify certificate →
                </Link>

                {certificate.certificate_url && (
                  <a
                    className="rw-primary-link"
                    href={certificate.certificate_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View certificate →
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        {!certificateRows.length && (
          <div className="rw-empty">
            <h3>Your achievements will appear here</h3>
            <p>
              Certificates will be displayed after they have been officially issued.
            </p>
          </div>
        )}
      </section>

      <section className="rw-learning-section" id="assignments">
        <div className="rw-section-heading">
          <div>
            <p className="rw-eyebrow">COURSEWORK</p>
            <h2>Assignments and Projects</h2>
          </div>
        </div>

        {params.assignment && assignmentMessages[params.assignment] && (
          <p role="status" className="rw-notice mt-4">
            {assignmentMessages[params.assignment]}
          </p>
        )}

        <div className="space-y-4">
          {assignmentRows.map((assignment) => {
            const submission = submissionRows.find(
              (item) => item.assignment_id === assignment.id
            );

            const course = enrollmentRows
              .map((item) =>
                Array.isArray(item.courses)
                  ? item.courses[0]
                  : item.courses
              )
              .find((item) => item?.id === assignment.course_id);

            const isClosed =
              !!assignment.due_at &&
              new Date(assignment.due_at) < now;

            return (
              <article
                key={assignment.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {assignment.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {course?.title || "Course"} · Due:{" "}
                      {formatDate(assignment.due_at)}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {submission?.status ||
                      (isClosed ? "Deadline passed" : "Not submitted")}
                  </span>
                </div>

                {assignment.instructions && (
                  <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                    {assignment.instructions}
                  </p>
                )}

                {submission && (
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
                    <p>
                      Submitted: {formatDate(submission.submitted_at)}
                    </p>
                    <p>
                      Score:{" "}
                      {submission.score === null
                        ? "Awaiting grade"
                        : `${submission.score}%`}
                    </p>

                    {submission.feedback && (
                      <p className="mt-1 whitespace-pre-wrap">
                        Feedback: {submission.feedback}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {!assignmentRows.length && (
            <div className="rw-empty">
              <h3>No published assignments yet</h3>
              <p>
                Published projects and assignments for your enrolled courses
                will appear here.
              </p>
            </div>
          )}
        </div>

        {assignmentRows.some(
          (assignment) =>
            !submissionRows.some(
              (submission) => submission.assignment_id === assignment.id
            ) &&
            (!assignment.due_at || new Date(assignment.due_at) >= now)
        ) && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">Submit your work</h3>
            <p className="mt-1 text-sm text-slate-500">
              Choose an assignment and provide your work or project link.
            </p>

            <form action={submitAssignment} className="mt-4 grid gap-4">
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Select assignment
                <select
                  name="assignment_id"
                  required
                  defaultValue=""
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-normal"
                >
                  <option value="" disabled>
                    Choose an assignment
                  </option>

                  {assignmentRows
                    .filter(
                      (assignment) =>
                        (!assignment.due_at ||
                          new Date(assignment.due_at) >= now) &&
                        !submissionRows.some(
                          (submission) =>
                            submission.assignment_id === assignment.id
                        )
                    )
                    .map((assignment) => (
                      <option key={assignment.id} value={assignment.id}>
                        {assignment.title}
                      </option>
                    ))}
                </select>
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Your submission
                <textarea
                  name="submission_text"
                  rows={5}
                  maxLength={10000}
                  placeholder="Write your answer or describe your project..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-normal"
                />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Project link (optional)
                <input
                  name="submission_url"
                  type="url"
                  maxLength={2000}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-normal"
                />
              </label>

              <button type="submit" className="rw-button w-fit">
                Submit assignment
              </button>
            </form>
          </div>
        )}
      </section>

      <section className="rw-learning-section" id="subscriptions">
        <div className="rw-section-heading">
          <div>
            <p className="rw-eyebrow">MEMBERSHIP</p>
            <h2>Subscriptions and Payments</h2>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">Subscription status</h3>

            {subscriptionRows.length ? (
              <div className="mt-3 space-y-3">
                {subscriptionRows.map((subscription) => {
                  const plan = Array.isArray(
                    subscription.subscription_plans
                  )
                    ? subscription.subscription_plans[0]
                    : subscription.subscription_plans;

                  return (
                    <div
                      key={subscription.id}
                      className="rounded-lg bg-slate-50 p-4"
                    >
                      <p className="font-semibold">
                        {plan?.name || "Subscription plan"}
                      </p>

                      {plan?.description && (
                        <p className="mt-1 text-sm text-slate-600">
                          {plan.description}
                        </p>
                      )}

                      <p className="mt-2 text-sm">
                        Status: <strong>{subscription.status}</strong>
                      </p>

                      <p className="text-sm text-slate-600">
                        Starts: {formatDate(subscription.starts_at)} ·
                        Expires: {formatDate(subscription.expires_at)}
                      </p>

                      {plan?.price_kobo !== null &&
                        plan?.price_kobo !== undefined && (
                          <p className="mt-1 text-sm font-semibold">
                            {formatMoney(plan.price_kobo)}
                          </p>
                        )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No subscription record yet. Payment activation will be
                connected after the client provides Paystack credentials.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">Payment history</h3>

            {paymentRows.length ? (
              <div className="mt-3 space-y-3">
                {paymentRows.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"
                  >
                    <div>
                      <p className="font-semibold">
                        {formatMoney(payment.amount_kobo)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(payment.created_at)}
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                      {payment.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No payment records found. Your transactions will appear here
                when they are recorded.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="rw-learning-section">
        <div className="rw-section-heading">
          <div>
            <p className="rw-eyebrow">YOUR CLASSROOM</p>
            <h2>My Learning</h2>
          </div>

          <Link className="rw-primary-link" href="/courses">
            Explore courses →
          </Link>
        </div>

        {enrollmentError ? (
          <p className="rw-notice rw-error">
            We could not load your enrolments. Please refresh the page.
          </p>
        ) : !enrollmentRows.length ? (
          <div className="rw-empty">
            <h3>Your learning journey starts here</h3>
            <p>
              You have no course enrolments yet. Explore the catalogue and
              enrol in a course to see it here.
            </p>
            <Link className="rw-button rw-button-link" href="/courses">
              Explore courses
            </Link>
          </div>
        ) : (
          <div className="rw-course-grid">
            {enrollmentRows.map((enrollment) => {
              const course = Array.isArray(enrollment.courses)
                ? enrollment.courses[0]
                : enrollment.courses;

              const active =
                enrollment.status === "active" &&
                !!enrollment.expires_at &&
                new Date(enrollment.expires_at) > now;

              if (!course) return null;

              const stats = progressByCourse[course.id] || {
                total: 0,
                completed: 0,
              };

              const percent = stats.total
                ? Math.round((stats.completed / stats.total) * 100)
                : 0;

              return (
                <article className="rw-course-card" key={enrollment.id}>
                  {course.thumbnail_url ? (
                    <img
                      className="rw-course-image"
                      src={course.thumbnail_url}
                      alt=""
                    />
                  ) : (
                    <div className="rw-course-placeholder">
                      RECHOBOTHWORLD
                    </div>
                  )}

                  <div className="rw-course-body">
                    <div className="rw-course-meta">
                      <span
                        className={
                          active
                            ? "rw-status-active"
                            : "rw-status-expired"
                        }
                      >
                        {active ? "Active enrolment" : "Access expired"}
                      </span>
                    </div>

                    <h3>{course.title}</h3>

                    <p>
                      {course.short_description ||
                        "Continue learning in this course."}
                    </p>

                    {active && (
                      <div className="rw-card-progress">
                        <div>
                          <strong>Course progress</strong>
                          <span>
                            {stats.completed}/{stats.total} lessons · {percent}%
                          </span>
                        </div>

                        <div className="rw-progress-track">
                          <span style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    )}

                    {active ? (
                      <Link
                        className="rw-primary-link"
                        href={`/courses/${course.slug}/learn`}
                      >
                        Continue learning →
                      </Link>
                    ) : (
                      <Link
                        className="rw-primary-link"
                        href={`/courses/${course.slug}`}
                      >
                        View course →
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
