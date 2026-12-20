export const DEFAULT_ESTIMATE_MIN_SEC = 20;
export const DEFAULT_ESTIMATE_MAX_SEC = 35;
export const DEFAULT_ESTIMATE_TARGET_SEC = 28;

export function formatElapsedSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function computeMedianDurationMs(historyMs: number[]): number | null {
  const valid = historyMs
    .filter((ms) => Number.isFinite(ms) && ms > 0)
    .sort((a, b) => a - b);
  if (valid.length === 0) return null;
  const mid = Math.floor(valid.length / 2);
  if (valid.length % 2 === 1) {
    return valid[mid];
  }
  return Math.round((valid[mid - 1] + valid[mid]) / 2);
}

export function getEstimatedTargetSeconds(historyMs: number[]): number {
  const medianMs = computeMedianDurationMs(historyMs);
  if (medianMs === null || historyMs.length < 2) {
    return DEFAULT_ESTIMATE_TARGET_SEC;
  }
  return Math.max(5, Math.round(medianMs / 1000));
}

export function getRemainingEstimateLabel(
  elapsedSec: number,
  targetSec: number
): string {
  if (elapsedSec >= targetSec) {
    return "Taking longer than expected...";
  }
  const remaining = Math.max(1, targetSec - elapsedSec);
  return `~${remaining}s remaining (approx.)`;
}

export function getAnalysisStageLabel(elapsedSec: number): string {
  if (elapsedSec < 2) return "Sending request...";
  if (elapsedSec < 12) return "Analysing project scope...";
  if (elapsedSec < 22) return "Validating source evidence...";
  return "Preparing your brief...";
}
