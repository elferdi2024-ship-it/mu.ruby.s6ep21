"use client";

import { useState, useEffect } from "react";
import Header from "./Header";
import Sidebar from "./Sidebar";

interface DocsLayoutShellProps {
  children: React.ReactNode;
  currentPath: string;
}

export default function DocsLayoutShell({ children, currentPath }: DocsLayoutShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    // Inject copy buttons into code blocks on the client side
    // This avoids server/client hydration mismatches
    function injectCopyButtons() {
      const codeContainers = document.querySelectorAll(".group\\/code");
      codeContainers.forEach((container) => {
        // Skip if already has a copy button
        if (container.querySelector(".copy-code-btn")) return;

        const btn = document.createElement("button");
        btn.className =
          "copy-code-btn absolute right-3 top-3 px-2 py-1 text-xs text-muted hover:text-foreground bg-background hover:bg-card border border-border hover:border-primary/40 rounded opacity-0 group-hover/code:opacity-100 transition-all font-semibold cursor-pointer select-none";
        btn.textContent = "Copiar";
        container.appendChild(btn);
      });
    }

    injectCopyButtons();

    // Handle copy click via event delegation
    const handleCopyClick = async (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.classList.contains("copy-code-btn")) {
        const container = target.closest(".group\\/code");
        if (container) {
          const codeEl = container.querySelector("pre code");
          if (codeEl) {
            const textToCopy = codeEl.textContent || "";
            try {
              await navigator.clipboard.writeText(textToCopy);
              const originalText = target.textContent || "Copiar";
              target.textContent = "¡Copiado!";
              target.classList.add("text-primary");
              setTimeout(() => {
                target.textContent = originalText;
                target.classList.remove("text-primary");
              }, 2000);
            } catch (err) {
              console.error("Failed to copy text:", err);
            }
          }
        }
      }
    };

    document.addEventListener("click", handleCopyClick);
    return () => {
      document.removeEventListener("click", handleCopyClick);
    };
  }, [currentPath]); // Re-run when page changes

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Header */}
      <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-[1440px] w-full mx-auto px-4 md:px-6 lg:px-8 gap-4">
        {/* Navigation Sidebar */}
        <Sidebar
          currentPath={currentPath}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Content Area */}
        <main className="flex-1 min-w-0 py-6 md:py-8 lg:py-10">
          <div className="w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
