import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("factory reset medal disclosure", () => {
  it.each(["de", "en", "es", "fr", "ja", "ko", "pt", "sv", "zh"])("explicitly includes medals in %s", language => {
    const translation = JSON.parse(readFileSync(new URL(`../locales/${language}/translation.json`, import.meta.url), "utf8"));
    expect(translation.settings.allMedals).toBeTypeOf("string");
    expect(translation.settings.allMedals.trim().length).toBeGreaterThan(5);
  });
  it("includes medals in the actual reset confirmation", () => {
    const settings = readFileSync(new URL("../pages/settings.tsx", import.meta.url), "utf8");
    expect(settings).toContain("<li>{t('settings.allMedals')}</li>");
  });
});
