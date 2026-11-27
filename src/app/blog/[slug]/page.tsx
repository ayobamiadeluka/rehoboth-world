
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ArticleImage = {
  url?: string;
  alt?: string;
  caption?: string;
};

type Article = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  category: string | null;
  tags: string[] | null;
  author_name: string | null;
  reading_time_minutes: number | null;
  published_at: string | null;
  images: ArticleImage[] | null;
  seo_title: string | null;
  seo_description: string | null;
};

export default async function InsightArticle({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .or(`published_at.is.null,published_at.lte.${new Date().toISOString()}`)
    .maybeSingle();

  if (error || !data) notFound();

  const article = data as Article;

  const images = Array.isArray(article.images)
    ? article.images.filter((image) => image.url)
    : [];

  const paragraphs = (article.content || "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <>
      <SiteHeader />

      <main className="min-h-screen bg-[#fefcff]">
        <article className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
          <Link
            href="/blog"
            className="text-sm font-bold text-[#48144f] hover:underline"
          >
            ← Back to insights
          </Link>

          <header className="mt-9">
            {article.category && (
              <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
                {article.category}
              </p>
            )}

            <h1 className="mt-4 text-4xl font-black leading-tight text-[#321039] sm:text-5xl">
              {article.title}
            </h1>

            {article.excerpt && (
              <p className="mt-6 text-lg leading-8 text-gray-500">
                {article.excerpt}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3 text-sm text-gray-400">
              <span>{article.author_name || "Rechobothworld"}</span>

              {article.published_at && (
                <span>
                  {new Date(article.published_at).toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              )}

              {article.reading_time_minutes && (
                <span>{article.reading_time_minutes} min read</span>
              )}
            </div>
          </header>

          {article.cover_image_url && (
            <img
              src={article.cover_image_url}
              alt={article.title}
              className="mt-10 max-h-[520px] w-full rounded-3xl object-cover"
            />
          )}

          <div className="mt-10 space-y-6 text-base leading-8 text-[#494151]">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {images.length > 0 && (
            <section className="mt-12 space-y-8">
              {images.map((image, index) => (
                <figure key={`${image.url}-${index}`}>
                  <img
                    src={image.url}
                    alt={image.alt || article.title}
                    className="w-full rounded-2xl object-cover"
                  />

                  {image.caption && (
                    <figcaption className="mt-3 text-center text-sm text-gray-500">
                      {image.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </section>
          )}

          {article.tags && article.tags.length > 0 && (
            <div className="mt-12 flex flex-wrap gap-2 border-t border-[#eee7f3] pt-6">
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#eadcf0] px-4 py-2 text-xs font-semibold text-[#48144f]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-12 rounded-3xl bg-[#eadcf0] p-8">
            <h2 className="text-2xl font-black text-[#321039]">
              Continue the conversation
            </h2>

            <p className="mt-3 leading-7 text-gray-600">
              Have a question or want to explore how these ideas relate to your
              organisation?
            </p>

            <Link href="/consultancy" className="btn-primary mt-5 inline-flex">
              Explore consultancy
            </Link>
          </div>
        </article>
      </main>

      <SiteFooter />
    </>
  );
}
