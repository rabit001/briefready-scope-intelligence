import { expect, test } from "@playwright/test";
import {
  AMBIGUOUS_REQUEST_RESPONSE,
  BAKERY_REQUEST,
  INVALID_API_RESPONSE,
  MISSING_EVIDENCE_RESPONSE,
  PROVIDER_ERROR_RESPONSE,
  VALID_ANALYSIS_RESPONSE,
} from "./fixtures/analyze-responses";

test.describe("BriefReady E2E Workflows", () => {
  test("A. Onboarding appears, loads sample, dismisses, and persists across reload", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("Quick start")).toBeVisible();

    await page.getByRole("button", { name: "SaaS Client Portal" }).click();
    const textarea = page.locator("#project-request");
    await expect(textarea).not.toHaveValue("");

    await page.getByRole("button", { name: /Dismiss/i }).click();
    await expect(page.getByText("Quick start")).toBeHidden();

    await page.reload();
    await expect(page.getByText("Quick start")).toBeHidden();
  });

  test("B. Analysis renders loading state, mocked AI brief, and handles provider/invalid errors without Demo Mode fallback", async ({
    page,
  }) => {
    await page.route("**/api/analyze", async (route) => {
      await new Promise((r) => setTimeout(r, 250));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(VALID_ANALYSIS_RESPONSE),
      });
    });

    await page.goto("/");
    await page.locator("#project-request").fill(BAKERY_REQUEST);
    await page.getByRole("button", { name: "Analyse Scope" }).click();

    await expect(page.getByRole("status")).toBeVisible();
    await expect(page.getByText("AI (gemini)")).toBeVisible();
    await expect(page.getByText("Demo Mode (No AI Key)")).toBeHidden();
    await expect(
      page.getByText("Display bakery products to customers")
    ).toBeVisible();

    // Provider 502 error
    await page.unroute("**/api/analyze");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: PROVIDER_ERROR_RESPONSE.status,
        contentType: "application/json",
        body: JSON.stringify(PROVIDER_ERROR_RESPONSE.body),
      });
    });

    await page.getByRole("button", { name: "New Brief" }).click();
    await page.locator("#project-request").fill(BAKERY_REQUEST);
    await page.getByRole("button", { name: "Analyse Scope" }).click();

    const errorAlert = page
      .getByRole("alert")
      .filter({ hasText: "Analysis failed" });
    await expect(errorAlert).toContainText(
      "Gemini is temporarily unavailable (HTTP 429)"
    );
    await expect(page.getByText("Demo Mode (No AI Key)")).toBeHidden();

    // Invalid API response
    await page.unroute("**/api/analyze");
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: INVALID_API_RESPONSE.status,
        contentType: "application/json",
        body: JSON.stringify(INVALID_API_RESPONSE.body),
      });
    });

    await page.getByRole("button", { name: "Retry" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Analysis failed" })
    ).toContainText("Analysis failed");
  });

  test("C & D. Evidence Ledger invalidates edited quotes, updates Scope Completeness, and renders Priority Radar & Ripple Map", async ({
    page,
  }) => {
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(VALID_ANALYSIS_RESPONSE),
      });
    });

    await page.goto("/");
    await page.locator("#project-request").fill(BAKERY_REQUEST);
    await page.getByRole("button", { name: "Analyse Scope" }).click();

    await expect(page.getByText("Scope Evidence Coverage")).toBeVisible();
    await expect(page.getByText('Verified quote: “see our products”')).toBeVisible();

    // Edit confirmed requirement -> invalidates verification
    const firstConfirmed = page
      .locator('textarea[aria-label^="Confirmed Requirements:"]')
      .first();
    await firstConfirmed.click();
    await page.keyboard.type(" with online checkout");
    await firstConfirmed.blur();

    await expect(
      page.getByText('Verified quote: “see our products”')
    ).toBeHidden();

    // Priority Radar & Ripple Map
    await expect(page.getByText("P20 Critical")).toBeVisible();
    await expect(
      page.getByText("Possible impacts only — not approved requirements")
    ).toBeVisible();

    // Interactive Scope Ripple Map source selection & clear
    const rippleSourceBtn = page.getByRole("button", {
      name: "Hosting environment and domain ownership",
      exact: true,
    });
    await rippleSourceBtn.click();
    await expect(rippleSourceBtn).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /All sources/i }).click();
    await expect(rippleSourceBtn).toHaveAttribute("aria-pressed", "false");

    // Update Impact on second missing decision (3 -> 5 => P15 High)
    const impactSelect = page.getByLabel(
      "Impact for Target launch date for 'quickly'"
    );
    await impactSelect.selectOption("5");
    await expect(page.getByText("P15 High")).toBeVisible();
  });

  test("E & F. Copy, Markdown download, LocalStorage persistence, and blocked storage resilience", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(AMBIGUOUS_REQUEST_RESPONSE),
      });
    });

    await page.goto("/");
    await page
      .locator("#project-request")
      .fill(AMBIGUOUS_REQUEST_RESPONSE.brief.originalRequest);
    await page.getByRole("button", { name: "Analyse Scope" }).click();

    await expect(page.getByText("To be confirmed").first()).toBeVisible();

    // Copy Complete Brief
    await page.getByRole("button", { name: "Copy Complete Brief" }).click();
    await expect(page.getByRole("button", { name: "Copied Brief" })).toBeVisible();

    // Download (.md)
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download (.md)" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("briefready-scope-brief.md");

    // Reload persistence
    await page.reload();
    await expect(
      page.getByText("Business management platform")
    ).toBeVisible();

    // Blocked localStorage does not crash
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("Blocked");
        },
      });
    });
    await page.goto("/");
    await expect(page.locator("#project-request")).toBeVisible();
  });

  test("G. Responsive layout has no horizontal overflow across mobile, tablet, and desktop viewports", async ({
    page,
  }) => {
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MISSING_EVIDENCE_RESPONSE),
      });
    });

    const viewports = [
      { width: 320, height: 700 },
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ];

    await page.setViewportSize(viewports[4]);
    await page.goto("/");
    await page.locator("#project-request").fill(BAKERY_REQUEST);
    await page.getByRole("button", { name: "Analyse Scope" }).click();
    await expect(page.getByText("Online ordering with Stripe")).toBeVisible();
    await expect(
      page.getByText("No downstream scope ripples mapped for this brief yet.")
    ).toBeVisible();

    await page.setViewportSize({ width: 320, height: 700 });
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
    }
  });

  test("H. Scope Change Simulator persists multi-simulation history and decisions across reload", async ({
    page,
  }) => {
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(VALID_ANALYSIS_RESPONSE),
      });
    });
    let simCount = 0;
    await page.route("**/api/simulate-change", async (route) => {
      simCount += 1;
      const body = route.request().postDataJSON() as { proposedChange: string };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          mode: "ai",
          provider: "groq",
          impact: {
            id: `change-${simCount}`,
            proposedChange: body.proposedChange,
            summary: `Summary for ${body.proposedChange}`,
            newOrModifiedRequirements: [`[Proposed] ${body.proposedChange}`],
            affectedExistingRequirements: ["Display bakery products to customers"],
            affectedDeliverables: ["Bakery product showcase MVP"],
            downstreamDependencies: ["Possible impact: Real-time status API"],
            newUnansweredDecisions: [
              {
                id: `change-miss-${simCount}`,
                text: `Decision for ${body.proposedChange}`,
                impact: 4,
                dependency: 4,
                rationale: "Blocks tracking UI and API.",
              },
            ],
            potentialRisks: ["Scope expansion"],
            clarificationQuestions: [`Question for ${body.proposedChange}?`],
            decision: "pending",
            createdAt: "2026-12-28T00:00:00.000Z",
          },
        }),
      });
    });

    await page.goto("/");
    await page.locator("#project-request").fill(BAKERY_REQUEST);
    await page.getByRole("button", { name: "Analyse Scope" }).click();
    await expect(page.getByText("Scope Change Simulator")).toBeVisible();

    // 1. Simulate and Accept
    await page
      .getByLabel("Proposed scope change")
      .fill("Add real-time order tracking");
    await page.getByRole("button", { name: "Simulate Change" }).click();
    await expect(
      page.getByText("Summary for Add real-time order tracking")
    ).toBeVisible();
    await page.getByRole("button", { name: "Accept Change" }).click();
    await expect(page.getByText("Status: accepted")).toBeVisible();

    // 2. Simulate and Send for Review
    await page
      .getByLabel("Proposed scope change")
      .fill("Add loyalty points program");
    await page.getByRole("button", { name: "Simulate Change" }).click();
    await expect(
      page.getByText("Summary for Add loyalty points program")
    ).toBeVisible();
    await page.getByRole("button", { name: "Send for Review" }).click();
    await expect(page.getByText("Status: review")).toBeVisible();

    // 3. Simulate and Reject
    await page
      .getByLabel("Proposed scope change")
      .fill("Add cryptocurrency checkout");
    await page.getByRole("button", { name: "Simulate Change" }).click();
    await expect(
      page.getByText("Summary for Add cryptocurrency checkout")
    ).toBeVisible();
    await page.getByRole("button", { name: "Reject Change" }).click();
    await expect(page.getByText("Status: rejected")).toBeVisible();

    // Reload and verify all 3 remain in history with their statuses
    await page.reload();
    await expect(page.getByText("Simulation History (3)")).toBeVisible();
    const historyList = page.getByLabel("Scope Change History");
    await expect(
      historyList.getByRole("button", { name: /Add real-time order tracking.*accepted/i })
    ).toBeVisible();
    await expect(
      historyList.getByRole("button", { name: /Add loyalty points program.*review/i })
    ).toBeVisible();
    await expect(
      historyList.getByRole("button", { name: /Add cryptocurrency checkout.*rejected/i })
    ).toBeVisible();

    // Inspect second simulation and update its decision; verify others unchanged and no duplicate requirements
    await historyList
      .getByRole("button", { name: /Add loyalty points program/i })
      .click();
    await expect(
      page.getByText("Summary for Add loyalty points program")
    ).toBeVisible();
    await page.getByRole("button", { name: "Accept Change" }).click();
    await expect(
      historyList.getByRole("button", { name: /Add loyalty points program.*accepted/i })
    ).toBeVisible();
    await expect(
      historyList.getByRole("button", { name: /Add cryptocurrency checkout.*rejected/i })
    ).toBeVisible();
    await expect(
      page.getByLabel(
        "Unclear Requirements: [Proposed] Add real-time order tracking"
      )
    ).toHaveCount(1);
  });
});
