import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const settings = readFileSync(new URL("../pages/settings.tsx", import.meta.url), "utf8");

describe("Legacy finale placement in settings", () => {
  it("renders the shared settings control exactly once", () => {
    expect(settings.match(/<LegacyFinaleSettings\s*\/>/g)).toHaveLength(1);
  });

  it("keeps it first in motivation settings, not below statistics", () => {
    expect(settings).toMatch(/activeSection === "motivation" && \(\s*<>\s*<LegacyFinaleSettings \/>/);
    const finale = settings.indexOf("<LegacyFinaleSettings />");
    const categories = settings.indexOf('testId="group-categories"');
    const statistics = settings.indexOf('data-testid="button-open-analytics"');
    expect(finale).toBeLessThan(categories);
    expect(finale).toBeLessThan(statistics);
    expect(settings.slice(statistics)).not.toMatch(/<LegacyFinaleSettings\s*\/>/);
  });
});
