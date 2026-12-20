import { analyzeScopeRequest } from "../ai/provider.ts";
import { AnalyzeRequestSchema } from "../validation/brief-schema.ts";

export async function handleAnalyzeRequest(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? "Invalid project request.";
    return Response.json(
      { error: message, issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeScopeRequest(parsed.data.projectRequest);
    return Response.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to analyse the project request right now.";
    return Response.json(
      { error: message },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
