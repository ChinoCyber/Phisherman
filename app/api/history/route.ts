import { NextResponse } from "next/server";

import { getHistory } from "@/lib/history-store";

export const runtime = "nodejs";

export async function GET() {
  const history = await getHistory();
  return NextResponse.json({ history });
}

