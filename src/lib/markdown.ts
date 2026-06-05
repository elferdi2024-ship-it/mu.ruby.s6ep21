// filepath: src/lib/markdown.ts
import { Marked } from "marked";

// Custom Marked instance with heading renderer override
export const customMarked = new Marked({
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

// Preprocess GitBook custom tags into HTML
export async function preprocessGitBookMarkdown(content: string): Promise<string> {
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

/**
 * High-performance full compiler for Markdown to HTML.
 */
export async function compileMarkdown(markdown: string): Promise<string> {
  const preprocessed = await preprocessGitBookMarkdown(markdown);
  return await customMarked.parse(preprocessed);
}
