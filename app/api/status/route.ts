import { geminiConfigured } from "@/lib/gemini";

export const dynamic = "force-dynamic";

export function GET() {
  // Only reports whether a key exists. The key itself never leaves the server.
  return Response.json({ ai: geminiConfigured() });
}
