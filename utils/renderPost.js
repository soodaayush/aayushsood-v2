import { Marked } from "marked";
import { getImageSize } from "./imageSize.js";

const siteHosts = ["aayushsood.com", "www.aayushsood.com"];

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// The words of a heading without its Markdown (bold, links, code)
function plainText(tokens) {
  return tokens
    .map((token) =>
      token.tokens ? plainText(token.tokens) : (token.text ?? " "),
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

function isExternal(href) {
  if (!/^(https?:)?\/\//i.test(href)) return false;
  try {
    return !siteHosts.includes(
      new URL(href, "https://aayushsood.com").hostname,
    );
  } catch {
    return true;
  }
}

// Turns a post's Markdown into HTML plus its table of contents. Both come from the same parsed
// headings, so an entry in the contents list always matches the id on the page.
export function renderPost(markdown, slug) {
  const marked = new Marked({
    renderer: {
      // Headings go down one level (# -> h2, ## -> h3, ...) so the post title stays the page's only h1
      heading({ tokens, depth, id }) {
        const level = Math.min(depth + 1, 6);
        const idAttr = id ? ` id="${id}"` : "";
        return `<h${level}${idAttr}>${this.parser.parseInline(tokens)}</h${level}>\n`;
      },
    },
  });

  const tokens = marked.lexer(markdown);
  const usedIds = new Set();
  const toc = [];
  for (const token of tokens) {
    if (token.type !== "heading" || token.depth > 3) continue;
    const text = plainText(token.tokens);
    const base = slugify(text) || "section";
    let id = base;
    for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
    usedIds.add(id);
    token.id = id;
    toc.push({ text, depth: token.depth, id });
  }

  // Only links that leave the site open a new tab
  let html = marked
    .parser(tokens)
    .replace(/<a href="([^"]*)"/g, (link, href) =>
      isExternal(href)
        ? `<a target="_blank" rel="noopener noreferrer" href="${href}"`
        : link,
    );

  // Every image gets its real size so the browser reserves the space (no jumping, and the contents
  // list scrolls to the right place). Only a first image near the top loads straight away, at high
  // priority; all the others load as you scroll.
  let imageIndex = 0;
  html = html.replace(
    /<img ([^>]*?)src="([^"]+)"([^>]*?)>/g,
    (_, before, src, after, offset) => {
      const nearTop = imageIndex++ === 0 && offset < 1500;
      const size = getImageSize(src);
      // Fail the build instead of shipping a broken image
      if (!size && !/^(https?:)?\/\//i.test(src)) {
        throw new Error(
          `content/posts/${slug}.mdx: image "${src}" is missing from public/ or is not a WebP or GIF file`,
        );
      }
      const attrs = [
        'decoding="async"',
        nearTop ? 'fetchpriority="high"' : 'loading="lazy"',
        size ? `width="${size.width}" height="${size.height}"` : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<img ${attrs} ${before}src="${src}"${after}>`;
    },
  );

  return { html, toc };
}
