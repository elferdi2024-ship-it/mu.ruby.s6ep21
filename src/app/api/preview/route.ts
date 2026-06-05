// filepath: src/app/api/preview/route.ts
import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/app/admin/actions";
import { compileMarkdown } from "@/lib/markdown";

export async function POST(request: NextRequest) {
  const auth = await isAuthenticated();
  if (!auth) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { markdown } = await request.json();
    if (typeof markdown !== "string") {
      return NextResponse.json({ error: "Markdown inválido" }, { status: 400 });
    }

    const html = await compileMarkdown(markdown);
    return NextResponse.json({ html });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error al renderizar Markdown" }, { status: 500 });
  }
}
