// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import type { FamilyMember } from "@shared/schema";

const api = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/lib/queryClient", () => ({ apiRequest: api }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-fokus", () => ({ memberInitials: () => "TE", useFokus: () => ({ active: true }) }));
vi.mock("@/lib/skins", () => ({
  getAvatarUrl: (_skin: unknown, url: string) => url,
  SKIN_IMAGES: {},
}));
vi.mock("@/components/avatar-selector", () => ({
  AvatarSelector: (props: any) => (
    <div>
      {props.uploadedAvatarUrl && <img src={props.uploadedAvatarUrl} alt="saved photo preview" />}
      <button type="button" onClick={() => props.onCustomUpload(new File(["photo"], "photo.png", { type: "image/png" }))}>Choose photo</button>
    </div>
  ),
}));

import { FokusProfileControl } from "../components/fokus/fokus-profile-control";

afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

const setup = (role: "parent" | "child", uploadFails = false) => {
  let serverMember = { id: role, displayName: "Test", role, avatarUrl: "/objects/old-photo.png", avatarHistory: ["/objects/old-photo.png", "/objects/older-photo.png", "/objects/oldest-photo.png"], useCustomAvatar: true, color: "#123456" } as FamilyMember;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(["/api/family-members/current"], serverMember);
  api.mockImplementation(async (method, url, body) => {
    if (url === "/api/upload-avatar-url") return { ok: true, json: async () => ({ uploadURL: "https://upload.example/photo" }) };
    if (url === "/api/avatar") return { ok: true, json: async () => ({ avatarUrl: "/objects/new-photo.png" }) };
    if (method === "PUT" && url === `/api/family-members/${role}`) {
      serverMember = { ...serverMember, ...body };
      return { json: async () => serverMember };
    }
    throw new Error(`Unexpected API request: ${method} ${url}`);
  });
  const upload = vi.fn().mockResolvedValue({ ok: !uploadFails });
  vi.stubGlobal("fetch", upload);
  function Board() {
    const { data } = useQuery({ queryKey: ["/api/family-members/current"], queryFn: async () => serverMember });
    return <FokusProfileControl member={data!} />;
  }
  render(<QueryClientProvider client={client}><Board /></QueryClientProvider>);
  return upload;
};

it.each(["parent", "child"] as const)("keeps the %s photo on the board and in the reopened editor", async role => {
  const upload = setup(role);
  const trigger = screen.getByTestId("button-fokus-edit-profile");
  expect(trigger.querySelector("img")?.getAttribute("src")).toBe("/objects/old-photo.png");
  fireEvent.click(trigger);
  expect(screen.getByAltText("saved photo preview").getAttribute("src")).toBe("/objects/old-photo.png");
  fireEvent.click(screen.getByText("Choose photo"));
  fireEvent.click(screen.getByTestId("button-submit-edit"));
  await waitFor(() => expect(screen.queryByTestId("dialog-edit-member")).toBeNull());
  expect(api).toHaveBeenCalledWith("POST", "/api/upload-avatar-url");
  expect(upload).toHaveBeenCalledWith("https://upload.example/photo", expect.objectContaining({ method: "PUT", body: expect.any(File) }));
  expect(api).toHaveBeenCalledWith("PUT", "/api/avatar", { avatarUrl: "https://upload.example/photo" });
  expect(api).toHaveBeenCalledWith("PUT", `/api/family-members/${role}`, expect.objectContaining({ avatarUrl: "/objects/new-photo.png", useCustomAvatar: true }));
  expect(trigger.querySelector("img")?.getAttribute("src")).toBe("/objects/new-photo.png");
  fireEvent.click(trigger);
  expect(screen.getByAltText("saved photo preview").getAttribute("src")).toBe("/objects/new-photo.png");
});

it("does not overwrite the saved profile when uploading fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  setup("child", true);
  fireEvent.click(screen.getByTestId("button-fokus-edit-profile"));
  fireEvent.click(screen.getByText("Choose photo"));
  fireEvent.click(screen.getByTestId("button-submit-edit"));
  await waitFor(() => expect(toast).toHaveBeenCalled());
  expect(screen.getByTestId("dialog-edit-member")).toBeTruthy();
  expect(api.mock.calls.some(([, url]) => url === "/api/family-members/child")).toBe(false);
  expect(screen.getByTestId("button-fokus-edit-profile").querySelector("img")?.getAttribute("src")).toBe("/objects/old-photo.png");
});

it.each(["parent", "child"] as const)("lets the %s reuse any of the last three photos without uploading", async role => {
  const upload = setup(role);
  fireEvent.click(screen.getByTestId("button-fokus-edit-profile"));
  expect(screen.getAllByTestId(/button-recent-avatar-/)).toHaveLength(3);
  expect(screen.getByTestId("button-recent-avatar-2").querySelector("img")?.getAttribute("src"))
    .toBe("/objects/oldest-photo.png");
  fireEvent.click(screen.getByTestId("button-recent-avatar-2"));
  expect(screen.getByAltText("saved photo preview").getAttribute("src")).toBe("/objects/oldest-photo.png");
  fireEvent.click(screen.getByTestId("button-submit-edit"));
  await waitFor(() => expect(screen.queryByTestId("dialog-edit-member")).toBeNull());
  expect(upload).not.toHaveBeenCalled();
  expect(api).toHaveBeenCalledWith("PUT", `/api/family-members/${role}`, expect.objectContaining({
    avatarUrl: "/objects/oldest-photo.png", useCustomAvatar: true,
  }));
  fireEvent.click(screen.getByTestId("button-fokus-edit-profile"));
  expect(screen.getByAltText("saved photo preview").getAttribute("src")).toBe("/objects/oldest-photo.png");
});
