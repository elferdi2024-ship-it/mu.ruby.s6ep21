// filepath: src/app/admin/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { 
  login, 
  logout, 
  isAuthenticated, 
  getPagesList, 
  getPageContent, 
  savePageContent,
  runTranslationScript,
  runSearchIndexScript
} from "./actions";
import { 
  Lock, 
  LogIn, 
  Save, 
  LogOut, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  Languages, 
  FileText, 
  ArrowLeft,
  ChevronRight,
  Sun,
  Moon
} from "lucide-react";
import Link from "next/link";

interface PageItem {
  title: string;
  path: string;
  exists: boolean;
  filePathRelative: string;
}

interface GroupItem {
  groupTitle: string;
  items: PageItem[];
}

export default function AdminPage() {
  // Authentication States
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuth, setIsAuth] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Layout / Theme States
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  
  // Dashboard / Editor States
  const [pagesList, setPagesList] = useState<GroupItem[]>([]);
  const [selectedPage, setSelectedPage] = useState<PageItem | null>(null);
  const [editorContent, setEditorContent] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState({ text: "", type: "" });
  const [isProcessingScript, setIsProcessingScript] = useState("");
  const [scriptMessage, setScriptMessage] = useState("");
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  
  // Mobile UI States
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Preview Ref for debouncing
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Theme and check Session
  useEffect(() => {
    // Check system or saved theme
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "light") {
      setTheme("light");
      document.documentElement.classList.remove("dark");
    } else {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    }

    // Check if user is already authenticated
    isAuthenticated().then((authed) => {
      setIsAuth(authed);
      setAuthChecked(true);
      if (authed) {
        loadPagesList();
      }
    });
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

  // Fetch all pages in navigation config
  const loadPagesList = async () => {
    try {
      const list = await getPagesList();
      setPagesList(list);
    } catch (err) {
      console.error("Error al obtener la lista de páginas:", err);
    }
  };

  // Perform Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);

    try {
      const res = await login(password);
      if (res.success) {
        setIsAuth(true);
        loadPagesList();
      } else {
        setLoginError(res.error || "Contraseña inválida");
      }
    } catch (err: any) {
      setLoginError(err.message || "Error al conectar con el servidor");
    } finally {
      setLoginLoading(false);
    }
  };

  // Perform Logout
  const handleLogout = async () => {
    await logout();
    setIsAuth(false);
    setSelectedPage(null);
    setEditorContent("");
    setPreviewHtml("");
  };

  // Select a page to edit
  const handleSelectPage = async (page: PageItem) => {
    setSelectedPage(page);
    setIsLoadingContent(true);
    setSaveMessage({ text: "", type: "" });
    
    // Close sidebar on mobile
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }

    try {
      const res = await getPageContent(page.path);
      if (res.success && typeof res.content === "string") {
        setEditorContent(res.content);
        updatePreview(res.content);
      } else {
        setEditorContent("");
        setPreviewHtml(`<div class="p-8 text-center text-muted">El archivo no contiene texto o no pudo leerse.</div>`);
      }
    } catch (err: any) {
      setSaveMessage({ text: `Error al cargar: ${err.message}`, type: "error" });
    } finally {
      setIsLoadingContent(false);
    }
  };

  // Trigger HTML preview compilation
  const updatePreview = async (markdownText: string) => {
    if (!markdownText.trim()) {
      setPreviewHtml("");
      return;
    }

    try {
      const response = await fetch("/api/preview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ markdown: markdownText }),
      });

      if (response.ok) {
        const data = await response.json();
        setPreviewHtml(data.html || "");
      } else {
        const data = await response.json();
        setPreviewHtml(`<div class="p-4 text-red-400 border border-red-500/20 bg-red-950/10 rounded-lg">Error al compilar preview: ${data.error}</div>`);
      }
    } catch (err: any) {
      setPreviewHtml(`<div class="p-4 text-red-400 border border-red-500/20 bg-red-950/10 rounded-lg">Error de red: ${err.message}</div>`);
    }
  };

  // Handle local text changes in markdown text area
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setEditorContent(val);

    // Debounce rendering to live preview
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updatePreview(val);
    }, 400);
  };

  // Save changes to disk
  const handleSave = async () => {
    if (!selectedPage) return;
    setIsSaving(true);
    setSaveMessage({ text: "", type: "" });

    try {
      const res = await savePageContent(selectedPage.path, editorContent);
      if (res.success) {
        setSaveMessage({ text: "¡Guardado exitosamente! El buscador está actualizándose.", type: "success" });
        // Refresh page list to reflect "exists" status
        loadPagesList();
      } else {
        setSaveMessage({ text: res.error || "Ocurrió un error al guardar.", type: "error" });
      }
    } catch (err: any) {
      setSaveMessage({ text: `Error de red: ${err.message}`, type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  // Call translation script
  const triggerTranslation = async () => {
    setIsProcessingScript("translation");
    setScriptMessage("");
    try {
      const res = await runTranslationScript();
      if (res.success) {
        setScriptMessage(res.message);
      } else {
        setScriptMessage("Error al iniciar el script de traducción.");
      }
    } catch (err: any) {
      setScriptMessage(`Error: ${err.message}`);
    } finally {
      setTimeout(() => {
        setIsProcessingScript("");
        setScriptMessage("");
      }, 4000);
    }
  };

  // Call search indexer script explicitly
  const triggerSearchIndex = async () => {
    setIsProcessingScript("search-index");
    setScriptMessage("");
    try {
      const res = await runSearchIndexScript();
      if (res.success) {
        setScriptMessage(res.message);
      } else {
        setScriptMessage("Error al iniciar la indexación.");
      }
    } catch (err: any) {
      setScriptMessage(`Error: ${err.message}`);
    } finally {
      setTimeout(() => {
        setIsProcessingScript("");
        setScriptMessage("");
      }, 4000);
    }
  };

  // Session check loading screen
  if (!authChecked) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#090b11] text-foreground">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-10 w-10 animate-spin text-primary" />
          <span className="text-sm font-semibold tracking-wider uppercase text-muted">Cargando sesión...</span>
        </div>
      </div>
    );
  }

  // LOGIN PAGE DESIGN (Premium Glassmorphism + Gaming portal theme)
  if (!isAuth) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-4 bg-[#05070c] overflow-hidden">
        {/* Glow ambient background assets */}
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[120px] pointer-events-none animate-pulse duration-10000" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-amber-600/5 rounded-full blur-[100px] pointer-events-none" />

        {/* Central interactive card */}
        <div className="relative w-full max-w-md bg-card/45 backdrop-blur-xl border border-border/80 rounded-2xl p-8 shadow-2xl shadow-black/80 flex flex-col items-center">
          
          {/* Logo badge */}
          <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center text-black font-extrabold text-3xl shadow-xl shadow-primary/10 mb-6 scale-95 hover:scale-100 transition-transform duration-300">
            M
          </div>
          
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground text-center">
            Consola de Administración
          </h2>
          <p className="text-xs text-muted font-medium uppercase tracking-wider mt-1 mb-8">
            Wiki Oficial - Global MU
          </p>

          <form onSubmit={handleLogin} className="w-full space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted px-1">
                Contraseña de Acceso
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingrese contraseña..."
                  className="w-full bg-[#0d111b]/80 border border-border focus:border-primary focus:ring-1 focus:ring-primary rounded-xl py-3 pl-10 pr-4 text-sm text-foreground outline-none transition-all placeholder:text-muted/50 font-mono"
                />
              </div>
            </div>

            {loginError && (
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 border border-rose-500/20 bg-rose-950/20 p-3 rounded-lg w-full">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 bg-gradient-to-r from-primary to-amber-600 hover:from-primary-hover hover:to-amber-700 text-black font-bold rounded-xl text-sm transition-all shadow-lg shadow-primary/10 hover:shadow-primary/25 cursor-pointer flex items-center justify-center gap-2"
            >
              {loginLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Ingresar al Editor</span>
                </>
              )}
            </button>
          </form>

          <Link href="/" className="mt-8 text-xs text-muted hover:text-primary transition-colors flex items-center gap-1.5">
            <ArrowLeft className="w-3 h-3" />
            <span>Volver a la Wiki pública</span>
          </Link>
        </div>
      </div>
    );
  }

  // ADMIN DASHBOARD DESIGN
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col h-screen overflow-hidden">
      
      {/* Top Header Navigation */}
      <header className="h-16 border-b border-border bg-card/65 backdrop-blur-md flex items-center justify-between px-4 lg:px-6 shrink-0 z-30 select-none">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 mr-1 text-muted hover:text-foreground hover:bg-card rounded-lg lg:hidden transition-colors"
          >
            <MenuIcon className="w-6 h-6" />
          </button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center text-black font-extrabold text-sm shadow">
              M
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-sm leading-tight text-foreground">Wiki Editor</span>
              <span className="text-[10px] text-muted font-bold tracking-widest uppercase">Global MU</span>
            </div>
          </div>
        </div>

        {/* Global Toolbar and Controls */}
        <div className="flex items-center gap-2.5">
          {/* Quick Script Status banner */}
          {isProcessingScript && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 border border-primary/25 bg-primary/10 rounded-lg text-xs font-semibold animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-primary" />
              <span>Ejecutando {isProcessingScript}...</span>
            </div>
          )}

          {/* Script triggers */}
          <button
            onClick={triggerTranslation}
            disabled={!!isProcessingScript}
            title="Traducir páginas nuevas y modificadas"
            className="p-2 border border-border bg-card/45 hover:bg-card text-muted hover:text-primary rounded-lg transition-colors cursor-pointer disabled:opacity-40"
          >
            <Languages className="w-4.5 h-4.5" />
          </button>

          <button
            onClick={triggerSearchIndex}
            disabled={!!isProcessingScript}
            title="Regenerar índice de búsqueda manualmente"
            className="p-2 border border-border bg-card/45 hover:bg-card text-muted hover:text-primary rounded-lg transition-colors cursor-pointer disabled:opacity-40"
          >
            <FileText className="w-4.5 h-4.5" />
          </button>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="p-2 border border-border bg-card/45 hover:bg-card text-muted hover:text-primary rounded-lg transition-colors cursor-pointer"
            title="Cambiar Tema"
          >
            {theme === "light" ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5 text-amber-400" />}
          </button>

          <div className="h-5 w-[1px] bg-border mx-1" />

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 border border-red-500/20 bg-red-950/10 text-red-400 hover:bg-red-500 hover:text-black hover:border-red-500 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Main Panel Content Splitter */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Left Sidebar (Files and Routes selection) */}
        <aside className={`w-80 border-r border-border bg-sidebar shrink-0 flex flex-col h-full z-20 absolute lg:relative transition-all duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}>
          <div className="p-4 border-b border-border bg-card/25 flex items-center justify-between">
            <span className="text-xs font-bold text-primary uppercase tracking-wider">Documentos Wiki</span>
            <span className="text-[10px] bg-border px-2 py-0.5 rounded text-muted font-bold">
              {pagesList.flatMap((g) => g.items).length} archivos
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-thin select-none">
            {pagesList.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1.5">
                <h5 className="text-[10px] font-bold text-muted uppercase tracking-widest px-2.5">
                  {group.groupTitle.replace(/[^\w\s]/g, "").trim()}
                </h5>
                <ul className="space-y-0.5">
                  {group.items.map((page, pIdx) => {
                    const isSelected = selectedPage?.path === page.path;
                    return (
                      <li key={pIdx}>
                        <button
                          onClick={() => handleSelectPage(page)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all duration-150 flex items-center justify-between border cursor-pointer ${
                            isSelected
                              ? "bg-primary/10 border-primary/20 text-primary font-bold shadow-sm"
                              : "bg-transparent border-transparent text-foreground/75 hover:text-foreground hover:bg-card/50"
                          }`}
                        >
                          <span className="truncate pr-2">{page.title}</span>
                          <span className={`w-2 h-2 rounded-full shrink-0 ${
                            page.exists ? "bg-emerald-500 shadow-sm shadow-emerald-500/50" : "bg-zinc-600"
                          }`} title={page.exists ? "Archivo existe" : "Archivo inexistente (Se creará)"} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>

        {/* Sidebar overlay backdrop for mobile */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-10 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Center Workspace (Editor & Live Preview) */}
        <main className="flex-1 flex flex-col h-full min-w-0 bg-background">
          
          {selectedPage ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              
              {/* Workspace Header Bar */}
              <div className="h-12 border-b border-border bg-card/30 flex items-center justify-between px-4 shrink-0 z-10 select-none">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-muted tracking-wider truncate">
                    EDITANDO: <span className="font-mono text-foreground font-bold">{selectedPage.filePathRelative}</span>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {/* Save feedback indicator */}
                  {saveMessage.text && (
                    <div className={`hidden md:flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold ${
                      saveMessage.type === "success" 
                        ? "text-emerald-400 bg-emerald-950/20 border border-emerald-500/15" 
                        : "text-rose-400 bg-rose-950/20 border border-rose-500/15"
                    }`}>
                      {saveMessage.type === "success" ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                      <span>{saveMessage.text}</span>
                    </div>
                  )}

                  <button
                    onClick={handleSave}
                    disabled={isSaving || isLoadingContent}
                    className="px-4.5 py-1.5 bg-primary hover:bg-primary-hover disabled:bg-primary/40 text-black font-bold rounded-lg text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isSaving ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>Guardar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Mobile Script alert banner */}
              {saveMessage.text && (
                <div className={`md:hidden flex items-center gap-1.5 p-2 px-4 border-b text-xs font-medium ${
                  saveMessage.type === "success" ? "text-emerald-400 bg-emerald-950/10 border-emerald-500/10" : "text-rose-400 bg-rose-950/10 border-rose-500/10"
                }`}>
                  {saveMessage.type === "success" ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                  <span className="truncate">{saveMessage.text}</span>
                </div>
              )}

              {/* Split Workstation Pane */}
              <div className="flex-1 flex overflow-hidden">
                {isLoadingContent ? (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-2.5">
                      <RefreshCw className="w-8 h-8 animate-spin text-primary" />
                      <span className="text-xs text-muted font-bold tracking-widest uppercase">Cargando guía...</span>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* LEFT PANEL: Markdown Raw Input */}
                    <div className="w-1/2 h-full border-r border-border flex flex-col relative bg-[#090b11]">
                      <div className="text-[10px] font-bold text-muted bg-[#0c0f17] border-b border-border py-1 px-4 uppercase tracking-wider select-none shrink-0">
                        Markdown Editor
                      </div>
                      <textarea
                        value={editorContent}
                        onChange={handleContentChange}
                        placeholder="# Título de la Guía&#10;&#10;Escribe tu contenido aquí usando Markdown..."
                        className="flex-1 w-full h-full p-4 bg-transparent text-[#e2e8f0] font-mono text-sm leading-relaxed outline-none border-0 resize-none overflow-y-auto select-text scrollbar-thin placeholder:text-muted/30"
                      />
                    </div>

                    {/* RIGHT PANEL: Live Compiled Preview */}
                    <div className="w-1/2 h-full flex flex-col bg-background">
                      <div className="text-[10px] font-bold text-muted bg-sidebar border-b border-border py-1 px-4 uppercase tracking-wider select-none shrink-0">
                        Vista Previa (Estilo Wiki)
                      </div>
                      <div className="flex-1 overflow-y-auto p-8 scrollbar-thin select-text">
                        {previewHtml ? (
                          <article 
                            className="prose w-full select-text max-w-none"
                            dangerouslySetInnerHTML={{ __html: previewHtml }}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted">
                            <span className="text-xs font-semibold uppercase tracking-wider opacity-60">Comienza a escribir para ver la previsualización</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            // Select Page placeholder
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center select-none">
              <FileText className="w-12 h-12 text-primary opacity-45 mb-3 animate-pulse" />
              <h3 className="text-base font-extrabold text-foreground tracking-tight">Consola de Edición</h3>
              <p className="text-xs text-muted max-w-xs leading-relaxed mt-1">
                Selecciona una página de la barra lateral para ver su código Markdown y empezar a editarla.
              </p>
            </div>
          )}
        </main>
      </div>

      {/* Script background run notification toast */}
      {scriptMessage && (
        <div className="fixed bottom-4 right-4 z-50 p-4 border border-primary/20 bg-card/95 backdrop-blur-md rounded-xl shadow-2xl flex items-center gap-2 max-w-sm animate-in slide-in-from-bottom-5 duration-200">
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold text-foreground/90">{scriptMessage}</span>
        </div>
      )}
    </div>
  );
}

// Simple menu icon implementation inside the file
function MenuIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      {...props}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  );
}
