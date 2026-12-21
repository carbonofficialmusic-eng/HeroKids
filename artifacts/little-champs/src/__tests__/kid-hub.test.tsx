// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { KidHubBackBar, parseKidHubView } from "../components/kid-hub-home";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: string | { defaultValue?: string }) =>
      typeof opts === "string" ? opts : opts?.defaultValue ?? key,
  }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("KidHub shared navigation helpers", () => {
  it("parses URL query views safely and renders the back bar", () => {
    expect(parseKidHubView("?view=tasks")).toBe("tasks");
    expect(parseKidHubView("?view=rewards")).toBe("rewards");
    expect(parseKidHubView("?view=pinboard")).toBe("pinboard");
    expect(parseKidHubView("?view=leaderboard")).toBe("leaderboard");
    expect(parseKidHubView("?view=unknown")).toBe("home");
    expect(parseKidHubView("")).toBe("home");

    const onBack = vi.fn();
    render(<KidHubBackBar onBack={onBack} />);
    fireEvent.click(screen.getByTestId("button-kid-hub-back"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
