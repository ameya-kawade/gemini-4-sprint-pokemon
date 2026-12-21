import { NextResponse } from "next/server";
import { hasLlmApiKey } from "@/lib/geminiClient";
import { getGroqApiKey } from "@/lib/groqClient";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "badge-and-bluff",
      geminiConfigured: hasLlmApiKey(),
      groqConfigured: Boolean(getGroqApiKey()),
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
