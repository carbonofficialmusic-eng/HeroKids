import { readFileSync } from "node:fs";
import { createInstance } from "i18next";
import { expect, it } from "vitest";

const languages = ["de", "en", "fr", "es", "pt", "sv", "ja", "ko", "zh"];

it.each(languages)("resolves the Fokus participant label in %s without fallback", async language => {
  const translation = JSON.parse(readFileSync(new URL(`../locales/${language}/translation.json`, import.meta.url), "utf8"));
  const instance = createInstance();
  await instance.init({
    lng: language,
    fallbackLng: false,
    resources: { [language]: { translation } },
  });
  expect(typeof translation.tasks.participants).toBe("string");
  expect(translation.tasks.participants.trim()).not.toBe("");
  expect(instance.exists("tasks.participants")).toBe(true);
  expect(instance.t("tasks.participants")).toBe(translation.tasks.participants);
});
