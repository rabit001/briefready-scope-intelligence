import assert from "node:assert/strict";
import test from "node:test";
import {
  hasDismissedOnboarding,
  saveOnboardingDismissed,
} from "../brief/onboarding-preference.ts";

test("onboarding is visible when no dismissal preference exists", () => {
  assert.equal(hasDismissedOnboarding({ getItem: () => null }), false);
});

test("onboarding dismissal is read and saved", () => {
  let stored: string | null = null;
  const storage = {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  };

  assert.equal(hasDismissedOnboarding(storage), false);
  saveOnboardingDismissed(storage);
  assert.equal(hasDismissedOnboarding(storage), true);
});

test("blocked browser storage does not crash onboarding", () => {
  const storage = {
    getItem: () => {
      throw new Error("Storage access denied");
    },
    setItem: () => {
      throw new Error("Storage access denied");
    },
  };

  assert.equal(hasDismissedOnboarding(storage), false);
  assert.doesNotThrow(() => saveOnboardingDismissed(storage));
});
