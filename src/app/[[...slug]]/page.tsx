import fs from "fs";
import path from "path";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Marked } from "marked";
import { siteConfig } from "@/config/site.config";
import DocsLayoutShell from "@/components/DocsLayoutShell";
import TableOfContents from "@/components/TableOfContents";

interface PageProps {
  params: Promise<{ slug?: string[] }>;
}

// Custom Marked instance with heading renderer override
const customMarked = new Marked({
  gfm: true,
  breaks: true,
});

customMarked.use({
  renderer: {
    heading({ text, depth, tokens }) {
      const compiledText = this.parser.parseInline(tokens);
      
      const cleanText = text
        .replace(/!\[.*?\]\(.*?\)/g, "") // Strip markdown images
        .replace(/<[^>]*>/g, "") // Strip HTML
        .trim();
        
      const id = cleanText
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
      
      // We skip page title H1 for anchor links
      if (depth === 1) {
        return `<h1 id="${id}">${compiledText}</h1>`;
      }

      return `<h${depth} id="${id}" class="scroll-mt-20 group/heading relative">
        ${compiledText}
        <a href="#${id}" class="absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 group-hover/heading:opacity-100 transition-opacity text-primary text-sm font-normal pl-2 font-mono" aria-hidden="true">#</a>
      </h${depth}>`;
    },
    code({ text, lang }) {
      const languageLabel = (lang || "text").toUpperCase();
      // Added absolute container and header bar showing language type
      return `<div class="relative group/code my-6 select-text rounded-xl border border-border overflow-hidden shadow-sm bg-card">
        <div class="flex items-center justify-between px-4 py-2.5 bg-sidebar border-b border-border text-[10px] font-bold tracking-wider text-muted uppercase select-none">
          <span>${languageLabel}</span>
        </div>
        <pre class="bg-[#0d1117] p-4 overflow-x-auto font-mono text-sm leading-relaxed"><code class="language-${lang || 'text'}">${text}</code></pre>
      </div>`;
    },
    link({ href, text }) {
      // Fix GitBook-style relative links that start with //
      let resolvedHref = href;
      if (href.startsWith("//") && !href.startsWith("//www.") && !href.startsWith("//cdn.")) {
        resolvedHref = href.substring(1); // Convert //path to /path
      }
      const isExternal = resolvedHref.startsWith("http");
      const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${resolvedHref}"${target}>${text}</a>`;
    }
  }
});

// Recursively get all slugs for SSG pre-rendering
function getSlugs(dir: string, baseDir: string = dir): string[][] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let slugs: string[][] = [];

  for (const entry of entries) {
    const res = path.resolve(dir, entry.name);
    if (entry.isDirectory()) {
      slugs.push(...getSlugs(res, baseDir));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      const relativePath = path.relative(baseDir, res);
      const slug = relativePath
        .replace(/\.md$/, "")
        .split(path.sep)
        .filter(Boolean);
      slugs.push(slug);
    }
  }
  return slugs;
}

export async function generateStaticParams() {
  const contentDir = path.join(process.cwd(), "content");
  const slugs = getSlugs(contentDir);
  
  return [
    { slug: [] },
    ...slugs.map((slug) => ({ slug })),
  ];
}

// Dynamically generate metadata for SEO
export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const slugArr = slug || ["server-information"];
  const filePath = path.join(process.cwd(), "content", ...slugArr) + ".md";

  if (!fs.existsSync(filePath)) {
    return {
      title: "Not Found",
    };
  }

  const rawContent = fs.readFileSync(filePath, "utf8");
  const titleMatch = rawContent.match(/^#\s+(.*)$/m);
  const pageTitle = titleMatch ? titleMatch[1].trim() : slugArr[slugArr.length - 1];

  return {
    title: pageTitle,
  };
}

interface TocItem {
  id: string;
  text: string;
  level: number;
}

