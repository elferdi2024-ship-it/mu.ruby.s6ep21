"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import { X, Book, HelpCircle, Swords, ShieldCheck, Flame, Compass, Gift, ChevronDown } from "lucide-react";

interface SidebarProps {
  currentPath: string;
  isOpen: boolean;
  onClose: () => void;
}

// Map group titles to icons for extra aesthetics
function getGroupIcon(title: string) {
  const upper = title.toUpperCase();
  if (upper.includes("SERVER")) return <Book className="w-4.5 h-4.5 text-primary" />;
  if (upper.includes("NEWBIE") || upper.includes("COMMAND")) return <HelpCircle className="w-4.5 h-4.5 text-primary" />;
  if (upper.includes("EVENT")) return <Gift className="w-4.5 h-4.5 text-primary" />;
  if (upper.includes("PVP") || upper.includes("BOSS")) return <Swords className="w-4.5 h-4.5 text-primary" />;
  if (upper.includes("CHAOS") || upper.includes("INVASION")) return <Flame className="w-4.5 h-4.5 text-primary" />;
  if (upper.includes("CASTLE") || upper.includes("SIEGE")) return <ShieldCheck className="w-4.5 h-4.5 text-primary" />;
  return <Compass className="w-4.5 h-4.5 text-primary" />;
}

function cleanTitle(title: string) {
  return title
    .replace(/[\u{1F300}-\u{1F9FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]|[\u{1F1E0}-\u{1F1FF}]/gu, "")
    .trim();
}

export default function Sidebar({ currentPath, isOpen, onClose }: SidebarProps) {
  // Normalize paths for comparison
  const isActive = (path: string) => {
    if (path === "/server-information" && (currentPath === "/" || currentPath === "")) return true;
    return currentPath === path;
  };

  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>({});

  // Auto-expand group containing the active page on mount or path change
  useEffect(() => {
    const initial: Record<number, boolean> = { ...openGroups };
    let changed = false;
    siteConfig.navigation.forEach((group, idx) => {
      const hasActive = group.items.some(item => 
        item.path === currentPath || 
        (item.path === "/server-information" && (currentPath === "/" || currentPath === ""))
      );
      if (hasActive && !initial[idx]) {
        initial[idx] = true;
        changed = true;
      }
    });
    if (changed) {
      setOpenGroups(initial);
    }
  }, [currentPath]);

  const toggleGroup = (idx: number) => {
    setOpenGroups((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-md lg:hidden transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-45 w-72 bg-sidebar border-r border-border flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-[calc(100vh-4rem)] ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile Header Toggle */}
        <div className="flex items-center justify-between p-4 border-b border-border lg:hidden">
          <span className="font-semibold text-primary tracking-wide text-sm">NAVEGACIÓN WIKI</span>
          <button
            onClick={onClose}
            className="p-1.5 text-muted hover:text-foreground hover:bg-card/85 rounded-lg border border-border transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation List */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin select-none">
          {siteConfig.navigation.map((group, groupIdx) => {
            const isGroupOpen = !!openGroups[groupIdx];
            const hasActiveItem = group.items.some(item => isActive(item.path));

            return (
              <div 
                key={groupIdx} 
                className={`sidebar-group-card rounded-xl overflow-hidden ${
                  hasActiveItem ? "active-group" : ""
                }`}
              >
                {/* Accordion Trigger Header */}
                <button
                  onClick={() => toggleGroup(groupIdx)}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-foreground hover:bg-card/45 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    {getGroupIcon(group.groupTitle)}
                    <span className={hasActiveItem ? "text-primary font-extrabold" : "text-foreground/90 font-semibold"}>
                      {cleanTitle(group.groupTitle)}
                    </span>
                  </div>
                  <ChevronDown 
                    className={`w-4 h-4 text-muted transition-transform duration-300 ${
                      isGroupOpen ? "rotate-180 text-primary" : ""
                    }`}
                  />
                </button>

                {/* Collapsible content using CSS grid height transition */}
                <div 
                  className={`grid transition-all duration-300 ease-in-out sidebar-panel-transition ${
                    isGroupOpen ? "grid-rows-[1fr] opacity-100 border-t border-border/20" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <ul className="px-2.5 py-2.5 space-y-1 bg-background/20">
                      {group.items.map((item, itemIdx) => {
                        const active = isActive(item.path);
                        return (
                          <li key={itemIdx}>
                            <Link
                              href={item.path}
                              onClick={onClose}
                              className={`sidebar-link-item flex items-center justify-between px-3.5 py-2 text-xs rounded-md ${
                                active
                                  ? "active-link"
                                  : "text-foreground/75 hover:text-foreground"
                              }`}
                            >
                              <span className="truncate">{item.title}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
