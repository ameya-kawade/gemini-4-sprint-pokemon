import { NextResponse } from "next/server";
import {
  evaluateOpenEndedRiddle,
  generateRiddleChallenge,
} from "@/lib/riddleService";

interface RiddleRequestBody {
  mode?: "generate" | "evaluate";
  excludeQuestions?: string[];
  question?: string;
  referenceAnswer?: string;
  playerAnswer?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RiddleRequestBody;

    if (body.mode === "generate") {
      const excludeQuestions = Array.isArray(body.excludeQuestions)
        ? body.excludeQuestions
            .filter((q): q is string => typeof q === "string")
            .slice(-40)
        : [];
      const { challenge, modelUsed, latencyMs } =
        await generateRiddleChallenge(excludeQuestions);

      return NextResponse.json(challenge, {
        headers: {
          "Server-Timing": `gemini;dur=${latencyMs};desc="${modelUsed}"`,
          "X-Gemini-Model": modelUsed,
          "X-Gemini-Latency-Ms": String(latencyMs),
        },
      });
    }

    if (body.mode === "evaluate") {
      if (
        typeof body.question !== "string" ||
        typeof body.referenceAnswer !== "string" ||
        typeof body.playerAnswer !== "string"
      ) {
        return NextResponse.json(
          { error: "Missing question, referenceAnswer, or playerAnswer." },
          { status: 400 }
        );
      }

      const { result, modelUsed, latencyMs } = await evaluateOpenEndedRiddle({
        question: body.question.slice(0, 300),
        referenceAnswer: body.referenceAnswer.slice(0, 120),
        playerAnswer: body.playerAnswer.slice(0, 220),
      });

      return NextResponse.json(result, {
        headers: {
          "Server-Timing": `gemini;dur=${latencyMs};desc="${modelUsed}"`,
          "X-Gemini-Model": modelUsed,
          "X-Gemini-Latency-Ms": String(latencyMs),
        },
      });
    }

    return NextResponse.json(
      { error: "Invalid riddle mode. Use 'generate' or 'evaluate'." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to process riddle request.",
      },
      { status: 500 }
    );
  }
}
