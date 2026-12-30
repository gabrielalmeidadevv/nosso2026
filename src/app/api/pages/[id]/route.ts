import { NextRequest, NextResponse } from "next/server";
import { getSurprisePage } from "@/lib/surprise-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const page = await getSurprisePage(id);
  if (!page) {
    return NextResponse.json({ error: "Página não encontrada." }, { status: 404 });
  }
  return NextResponse.json({ page });
}
