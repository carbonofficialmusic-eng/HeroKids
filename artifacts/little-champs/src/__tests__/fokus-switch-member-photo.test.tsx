// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { FamilyMember } from "@shared/schema";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-fokus", () => ({
  useFokus: () => ({ active: true }),
  memberInitials: (name: string) => name.slice(0, 2).toUpperCase(),
}));
vi.mock("@/lib/skins", () => ({
  getAvatarUrl: (_skin: unknown, photo: string | null) => photo,
}));
vi.mock("@/components/legacy-finale/legacy-winner-medal", () => ({
  WinnerAvatar: ({ children }: { children: React.ReactNode }) => children,
}));
import { SwitchMemberDialog } from "../components/switch-member-dialog";

afterEach(cleanup);

it("shows parents' and children's own photos, but no character skins in Fokus", () => {
  const members = [
    { id: "parent", displayName: "Papa", role: "parent", avatarUrl: "/objects/papa", useCustomAvatar: true, activeSkinId: "hero" },
    { id: "child", displayName: "Kind", role: "child", avatarUrl: "/objects/kind", useCustomAvatar: true },
    { id: "skin", displayName: "Skin", role: "child", avatarUrl: "/objects/unused", useCustomAvatar: false, activeSkinId: "hero" },
    { id: "empty", displayName: "Ohne", role: "child", avatarUrl: null, useCustomAvatar: false },
  ] as FamilyMember[];
  render(<SwitchMemberDialog open onOpenChange={vi.fn()} members={members} currentMember={members[0]}
    familyData={null} onSwitch={vi.fn()} />);
  expect(screen.getByTestId("button-select-member-parent").querySelector("img")?.getAttribute("src")).toBe("/objects/papa");
  expect(screen.getByTestId("button-select-member-child").querySelector("img")?.getAttribute("src")).toBe("/objects/kind");
  expect(screen.getByTestId("button-select-member-skin").querySelector("img")).toBeNull();
  expect(screen.getByTestId("button-select-member-empty").textContent).toContain("OH");
  fireEvent.error(screen.getByTestId("button-select-member-parent").querySelector("img")!);
  expect(screen.getByTestId("button-select-member-parent").textContent).toContain("PA");
});
