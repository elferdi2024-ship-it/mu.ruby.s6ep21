// filepath: src/app/admin/actions.ts
"use server";

import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { exec } from "child_process";
import { siteConfig } from "@/config/site.config";

const COOKIE_NAME = "rubymu_admin_session";
const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || "rubymuadmin2026";

/**
 * Helper to check if the user is authenticated.
 */
export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME);
  return session?.value === "authenticated";
}

/**
 * Authenticate admin by password.
 */
export async function login(password: string): Promise<{ success: boolean; error?: string }> {
  if (password === DEFAULT_PASSWORD) {
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, "authenticated", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24, // 1 day
      sameSite: "strict",
    });
    return { success: true };
  }
  return { success: false, error: "Contraseña incorrecta" };
}

/**
 * Log out admin.
 */
export async function logout(): Promise<{ success: boolean }> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  return { success: true };
}

/**
 * Returns structured navigation pages list.
 */
export async function getPagesList() {
  const auth = await isAuthenticated();
  if (!auth) throw new Error("No autorizado");

  const navigation = siteConfig.navigation;
  
  // Return list with absolute file path checks
  return navigation.map((group) => {
    return {
      groupTitle: group.groupTitle,
      items: group.items.map((item) => {
        const relativePath = item.path === "/" ? "server-information" : item.path.substring(1);
        const filePath = path.join(process.cwd(), "content", relativePath) + ".md";
        const exists = fs.existsSync(filePath);
        return {
          ...item,
          exists,
          filePathRelative: `content/${relativePath}.md`,
        };
      }),
    };
  });
}

/**
 * Reads the raw content of a markdown page.
 */
export async function getPageContent(pagePath: string): Promise<{ success: boolean; content?: string; error?: string }> {
  const auth = await isAuthenticated();
  if (!auth) throw new Error("No autorizado");

  try {
    const relativePath = pagePath === "/" ? "server-information" : pagePath.substring(1);
    const filePath = path.join(process.cwd(), "content", relativePath) + ".md";

    if (!fs.existsSync(filePath)) {
      return { success: false, error: "El archivo no existe." };
    }

    const content = fs.readFileSync(filePath, "utf8");
    return { success: true, content };
  } catch (error: any) {
    return { success: false, error: error.message || "Error al leer el archivo" };
  }
}

/**
 * Saves markdown content to a page file, regenerates search index, and revalidates Next cache.
 */
export async function savePageContent(
  pagePath: string,
  content: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const auth = await isAuthenticated();
  if (!auth) throw new Error("No autorizado");

  try {
    const relativePath = pagePath === "/" ? "server-information" : pagePath.substring(1);
    const filePath = path.join(process.cwd(), "content", relativePath) + ".md";

    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Save Markdown content
    fs.writeFileSync(filePath, content, "utf8");

    // Revalidate paths in Next.js
    revalidatePath("/");
    revalidatePath("/[[...slug]]");
    revalidatePath(pagePath);

    // Run search index regeneration script in the background
    exec("node scripts/generate_search_index.js", (error, stdout, stderr) => {
      if (error) {
        console.error(`Error regenerating search index: ${error.message}`);
        return;
      }
      console.log(`Search index output: ${stdout}`);
    });

    return { success: true, message: "Contenido guardado e índice de búsqueda en proceso de actualización." };
  } catch (error: any) {
    return { success: false, error: error.message || "Error al guardar el archivo" };
  }
}

/**
 * Executes the translation script for all untranslated files.
 */
export async function runTranslationScript(): Promise<{ success: boolean; message: string }> {
  const auth = await isAuthenticated();
  if (!auth) throw new Error("No autorizado");

  // Execute in the background
  exec("node scripts/translate_content.js", (error, stdout, stderr) => {
    if (error) {
      console.error(`Error running translation script: ${error.message}`);
      return;
    }
    console.log(`Translation output: ${stdout}`);
  });

  return { success: true, message: "El script de traducción se ha iniciado en segundo plano." };
}

/**
 * Executes the search index script explicitly.
 */
export async function runSearchIndexScript(): Promise<{ success: boolean; message: string }> {
  const auth = await isAuthenticated();
  if (!auth) throw new Error("No autorizado");

  exec("node scripts/generate_search_index.js", (error, stdout, stderr) => {
    if (error) {
      console.error(`Error running search index script: ${error.message}`);
      return;
    }
    console.log(`Search index output: ${stdout}`);
  });

  return { success: true, message: "Actualizando índice de búsqueda en segundo plano." };
}
