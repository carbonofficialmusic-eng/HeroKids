import crypto from "node:crypto";
import { Router } from "express";
import type { File } from "@google-cloud/storage";
import { ObjectStorageService } from "../objectStorage";
import { LEGACY_SKIN_ORDER, MIXED_SKIN_ORDER } from "../shared/skin-config";
import { logger } from "../lib/logger";

// Only these public illustration assets can be read. Never accept an object path.
const publicFiles = new Set([
  ...MIXED_SKIN_ORDER.map(id => `${id}.webp`),
  ...LEGACY_SKIN_ORDER.map(id => `${id}.webp`),
  "banner.webp",
  "intro-scene.webp",
  "card-background.webp",
]);
const storage = new ObjectStorageService();
const knownFiles = new Map<string, File>();
const bufferCache = new Map<string, { data: Buffer; etag: string }>();
const inflightDownloads = new Map<string, Promise<{ data: Buffer; etag: string } | null>>();
const MAX_CACHED_BYTES = 16 * 1024 * 1024; // 16 MB cap (~126 avatars total ~6 MB)
let cachedBytes = 0;

async function loadAssetBuffer(name: string): Promise<{ data: Buffer; etag: string } | null> {
  const existing = bufferCache.get(name);
  if (existing) return existing;

  let pending = inflightDownloads.get(name);
  if (!pending) {
    pending = (async () => {
      const file = knownFiles.get(name) ??
        await storage.searchPublicObject(`kid-starter/v1/${name}`);
      if (!file) return null;
      knownFiles.set(name, file);
      const [data] = await file.download();
      const etag = `"${crypto.createHash("sha1").update(data).digest("hex").slice(0, 16)}"`;
      const entry = { data, etag };
      if (cachedBytes + data.length <= MAX_CACHED_BYTES) {
        bufferCache.set(name, entry);
        cachedBytes += data.length;
      }
      return entry;
    })().finally(() => {
      inflightDownloads.delete(name);
    });
    inflightDownloads.set(name, pending);
  }
  return pending;
}

const router = Router();

router.get("/:file", async (req, res) => {
  const name = req.params.file;
  if (!publicFiles.has(name)) {
    res.status(404).end();
    return;
  }
  try {
    const asset = await loadAssetBuffer(name);
    if (!asset) {
      res.status(404).end();
      return;
    }
    res.set({
      "Content-Type": "image/webp",
      "Content-Length": String(asset.data.length),
      "ETag": asset.etag,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.headers["if-none-match"] === asset.etag) {
      res.status(304).end();
      return;
    }
    res.end(asset.data);
  } catch (error) {
    knownFiles.delete(name);
    bufferCache.delete(name);
    logger.error({ err: error, asset: name }, "Starter hero media unavailable");
    res.status(503).end();
  }
});

export default router;
