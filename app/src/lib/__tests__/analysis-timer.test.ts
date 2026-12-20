import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeMedianDurationMs,
  DEFAULT_ESTIMATE_TARGET_SEC,
  formatElapsedSeconds,
  getAnalysisStageLabel,
  getEstimatedTargetSeconds,
  getRemainingEstimateLabel,
} from "../brief/analysis-timer.ts";

describe("analysis-timer", () => {
  it("formats elapsed seconds as MM:SS", () => {
    assert.equal(formatElapsedSeconds(0), "00:00");
    assert.equal(formatElapsedSeconds(12), "00:12");
    assert.equal(formatElapsedSeconds(75), "01:15");
  });

  it("uses fallback estimate when history has fewer than 2 samples", () => {
    assert.equal(getEstimatedTargetSeconds([]), DEFAULT_ESTIMATE_TARGET_SEC);
    assert.equal(
      getEstimatedTargetSeconds([15000]),
      DEFAULT_ESTIMATE_TARGET_SEC
    );
  });

  it("computes rolling median when sufficient history is available", () => {
    assert.equal(computeMedianDurationMs([10000, 30000, 20000]), 20000);
    assert.equal(getEstimatedTargetSeconds([16000, 24000]), 20);
  });

  it("labels remaining time as approximate and switches when estimate expires", () => {
    assert.equal(
      getRemainingEstimateLabel(5, 28),
      "~23s remaining (approx.)"
    );
    assert.equal(
      getRemainingEstimateLabel(28, 28),
      "Taking longer than expected..."
    );
    assert.equal(
      getRemainingEstimateLabel(35, 28),
      "Taking longer than expected..."
    );
  });

  it("returns honest analysis stage labels", () => {
    assert.equal(getAnalysisStageLabel(0), "Sending request...");
    assert.equal(getAnalysisStageLabel(5), "Analysing project scope...");
    assert.equal(getAnalysisStageLabel(15), "Validating source evidence...");
    assert.equal(getAnalysisStageLabel(25), "Preparing your brief...");
  });
});
