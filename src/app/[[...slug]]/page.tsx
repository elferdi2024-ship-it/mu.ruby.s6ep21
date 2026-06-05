import fs from "fs";
import path from "path";
import { notFound } from "next/navigation";
import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import DocsLayoutShell from "@/components/DocsLayoutShell";
import TableOfContents from "@/components/TableOfContents";
import { compileMarkdown } from "@/lib/markdown";

interface PageProps {
  params: Promise<{ slug?: string[] }>;
}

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

  // Compile final markdown to HTML
  const htmlContent = await compileMarkdown(rawContent);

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
