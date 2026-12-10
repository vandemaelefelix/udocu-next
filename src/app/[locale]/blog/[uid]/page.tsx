import { Metadata } from "next";
import { notFound } from "next/navigation";
import * as prismic from "@prismicio/client";
import { PrismicRichText } from "@prismicio/react";
import { PrismicNextImage } from "@prismicio/next";
import { createClient, PRISMIC_LOCALE } from "@/prismicio";
import type { Content } from "@prismicio/client";
import { formatDate } from "@/utils/formatDate";
import { DEFAULT_OG_IMAGE, getAlternates, SITE_URL } from "@/lib/seo";
import DetailPage from "@/components/DetailPage";
import ShareButtons from "@/components/ShareButtons";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { richTextComponents } from "@/components/richTextComponents";

// Pin the ISR interval on the route itself. Without it, Next derives the
// interval from the fetches of each render, and a render that reports none
// leaves the cached page frozen until the next deploy.
export const revalidate = 60;

type Params = { locale: string; uid: string };

export async function generateStaticParams() {
  const client = createClient();
  const documents = await client.getAllByType("blog_post", {
    lang: PRISMIC_LOCALE,
  });

  return documents.map((doc) => ({ locale: "nl", uid: doc.uid }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { uid } = await params;
  const client = createClient();

  try {
    const page = await client.getByUID<Content.BlogPostDocument>(
      "blog_post",
      uid,
      {
        lang: PRISMIC_LOCALE,
      },
    );

    const title = prismic.asText(page.data.title) ?? undefined;
    const description =
      prismic.asText(page.data.body)?.slice(0, 160) ?? undefined;
    const images = [{ url: page.data.image?.url || DEFAULT_OG_IMAGE }];

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images,
        type: "article",
        publishedTime: page.data.publish_date ?? undefined,
        authors: ["Kurt Vandemaele"],
      },
      twitter: { card: "summary_large_image", title, description, images },
      alternates: getAlternates(`blog/${uid}`),
    };
  } catch {
    return {};
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { locale, uid } = await params;
  const client = createClient();

  let page: Content.BlogPostDocument;
  try {
    page = await client.getByUID<Content.BlogPostDocument>("blog_post", uid, {
      lang: PRISMIC_LOCALE,
    });
  } catch {
    notFound();
  }

  const videoUrl =
    page.data.video_url.link_type === "Web"
      ? (page.data.video_url as prismic.FilledLinkToWebField).url
      : null;

  const formattedDate = page.data.publish_date
    ? formatDate(page.data.publish_date, locale)
    : "";

  const title = prismic.asText(page.data.title);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: prismic.asText(page.data.body)?.slice(0, 200) ?? undefined,
    image: page.data.image?.url ?? undefined,
    datePublished: page.data.publish_date ?? undefined,
    author: {
      "@type": "Person",
      name: "Kurt Vandemaele",
      url: `${SITE_URL}/who-am-i`,
    },
    publisher: {
      "@type": "Organization",
      name: "udocu",
      url: SITE_URL,
    },
    mainEntityOfPage: `${SITE_URL}/blog/${uid}`,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_URL}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <DetailPage
        backHref="/blog"
        activeItem="blog"
        colorScheme="bg-red-dark text-red-light"
        media={
          videoUrl ? (
            <YouTubeEmbed url={videoUrl} title={title ?? undefined} />
          ) : page.data.image?.url ? (
            <PrismicNextImage
              field={{
                ...page.data.image,
                // Fall back to the post title when no alt is set in Prismic.
                alt: page.data.image.alt || title || null,
              }}
              // No fixed ratio: Prismic puts no constraint on this field, so the
              // cover keeps whatever shape the editor uploaded rather than being
              // cropped into 16:9. Intrinsic width/height come from the field,
              // so this still reserves the right space and avoids layout shift.
              className="h-auto w-full"
              // max-w-5xl (1024px) minus the 2rem page padding on each side.
              sizes="(min-width: 1024px) 960px, 100vw"
              priority
            />
          ) : undefined
        }
        // Videos still need the 16:9 box: the iframe sizes itself to the parent.
        mediaAspect={videoUrl ? "video" : "natural"}
        date={formattedDate}
        title={title}
        actions={
          <ShareButtons
            url={`${SITE_URL}/blog/${uid}`}
            title={title ?? ""}
            event="blog_post_shared"
            eventProperties={{ uid }}
          />
        }
      >
        <PrismicRichText
          field={page.data.body}
          components={richTextComponents}
        />
      </DetailPage>
    </>
  );
}
