const STORAGE_KEY = "briefready-onboarding-dismissed";

export function hasDismissedOnboarding(
  storage: Pick<Storage, "getItem">
): boolean {
  try {
    return storage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveOnboardingDismissed(
  storage: Pick<Storage, "setItem">
): void {
  try {
    storage.setItem(STORAGE_KEY, "true");
  } catch {
    // The guide remains dismissible for this session even when storage is blocked.
  }
}
