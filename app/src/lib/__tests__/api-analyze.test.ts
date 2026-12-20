import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleAnalyzeRequest as POST } from "../api/analyze-handler.ts";

describe("POST /api/analyze", () => {
  it("returns 400 for malformed JSON", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });

    const res = await POST(req);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: string };
    assert.ok(body.error);
  });

  it("returns 400 when projectRequest fails validation", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectRequest: "short" }),
    });

    const res = await POST(req);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: string };
    assert.ok(body.error);
  });

  it("returns 200 with structured brief in demo mode when no AI key is set", async () => {
    const originalKeys = {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    };
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const requestText =
        "Build a modern customer feedback portal with login and CSV export.";
      const req = new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectRequest: requestText }),
      });

      const res = await POST(req);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store");

      const data = (await res.json()) as {
        mode: string;
        brief: { originalRequest: string; deliverables: unknown[] };
      };
      assert.equal(data.mode, "demo");
      assert.equal(data.brief.originalRequest, requestText);
      assert.ok(data.brief.deliverables.length > 0);
    } finally {
      if (originalKeys.OPENAI_API_KEY)
        process.env.OPENAI_API_KEY = originalKeys.OPENAI_API_KEY;
      if (originalKeys.ANTHROPIC_API_KEY)
        process.env.ANTHROPIC_API_KEY = originalKeys.ANTHROPIC_API_KEY;
      if (originalKeys.GEMINI_API_KEY)
        process.env.GEMINI_API_KEY = originalKeys.GEMINI_API_KEY;
    }
  });
});
