
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const navigation = [
  {
    title: "Advanced analytics",
    description: "Review course engagement, completion, assessment outcomes and platform activity.",
    href: "/admin/analytics",
    label: "View analytics",
  },
  {
    title: "Notifications",
    description: "Send platform announcements to all students or a selected student.",
    href: "/admin/notifications",
    label: "Manage announcements",
  },
  {
    title: "Course reviews",
    description: "Moderate student course feedback and publish approved reviews.",
    href: "/admin/reviews",
    label: "Moderate reviews",
  },
  {
    title: "Course management",
    description:
      "Create courses, edit details, publish or archive them, and manage modules, lessons and learning content.",
    href: "/admin/courses",
    label: "Open course studio",
  },
  {
    title: "Insights",
    description:
      "Create and publish articles, upload cover images and article media, manage categories and update existing insights.",
    href: "/admin/insights",
    label: "Manage insights",
  },
  {
    title: "Consultancy",
    description:
      "Manage the founder's consultancy profile, philosophy, approach, vision, focus areas and media.",
    href: "/admin/consultancy",
    label: "Manage consultancy",
  },
  {
    title: "Partnerships",
    description:
      "Manage partnership information, collaboration opportunities and partnership proposals.",
    href: "/admin/partnerships",
    label: "Manage partnerships",
  },
  {
    title: "Student records",
    description: "Search student profiles, review enrolments and monitor recorded lesson progress.",
    href: "/admin/students",
    label: "Manage students",
  },
  {
    title: "Assessments",
    description:
      "Configure and publish the lesson Arena assessments used in course learning rooms.",
    href: "/admin/courses",
    label: "Open Course Studio",
  },
  {
    title: "Payments",
    description:
      "Checkout, payment processing and subscription activation are intentionally deferred from this final update. Course pricing remains configurable in Course Studio.",
    href: "/admin/courses",
    label: "Review course pricing",
  },
  {
    title: "Certificates",
    description: "Open the public certificate verification workspace and check issued certificate codes.",
    href: "/verify-certificate",
    label: "Verify certificates",
  },
];

export default async function AdminDashboard() {
  const { supabase, profile } = await requireAdmin();

  const [
    students,
    courses,
    published,
    enquiries,
    insights,
    partnershipEnquiries,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student"),

    supabase
      .from("courses")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("courses")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),

    supabase
      .from("consultancy_enquiries")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("blog_posts")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),

    supabase
      .from("partnership_enquiries")
      .select("id", { count: "exact", head: true }),
  ]);

  const statistics = [
    ["Students", students.count ?? 0],
    ["Total courses", courses.count ?? 0],
    ["Published courses", published.count ?? 0],
    ["Consultancy enquiries", enquiries.count ?? 0],
    ["Published insights", insights.count ?? 0],
    ["Partnership proposals", partnershipEnquiries.count ?? 0],
  ];

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
              Rechobothworld | Administration
            </p>

            <h1 className="mt-2 text-4xl font-black text-[#321039]">
              Administrator dashboard
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Welcome, {profile?.full_name || "Administrator"}.
            </p>
          </div>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="rounded-xl border border-[#cbb3d3] px-5 py-3 text-sm font-bold text-[#321039]"
            >
              Sign out
            </button>
          </form>
        </header>

        <section className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statistics.map(([label, value]) => (
            <article
              key={String(label)}
              className="rounded-2xl border border-[#eee7f3] bg-white p-6 shadow-sm"
            >
              <p className="text-sm font-semibold text-gray-500">
                {label}
              </p>

              <p className="mt-2 text-4xl font-black text-[#48144f]">
                {value}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-10">
          <div className="mb-5">
            <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
              Control centre
            </p>

            <h2 className="mt-1 text-2xl font-black text-[#321039]">
              Platform management
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Manage the different areas of the Rechobothworld platform
              from one place.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {navigation.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-[#eee7f3] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <h3 className="text-lg font-black text-[#321039]">
                  {item.title}
                </h3>

                <p className="mt-2 min-h-16 text-sm leading-6 text-gray-500">
                  {item.description}
                </p>

                <Link
                  href={item.href}
                  className="mt-5 inline-flex rounded-xl bg-[#48144f] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#321039]"
                >
                  {item.label} &rarr;
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-[#e9dcb2] bg-[#fffaf0] p-5">
          <h2 className="font-bold text-[#624c10]">
            Platform security
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#75602b]">
            Administrator pages and management APIs require the trusted
            administrator role. Course creation starts in draft status.
            Publishing makes a course eligible for the public catalogue.
            Payment, assessment and certificate workflows must be
            completed and tested before they are used with students.
          </p>
        </section>
      </div>
    </main>
  );
}

// FINAL DASHBOARD NAV PATCH V1
