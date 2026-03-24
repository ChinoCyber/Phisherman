import { NextResponse } from "next/server";

import { generateAiExplanation } from "@/lib/openai";
import { getClientKey, consumeAnalyzeRateLimit } from "@/lib/rate-limit";
import { analyzeEmail } from "@/lib/scoring";
import { parseAnalyzeInput } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const clientKey = getClientKey(request);
    const rateLimit = consumeAnalyzeRateLimit(clientKey);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many AI analysis requests. Please wait a moment and try again."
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
    const ai = await generateAiExplanation(input, analysis);

    return NextResponse.json({
      analysis,
      ai
    });
  } catch {
    return NextResponse.json(
      {
        error: "Phisherman could not generate an AI explanation right now. Please try again."
      },
      { status: 500 }
    );
  }
}
