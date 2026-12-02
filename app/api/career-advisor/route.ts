import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";

const promptSchema = z.object({ question: z.string().trim().min(1).max(4000) });
const responseSchema = z.object({ response: z.string().min(1) });
const chatResponseSchema = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().min(1) }) })).min(1) });
const system = "You are a career advisor for university students. Offer practical, inclusive career advice. Be clear about uncertainty and do not invent job listings, qualifications, or university policies.";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== "student") {
    return Response.json({ error: "Student sign-in is required." }, { status: 401 });
  }
  try {
    rateLimit(`career-advisor:${session.user.id}`, 20, 60 * 60_000);
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = promptSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Enter a question of up to 4,000 characters." }, { status: 400 });
    const model = process.env.CAREER_AI_MODEL?.trim();
    if (!model) return Response.json({ error: "The career advisor is not configured. Contact an administrator." }, { status: 503 });
    const protocol = process.env.CAREER_AI_PROTOCOL || "ollama";
    if (protocol !== "ollama" && protocol !== "llama.cpp") {
      console.error("Career advisor protocol is invalid.");
      return Response.json({ error: "The career advisor is not configured correctly." }, { status: 503 });
    }
    const base = new URL(process.env.CAREER_AI_URL || (protocol === "ollama" ? "http://127.0.0.1:11434" : "http://127.0.0.1:8080"));
    if (base.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(base.hostname) || base.username || base.password) {
      console.error("Career advisor URL must use a local HTTP service.");
      return Response.json({ error: "The career advisor is not configured correctly." }, { status: 503 });
    }
    const response = await fetch(new URL(protocol === "ollama" ? "/api/generate" : "/v1/chat/completions", base), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify(protocol === "ollama" ? {
        model, stream: false, system, prompt: parsed.data.question,
      } : {
        model, stream: false, max_tokens: 512,
        messages: [{ role: "system", content: system }, { role: "user", content: parsed.data.question }],
      }),
    });
    if (!response.ok) {
      console.error("Career advisor model service returned status", response.status);
      return Response.json({ error: "The career advisor is temporarily unavailable." }, { status: 503 });
    }
    const bodyResult: unknown = await response.json();
    const result = protocol === "ollama" ? responseSchema.safeParse(bodyResult) : chatResponseSchema.safeParse(bodyResult);
    if (!result.success) {
      console.error("Career advisor model service returned an invalid response.");
      return Response.json({ error: "The career advisor returned an invalid response." }, { status: 502 });
    }
    const answer = "response" in result.data ? result.data.response : result.data.choices[0].message.content;
    return Response.json({ answer }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof RateLimitError) return Response.json({ error: "Too many requests. Try again later." }, { status: 429 });
    console.error("Career advisor request failed:", error);
    return Response.json({ error: "The career advisor is temporarily unavailable." }, { status: 503 });
  }
}
