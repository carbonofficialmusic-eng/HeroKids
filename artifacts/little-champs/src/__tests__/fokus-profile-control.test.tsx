// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import type { FamilyMember } from "@shared/schema";

const api = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/lib/queryClient", () => ({ apiRequest: api }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../components/fokus/fokus-avatar", () => ({ FokusAvatar: ({ name, src }: { name: string; src?: string }) => <span>{name}{src && <img src={src} alt="profile" />}</span> }));
vi.mock("@/components/edit-member-dialog", () => ({
  EditMemberDialog: (props: any) => (
    <div role="dialog" data-role-edit={String(props.allowRoleEdit)} data-device-restricted={String(props.deviceLinkRestricted)}>
      <span>{props.member.id}</span>
      <button onClick={() => props.onOpenChange(false)}>Cancel</button>
      <button onClick={() => props.onSubmit("different-member", { displayName: "New name", role: "parent", avatarUrl: "/avatar.png", color: "#123456" })}>Save</button>
    </div>
  ),
}));

import { FokusProfileControl } from "../components/fokus/fokus-profile-control";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const setup = (role: "parent" | "child") => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const member = { id: `current-${role}`, displayName: "Test", role, hasActiveDeviceSessions: true } as unknown as FamilyMember;
  render(<QueryClientProvider client={client}><FokusProfileControl member={member} /></QueryClientProvider>);
  fireEvent.click(screen.getByTestId("button-fokus-edit-profile"));
};

it.each(["parent", "child"] as const)("opens the current %s profile directly without role editing", role => {
  setup(role);
  expect(screen.getByRole("dialog").textContent).toContain(`current-${role}`);
  expect(screen.getByRole("dialog").getAttribute("data-role-edit")).toBe("false");
  expect(screen.getByRole("dialog").getAttribute("data-device-restricted")).toBe("true");
  fireEvent.click(screen.getByText("Cancel"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(api).not.toHaveBeenCalled();
});

it("saves only the active member and excludes role changes", async () => {
  api.mockResolvedValueOnce({ json: async () => ({ id: "current-child", displayName: "New name", avatarUrl: "/avatar.png", color: "#123456" }) });
  setup("child");
  fireEvent.click(screen.getByText("Save"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api).toHaveBeenCalledWith("PUT", "/api/family-members/current-child", {
    displayName: "New name", avatarUrl: "/avatar.png", color: "#123456",
  });
});

it("keeps the editor open and reports save failures", async () => {
  api.mockRejectedValueOnce(new Error("Save failed"));
  setup("parent");
  fireEvent.click(screen.getByText("Save"));
  await waitFor(() => expect(toast).toHaveBeenCalled());
  expect(screen.getByRole("dialog")).toBeTruthy();
});
