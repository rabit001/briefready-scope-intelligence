import { simulateScopeChange } from "../../../lib/ai/simulate-change.ts";
import { SimulateChangeRequestSchema } from "../../../lib/validation/brief-schema.ts";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = SimulateChangeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid simulation request." },
      { status: 400 }
    );
  }

  try {
    const result = await simulateScopeChange(
      parsed.data.proposedChange,
      parsed.data.brief
    );
    return Response.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to simulate scope change.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