function extractToc(content: string): TocItem[] {
  const headingRegex = /^(#{2,3})\s+(.*)$/gm;
  const items: TocItem[] = [];
  let match;
  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[1].length;
    const rawText = match[2];
    const text = rawText
      .replace(/!\[.*?\]\(.*?\)/g, "") // Strip markdown images
      .replace(/<[^>]*>/g, "")
      .replace(/\{#.*?\}/g, "")
      .replace(/\{%.*?%\}/g, "")
      .trim();

    const id = text
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-");

    items.push({ id, text, level });
  }
  return items;
}

// Preprocess GitBook custom tags into HTML
async function preprocessGitBookMarkdown(content: string): Promise<string> {
  // 0. Strip trailing "---" page separator (artifact from scraping)
  content = content.replace(/\n---\s*$/m, "");
  
  // 1. Convert video embeds: {% embed url="<url>" %} or {% embed url="url" %}
  const embedRegex = /{% embed\s+url=["']<?([^"'>\s]+)>?["']\s*%}/g;
  content = content.replace(embedRegex, (_, url) => {
    const youtubeMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]+)/);
    if (youtubeMatch) {
      const videoId = youtubeMatch[1];
      return `<div class="relative w-full aspect-video rounded-xl overflow-hidden shadow-2xl border border-border my-6">
        <iframe 
          src="https://www.youtube.com/embed/${videoId}" 
          title="YouTube video player" 
          frameborder="0" 
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
          allowfullscreen
          class="absolute inset-0 w-full h-full border-0"
        ></iframe>
      </div>`;
    }
    return `<div class="my-4"><a href="${url}" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-semibold flex items-center gap-2">🌐 ${url}</a></div>`;
  });

  // 2. Convert GitBook callouts (hints): {% hint style="styleName" %}...{% endhint %}
  const hintRegex = /{% hint style=["']([^"']+)["'] %}([\s\S]*?){% endhint %}/g;
  let match;
  while ((match = hintRegex.exec(content)) !== null) {
    const fullMatch = match[0];
    const style = match[1];
    const innerMarkdown = match[2];

    const parsedInner = await customMarked.parse(innerMarkdown.trim());

    let borderClass = "border-sky-500 bg-sky-950/20 text-sky-200";
    let icon = `<svg class="w-5 h-5 text-sky-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;

    if (style === "success") {
      borderClass = "border-emerald-500 bg-emerald-950/20 text-emerald-200";
      icon = `<svg class="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
    } else if (style === "warning") {
      borderClass = "border-amber-500 bg-amber-950/20 text-amber-200";
      icon = `<svg class="w-5 h-5 text-amber-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>`;
    } else if (style === "danger" || style === "error") {
      borderClass = "border-red-500 bg-red-950/20 text-red-200";
      icon = `<svg class="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
    }

    const htmlReplacement = `<div class="flex gap-3 p-4 my-6 rounded-lg border-l-4 ${borderClass} backdrop-blur-sm">${icon}<div class="prose-sm overflow-x-auto flex-1 select-text">${parsedInner}</div></div>`;

    content = content.replace(fullMatch, () => htmlReplacement);
    hintRegex.lastIndex = 0; // Reset search position
  }

  // 3. Clean up &#x20; trailing entities
  content = content.replace(/&#x20;/g, " ");

  return content;
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  
  // Default to server-information.md for the root route
  const slugArr = slug && slug.length > 0 ? slug : ["server-information"];
  const filePath = path.join(process.cwd(), "content", ...slugArr) + ".md";

  if (!fs.existsSync(filePath)) {
    notFound();
  }

  const rawContent = fs.readFileSync(filePath, "utf8");

  // Extract Table of Contents items before preprocessing
  const tocItems = extractToc(rawContent);

  // Preprocess GitBook custom tags
  const preprocessedMarkdown = await preprocessGitBookMarkdown(rawContent);

  // Compile final markdown to HTML
  const htmlContent = await customMarked.parse(preprocessedMarkdown);

  // Format currentPath for navigation matching
  const currentPath = slug && slug.length > 0 ? "/" + slug.join("/") : "/server-information";

  // Find active navigation group & item for breadcrumbs
  let activeGroup = null;
  let activeItem = null;
  for (const group of siteConfig.navigation) {
    const item = group.items.find((i) => i.path === currentPath);
    if (item) {
      activeGroup = group;
      activeItem = item;
      break;
    }
  }

  // Create breadcrumbs row
  const breadcrumbs = activeGroup && activeItem ? (
    <div className="flex items-center gap-1.5 text-xs text-muted font-medium mb-6 select-none animate-fade-in">
      <Link href="/" className="hover:text-primary transition-colors">Inicio</Link>
      <span className="opacity-40">/</span>
      <span className="opacity-85">{activeGroup.groupTitle.replace(/[^\w\s]/g, "").trim()}</span>
      <span className="opacity-40">/</span>
      <span className="text-foreground/90 font-semibold">{activeItem.title}</span>
    </div>
  ) : null;

  // Pagination navigation footer
  const allNavItems = siteConfig.navigation.flatMap((group) => group.items);
  const currentIndex = allNavItems.findIndex((item) => item.path === currentPath);
  const prevItem = currentIndex > 0 ? allNavItems[currentIndex - 1] : null;
  const nextItem = currentIndex < allNavItems.length - 1 ? allNavItems[currentIndex + 1] : null;

  const pagination = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-12 pt-6 border-t border-border select-none animate-fade-in">
      {prevItem ? (
        <Link
          href={prevItem.path}
          className="flex flex-col gap-1 p-4 rounded-xl border border-border bg-card/20 hover:bg-card/75 hover:border-primary/30 transition-all text-left group hover:shadow-sm"
        >
          <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Anterior</span>
          <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
            {prevItem.title}
          </span>
        </Link>
      ) : (
        <div className="hidden sm:block" />
      )}
      {nextItem ? (
        <Link
          href={nextItem.path}
          className="flex flex-col gap-1 p-4 rounded-xl border border-border bg-card/20 hover:bg-card/75 hover:border-primary/30 transition-all text-right group hover:shadow-sm"
        >
          <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Siguiente</span>
          <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
            {nextItem.title}
          </span>
        </Link>
      ) : (
        <div className="hidden sm:block" />
      )}
    </div>
  );

  return (
    <DocsLayoutShell currentPath={currentPath}>
      <div className="flex flex-col xl:flex-row gap-10">
        <div className="flex-1 min-w-0 max-w-3xl">
          {breadcrumbs}
          <article
            suppressHydrationWarning
            className="prose select-text w-full"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
          {pagination}
        </div>
        <TableOfContents items={tocItems} />
      </div>
    </DocsLayoutShell>
  );
}
