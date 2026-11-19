import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";
import { Readable } from "node:stream";
import router from "./handbooks";
import { handbookFiles, handbookObjectPath } from "../lib/handbooks";

const mocks = vi.hoisted(() => ({ search: vi.fn(), error: vi.fn() }));
vi.mock("../objectStorage", () => ({
  ObjectStorageService: class {
    searchPublicObject = mocks.search;
  },
}));
vi.mock("../lib/logger", () => ({ logger: { error: mocks.error } }));

const original = Buffer.from("%PDF-1.7\nOriginal handbook bytes\n%%EOF");
let server: Server;
let base: string;

beforeAll(async () => {
  const app = express();
  app.use((req, _res, next) => {
    if (!req.headers["x-legacy-request"]) req.log = { error: mocks.error } as any;
    next();
  });
  app.use("/api", router);
  await new Promise<void>(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server unavailable");
  base = `http://127.0.0.1:${address.port}`;
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.search.mockImplementation(async () => ({
    getMetadata: async () => [{ size: original.length }],
    createReadStream: () => Readable.from(original),
  }));
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise<void>(resolve => server.close(() => resolve()));
});

it.each(Object.keys(handbookFiles) as (keyof typeof handbookFiles)[])(
  "serves the %s PDF as a public download with the correct filename",
  async language => {
    const response = await fetch(`${base}/api/handbooks/${language}/download`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(`attachment; filename="${handbookFiles[language]}"`);
    expect(response.headers.get("content-language")).toBe(language === "zh" ? "zh-CN" : language === "pt" ? "pt-PT" : language);
    expect(Buffer.from(await response.arrayBuffer())).toEqual(original);
    expect(mocks.search).toHaveBeenCalledWith(handbookObjectPath(language));
  },
);

it("uses inline viewing for the native PDF browser", async () => {
  const response = await fetch(`${base}/api/handbooks/de`);
  expect(response.headers.get("content-disposition")).toMatch(/^inline;/);
  await response.arrayBuffer();
});

it("rejects unsupported languages without touching storage", async () => {
  const response = await fetch(`${base}/api/handbooks/not-a-language/download`);
  expect(response.status).toBe(400);
  expect(mocks.search).not.toHaveBeenCalled();
});

it("reports a missing edition instead of silently serving another language", async () => {
  mocks.search.mockResolvedValueOnce(null);
  const response = await fetch(`${base}/api/handbooks/ko/download`);
  expect(response.status).toBe(404);
});

it("reports temporary storage failures explicitly", async () => {
  mocks.search.mockRejectedValueOnce(new Error("Storage unavailable"));
  const response = await fetch(`${base}/api/handbooks/en/download`);
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(mocks.error).toHaveBeenCalled();
});

it("also handles storage errors in the legacy server without per-request logging", async () => {
  mocks.search.mockRejectedValueOnce(new Error("Storage unavailable"));
  const response = await fetch(`${base}/api/handbooks/en/download`, { headers: { "x-legacy-request": "1" } });
  expect(response.status).toBe(503);
  expect(mocks.error).toHaveBeenCalled();
});
