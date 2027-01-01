import { notFound } from "next/navigation";
import { getPosts, getPostBySlug } from "../../../../utils/fetchPosts";
import { renderPost } from "../../../../utils/renderPost";
import { formatMonthYear } from "../../../../utils/formatDate";

import BackToTopButton from "@/app/components/blog/backToTopButton";
import TableOfContents from "@/app/components/blog/TableOfContents";
import Confetti from "@/app/components/blog/confetti";
import PostStats from "@/app/components/blog/postStats";

import styles from "../../styles/blog/blogPost.module.css";

function toIsoDate(date) {
  return new Date(date).toISOString();
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((post) => ({ id: post.slug }));
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const { id } = resolvedParams;

  const post = getPostBySlug(id);

  if (!post) {
    return {
      title: "Post not Found | Aayush Sood",
      description: "The requested blog post could not be found",
    };
  }

  return {
    title: `${post.meta.title} | Aayush Sood`,
    authors: [{ name: "Aayush Sood" }],
    description: post.meta.description,
    keywords: post.meta.keywords,
    openGraph: {
      locale: "en_US",
      title: `${post.meta.title} | Aayush Sood`,
      description: post.meta.description,
      type: "article",
      publishedTime: toIsoDate(post.meta.date),
      modifiedTime: toIsoDate(post.meta.updated ?? post.meta.date),
      url: `https://www.aayushsood.com/blog/${id}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.meta.title} | Aayush Sood`,
      description: post.meta.description,
    },
    alternates: {
      canonical: `https://www.aayushsood.com/blog/${id}`,
    },
  };
}

export default async function BlogPostPage({ params }) {
  const resolvedParams = await params;
  const { id } = resolvedParams;

  const post = getPostBySlug(id);
  if (!post) return notFound();

  const { html, toc } = renderPost(post.content, post.slug);

  const articleStructuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.meta.title,
    description: post.meta.description,
    datePublished: toIsoDate(post.meta.date),
    dateModified: toIsoDate(post.meta.updated ?? post.meta.date),
    url: `https://www.aayushsood.com/blog/${post.slug}`,
    author: {
      "@type": "Person",
      name: "Aayush Sood",
      url: "https://www.aayushsood.com",
    },
    publisher: {
      "@type": "Person",
      name: "Aayush Sood",
      url: "https://www.aayushsood.com",
    },
    image: `https://www.aayushsood.com/blog/${post.slug}/opengraph-image/og`,
    keywords: post.meta.keywords,
    inLanguage: "en-US",
    isPartOf: {
      "@type": "Blog",
      name: "Aayush Sood's Blog",
      url: "https://www.aayushsood.com/blog",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleStructuredData),
        }}
      />
      {post.meta.confetti === true && <Confetti />}
      <article className={styles.post}>
        <h1 className={styles.title}>{post.meta.title}</h1>
        <p className={styles.date}>{formatMonthYear(post.meta.date)}</p>
        {toc.length >= 2 && (
          <aside className={styles.toc}>
            <TableOfContents items={toc} />
          </aside>
        )}
        <div
          className={`blog-content ${styles.content}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <div className={styles.footer}>
          <BackToTopButton />
          <PostStats postId={post.slug} />
        </div>
      </article>
    </>
  );
}
