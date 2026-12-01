// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const platform = vi.hoisted(() => ({ value: "web" }));
const getPhoto = vi.hoisted(() => vi.fn());
vi.mock("@capacitor/core", () => ({ Capacitor: { getPlatform: () => platform.value } }));
vi.mock("@capacitor/camera", () => ({
  Camera: { getPhoto }, CameraResultType: { DataUrl: "dataUrl" }, CameraSource: { Prompt: "PROMPT" },
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-fokus", () => ({ useFokus: () => ({ active: false }) }));
vi.mock("@/lib/cameraUtils", () => ({
  isPhotoPickerCancelError: () => false, kickScrollReset: vi.fn(), markPhotoUsed: vi.fn(), kickHeaderRepaint: vi.fn(),
}));

import { AvatarSelector } from "../components/avatar-selector";

afterEach(() => { cleanup(); vi.restoreAllMocks(); platform.value = "web"; });

function setup(uploadedAvatarUrl: string | null) {
  const onCustomUpload = vi.fn();
  render(<AvatarSelector selectedAvatar="/objects/saved" selectedColor="#123456"
    onAvatarSelect={vi.fn()} onColorSelect={vi.fn()} onCustomUpload={onCustomUpload}
    uploadedAvatarUrl={uploadedAvatarUrl} />);
  return onCustomUpload;
}

it.each([null, "/objects/saved"])("keeps the web upload available with saved photo %s", async photo => {
  const onUpload = setup(photo);
  const input = screen.getByTestId("input-avatar-upload");
  const click = vi.spyOn(input, "click");
  fireEvent.click(screen.getByTestId("button-upload-avatar"));
  expect(click).toHaveBeenCalledOnce();
  const replacement = new File(["new photo"], "replacement.png", { type: "image/png" });
  fireEvent.change(input, { target: { files: [replacement] } });
  expect(onUpload).toHaveBeenCalledWith(replacement);
  await waitFor(() => expect(screen.getByAltText("Custom avatar").getAttribute("src")).toContain("data:image/png"));
  expect(screen.getByTestId("button-upload-avatar")).toBeTruthy();
});

it("opens the native photo picker without removing the current photo first", async () => {
  platform.value = "ios";
  getPhoto.mockResolvedValue({});
  setup("/objects/saved");
  fireEvent.click(screen.getByTestId("button-upload-avatar"));
  await waitFor(() => expect(getPhoto).toHaveBeenCalledWith(expect.objectContaining({ source: "PROMPT" })));
  expect(screen.getByAltText("Custom avatar").getAttribute("src")).toBe("/objects/saved");
  expect(screen.getByTestId("button-upload-avatar")).toBeTruthy();
});
