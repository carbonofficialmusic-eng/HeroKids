import { readFileSync } from "node:fs";
import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";

const languages = ["de", "en", "es", "fr", "ja", "ko", "pt", "sv", "zh"];
const surfaces = [
  "components/family-setup.tsx",
  "components/onboarding-wizard/onboarding-wizard.tsx",
  "hooks/useFamilyPackagePurchase.ts",
  "pages/auto-redirect.tsx",
  "pages/settings.tsx",
  "pages/analytics.tsx",
  "pages/pricing.tsx",
];
const bundles = Object.fromEntries(languages.map(language => [
  language,
  JSON.parse(readFileSync(new URL(`../locales/${language}/translation.json`, import.meta.url), "utf8")),
]));
const keys = new Set(surfaces.flatMap(path =>
  [...readFileSync(new URL(`../${path}`, import.meta.url), "utf8")
    .matchAll(/\bt\(\s*["']([^"']+)["']/g)].map(match => match[1]),
));
// Also cover keys selected through conditional expressions and templates.
for (const key of [
  "familySetup.familyNameRequired", "familySetup.displayNameRequired", "familySetup.joinCodeLength",
  "pricing.purchaseActivated", "pricing.purchaseSubscribed",
  "legacyFinale.intro.withTitle", "legacyFinale.intro.withDesc",
  "legacyFinale.intro.withoutTitle", "legacyFinale.intro.withoutDesc",
  "onboardingWizard.paidTitle", "memberOnboarding.title", "paywall.title",
  "pricing.billingMonthly", "pricing.billingYearly",
]) keys.add(key);
const lookup = (object: any, key: string): unknown => key.split(".").reduce((value, part) => value?.[part], object);
const variables = (text: string) => [...text.matchAll(/{{\s*([^}]+)\s*}}/g)].map(match => match[1].trim()).sort();

describe("translations for the recently changed app surfaces", () => {
  it.each(languages)("%s has every referenced text without relying on English fallback", async language => {
    const instance = createInstance();
    await instance.init({ lng: language, fallbackLng: false, resources: { [language]: { translation: bundles[language] } } });
    for (const key of keys) {
      const source = lookup(bundles.en, key);
      const value = lookup(bundles[language], key);
      expect(value, `${language}.${key}`).toBeDefined();
      expect(instance.exists(key), `${language}.${key} requires fallback`).toBe(true);
      if (typeof source === "string") {
        expect(typeof value, `${language}.${key}`).toBe("string");
        expect((value as string).trim(), `${language}.${key}`).not.toBe("");
        expect(variables(value as string), `${language}.${key}`).toEqual(variables(source));
      }
    }
    expect(instance.t("familySetup.setupStep", { step: 2 })).not.toContain("{{");
  });

  it("keeps the new native purchase success message separate from checkout errors", () => {
    const source = readFileSync(new URL("../hooks/useFamilyPackagePurchase.ts", import.meta.url), "utf8");
    expect(source).toContain('title: t("pricing.purchaseSuccessTitle")');
    expect(source).toContain('t(grantedTier ? "pricing.purchaseActivated" : "pricing.purchaseSubscribed")');
    expect(source).not.toContain('.replace("Fehler"');
    expect(source).not.toContain('"abonniert"');
  });
});
