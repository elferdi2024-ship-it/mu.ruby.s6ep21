"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { Menu, Search, Globe, MessageSquare, Command, Sun, Moon } from "lucide-react";

interface HeaderProps {
  onMenuToggle: () => void;
}

interface SearchItem {
  title: string;
  path: string;
  group: string;
  content: string;
}

function getSnippet(content: string, query: string): string {
  const cleanQuery = query.toLowerCase().trim();
  if (!cleanQuery) return "";
  const index = content.toLowerCase().indexOf(cleanQuery);
  if (index === -1) return "";
  
  const start = Math.max(0, index - 40);
  const end = Math.min(content.length, index + cleanQuery.length + 50);
  let snippet = content.substring(start, end).trim();
  
  if (start > 0) snippet = "..." + snippet;
  if (end < content.length) snippet = snippet + "...";
  
  return snippet;
}

export default function Header({ onMenuToggle }: HeaderProps) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchIndex, setSearchIndex] = useState<SearchItem[]>([]);

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
      setTheme("dark");
    } else {
      setTheme("light");
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("theme", nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  // Keyboard shortcut Ctrl+K to search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Fetch search index client-side when search opens
  useEffect(() => {
    if (searchOpen && searchIndex.length === 0) {
      fetch("/search-index.json")
        .then((res) => res.json())
        .then((data) => setSearchIndex(data))
        .catch((err) => console.error("Error loading search index:", err));
    }
  }, [searchOpen, searchIndex]);

  // Search filter (fuzzy searches titles, groups, and inner page content)
  const filteredPages = useMemo(() => {
    if (searchQuery.trim() === "") return [];
    const query = searchQuery.toLowerCase();
    
    // If searchIndex hasn't loaded yet, search navigation metadata as fallback
    if (searchIndex.length === 0) {
      const fallbackList = siteConfig.navigation.flatMap((group) =>
        group.items.map((item) => ({
          title: item.title,
          path: item.path,
          group: group.groupTitle,
          content: "",
        }))
      );
      return fallbackList.filter(
        (page) =>
          page.title.toLowerCase().includes(query) ||
          page.group.toLowerCase().includes(query)
      );
    }

    return searchIndex.filter(
      (page) =>
        page.title.toLowerCase().includes(query) ||
        page.group.toLowerCase().includes(query) ||
        page.content.toLowerCase().includes(query)
    );
  }, [searchQuery, searchIndex]);

  // Group filteredPages by group title
  const groupedResults = useMemo(() => {
    return filteredPages.reduce((groups, page) => {
      const groupName = page.group;
      if (!groups[groupName]) {
        groups[groupName] = [];
      }
      groups[groupName].push(page);
      return groups;
    }, {} as Record<string, typeof filteredPages>);
  }, [filteredPages]);

  // Flat list of pages in the same order as rendering for keyboard navigation index matching
  const flatGroupedPages = useMemo(() => {
    return Object.values(groupedResults).flat();
  }, [groupedResults]);

  // Reset selected index when search query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  // Keyboard navigation for search modal
  useEffect(() => {
    if (!searchOpen) return;

    const handleSearchKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, flatGroupedPages.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + flatGroupedPages.length) % Math.max(1, flatGroupedPages.length));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (flatGroupedPages[selectedIndex]) {
          const targetPath = flatGroupedPages[selectedIndex].path;
          router.push(targetPath);
          setSearchOpen(false);
          setSearchQuery("");
        }
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setSearchQuery("");
      }
    };

    window.addEventListener("keydown", handleSearchKeyDown);
    return () => window.removeEventListener("keydown", handleSearchKeyDown);
  }, [searchOpen, selectedIndex, flatGroupedPages, router]);

  return (
    <>
      <header className="sticky top-0 z-30 h-16 w-full bg-background/85 backdrop-blur-md border-b border-border flex items-center justify-between px-4 lg:px-8">
        <div className="flex items-center gap-4">
          {/* Mobile Hamburguer Menu */}
          <button
            onClick={onMenuToggle}
            className="p-2 text-muted hover:text-foreground hover:bg-card rounded-md lg:hidden transition-colors"
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Logo / Title */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-md bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center text-black font-extrabold text-lg shadow-lg group-hover:scale-105 transition-transform">
              M
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-foreground tracking-wide group-hover:text-primary transition-colors">
                {siteConfig.name}
              </span>
              <span className="text-[10px] text-muted font-semibold tracking-wider -mt-1 uppercase">
                Wiki y Guías
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Search Button */}
        <button
          onClick={() => setSearchOpen(true)}
          className="hidden md:flex items-center gap-3 px-4 py-2 w-72 bg-card hover:bg-card/80 border border-border hover:border-primary/40 rounded-lg text-sm text-muted hover:text-foreground transition-all duration-200 text-left cursor-pointer"
        >
          <Search className="w-4 h-4 text-muted/80" />
          <span className="flex-1">Buscar guía...</span>
          <kbd className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono bg-background border border-border rounded text-muted font-bold">
            <Command className="w-2.5 h-2.5" />
            <span>K</span>
          </kbd>
        </button>

        {/* Right side socials */}
        <div className="flex items-center gap-2">
          {/* Mobile Search Icon */}
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2 text-muted hover:text-foreground hover:bg-card rounded-md md:hidden transition-colors cursor-pointer"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Theme Toggle Button */}
          {mounted && (
            <button
              onClick={toggleTheme}
              className="p-2 text-muted hover:text-primary hover:bg-card rounded-md transition-all duration-200 cursor-pointer animate-fade-in"
              title={theme === "light" ? "Modo oscuro" : "Modo claro"}
            >
              {theme === "light" ? (
                <Moon className="w-5 h-5 transition-transform hover:scale-110" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500 transition-transform hover:rotate-45" />
              )}
            </button>
          )}

          {siteConfig.socials.website && (
            <a
              href={siteConfig.socials.website}
              target="_blank"
              rel="noreferrer"
              className="p-2 text-muted hover:text-primary hover:bg-card rounded-md transition-all duration-200"
              title="Web Oficial"
            >
              <Globe className="w-5 h-5" />
            </a>
          )}
          {siteConfig.socials.discord && (
            <a
              href={siteConfig.socials.discord}
              target="_blank"
              rel="noreferrer"
              className="p-2 text-muted hover:text-[#5865F2] hover:bg-card rounded-md transition-all duration-200"
              title="Discord"
            >
              <MessageSquare className="w-5 h-5" />
            </a>
          )}
          {siteConfig.socials.facebook && (
            <a
              href={siteConfig.socials.facebook}
              target="_blank"
              rel="noreferrer"
              className="p-2 text-muted hover:text-[#1877F2] hover:bg-card rounded-md transition-all duration-200"
              title="Facebook"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
              </svg>
            </a>
          )}
        </div>
      </header>

      {/* Interactive Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery("");
            }}
          />

          {/* Dialog Container */}
          <div className="relative w-full max-w-xl bg-card/95 border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[450px] backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
            {/* Search Input */}
            <div className="flex items-center gap-3 p-4 border-b border-border">
              <Search className="w-5 h-5 text-primary" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar guías (ej: combo, reset, event)..."
                className="flex-1 bg-transparent border-0 outline-none text-foreground placeholder:text-muted/70 text-base font-medium"
                autoFocus
              />
              <button
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }}
                className="px-2 py-1 text-xs text-muted hover:text-foreground bg-background hover:bg-border rounded border border-border cursor-pointer transition-colors"
              >
                ESC
              </button>
            </div>

            {/* Search Results */}
            <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
              {searchQuery.trim() === "" ? (
                <div className="flex flex-col items-center justify-center p-8 text-center text-muted">
                  <Search className="w-8 h-8 mb-2 opacity-40 text-primary animate-pulse" />
                  <p className="text-sm font-semibold">Escribe para buscar en la wiki oficial</p>
                </div>
              ) : flatGroupedPages.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center text-muted">
                  <p className="text-sm">No se encontraron guías para "{searchQuery}"</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(groupedResults).map(([groupName, pages]) => (
                    <div key={groupName} className="space-y-1">
                      <h5 className="text-[10px] font-bold text-primary/80 tracking-wider uppercase px-2 mb-1.5">
                        {groupName.replace(/[^\w\s]/g, "").trim()}
                      </h5>
                      <ul className="space-y-1">
                        {pages.map((page) => {
                          const flatIndex = flatGroupedPages.findIndex((p) => p.path === page.path);
                          const isSelected = flatIndex === selectedIndex;
                          
                          // Find snippet if matched in content
                          const isTitleMatch = page.title.toLowerCase().includes(searchQuery.toLowerCase());
                          const snippet = !isTitleMatch && page.content ? getSnippet(page.content, searchQuery) : "";

                          return (
                            <li key={page.path}>
                              <Link
                                href={page.path}
                                onClick={() => {
                                  setSearchOpen(false);
                                  setSearchQuery("");
                                }}
                                className={`flex flex-col gap-1.5 px-3.5 py-3 rounded-lg border transition-all duration-150 ${
                                  isSelected
                                    ? "bg-primary/10 border-primary/40 text-primary font-bold shadow-sm pl-5"
                                    : "bg-transparent border-transparent text-foreground/80 hover:text-foreground hover:bg-card/50"
                                }`}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className="text-sm font-semibold">{page.title}</span>
                                  {isSelected && (
                                    <span className="text-[9px] font-bold uppercase tracking-wider text-primary border border-primary/30 px-2 py-0.5 rounded bg-primary/5">
                                      Ir
                                    </span>
                                  )}
                                </div>
                                {snippet && (
                                  <span className={`text-[11px] font-normal leading-relaxed overflow-hidden text-ellipsis ${
                                    isSelected ? "text-primary/75" : "text-muted"
                                  }`}>
                                    {snippet}
                                  </span>
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
