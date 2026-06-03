"use client";

import { useEffect, useState } from "react";

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  items: TocItem[];
}

export default function TableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    if (items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Find entries that are intersecting the viewport
        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (visibleEntries.length > 0) {
          // Set active to the first visible entry
          setActiveId(visibleEntries[0].target.id);
        }
      },
      {
        rootMargin: "-80px 0px -60% 0px", // Offset for the sticky header
        threshold: 0.1,
      }
    );

    // Track all heading elements matching the TOC IDs
    items.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => {
      items.forEach((item) => {
        const el = document.getElementById(item.id);
        if (el) observer.unobserve(el);
      });
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <div className="hidden xl:block w-64 shrink-0 pl-8 select-none">
      <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 scrollbar-thin">
        <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-4">
          En esta página
        </h4>
        <nav className="relative border-l border-border/60">
          <ul className="space-y-3">
            {items.map((item, index) => {
              const active = activeId === item.id;
              return (
                <li
                  key={index}
                  style={{ paddingLeft: `${(item.level - 2) * 12}px` }}
                  className="relative group"
                >
                  {/* Left indicator line segment */}
                  {active && (
                    <span className="absolute -left-[1.5px] top-1 bottom-1 w-[2px] bg-primary rounded-full transition-all duration-300" />
                  )}
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const element = document.getElementById(item.id);
                      if (element) {
                        const yOffset = -80; // height of sticky header + gap
                        const y = element.getBoundingClientRect().top + window.scrollY + yOffset;
                        window.scrollTo({ top: y, behavior: "smooth" });
                      }
                    }}
                    className={`block text-xs transition-colors duration-150 ${
                      active
                        ? "text-primary font-semibold"
                        : "text-muted hover:text-foreground/90"
                    }`}
                  >
                    {item.text}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
