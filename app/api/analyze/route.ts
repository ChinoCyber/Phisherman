import { NextResponse } from "next/server";

import { generateAiExplanation } from "@/lib/openai";
import { getClientKey, consumeAnalyzeRateLimit } from "@/lib/rate-limit";
import { analyzeEmail } from "@/lib/scoring";
import { parseAnalyzeInput } from "@/lib/security";
import { ScanRecord } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const clientKey = getClientKey(request);
    const rateLimit = consumeAnalyzeRateLimit(clientKey);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many analyze requests. Please wait a moment and try again."
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.retryAfterSeconds)
          }
        }
      );
    }

    const payload = await request.json();
    const includeAi = payload?.includeAi === true;
    const parsed = parseAnalyzeInput(payload);

    if (!parsed.input) {
      return NextResponse.json(
        {
          error: parsed.error
        },
        { status: 400 }
      );
    }

    const input = parsed.input;
    const analysis = analyzeEmail(input);
    const ai = includeAi ? await generateAiExplanation(input, analysis) : null;

    const scan: ScanRecord = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      input,
      analysis,
      ai
    };

    return NextResponse.json({
      scan
    });
  } catch {
    return NextResponse.json(
      {
        error: "Phisherman could not analyze that email right now. Please try again."
      },
      { status: 500 }
    );
  }
}
