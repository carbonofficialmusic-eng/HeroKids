// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../components/fokus/fokus-avatar", () => ({ FokusAvatar: () => <span /> }));

import { FokusCareSidebar } from "../components/fokus/fokus-care-sidebar";

afterEach(cleanup);

describe("Fokus parent sidebar", () => {
  it("keeps shopping in tasks, members in settings and bonus in the profile menu", () => {
    const location = memoryLocation({ path: "/dashboard" });
    render(<Router hook={location.hook}><FokusCareSidebar approvals={3} memberName="Test" /></Router>);

    for (const label of ["fokus.shoppingInTasks", "fokus.members", "fokus.bonus"]) {
      expect(screen.queryByText(label)).toBeNull();
    }
    expect(screen.getByTestId("link-fokus-nav-tasks").getAttribute("href")).toBe("/tasks");
    expect(screen.getByTestId("link-fokus-nav-settings").getAttribute("href")).toBe("/settings");
    expect(screen.getAllByRole("link").filter(link => link.getAttribute("href") === "/settings")).toHaveLength(1);
    expect(screen.getByTestId("link-fokus-nav-tasks").textContent).toContain("3");
    expect(screen.getByTestId("link-fokus-nav-dashboard").getAttribute("aria-current")).toBe("page");
    expect(screen.getByTestId("link-fokus-nav-rewards").getAttribute("href")).toBe("/dashboard?view=rewards");
    expect(screen.getByTestId("link-fokus-nav-community").getAttribute("href")).toBe("/dashboard?view=community");
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });
});
