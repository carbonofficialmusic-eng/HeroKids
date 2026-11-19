import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { ObjectStorageService, objectStorageClient } from "../src/objectStorage";
import { handbookFiles, handbookObjectPath } from "../src/lib/handbooks";

// Run from this artifact: pnpm exec tsx scripts/upload-handbooks.ts
// Uploads the supplied originals unchanged; never prints storage configuration.
const sourceDir = new URL("../../../attached_assets/", import.meta.url);
const entries = await readdir(sourceDir);
const service = new ObjectStorageService();
const targetRoot = service.getPublicObjectSearchPaths()[0].replace(/^\/+|\/+$/g, "");
const [bucketName, ...prefix] = targetRoot.split("/");
if (!bucketName || !prefix.length) throw new Error("Public asset storage is not configured");
const bucket = objectStorageClient.bucket(bucketName);

for (const [language, filename] of Object.entries(handbookFiles)) {
  const base = filename.slice(0, -4);
  const matches = entries.filter(name => name.startsWith(`${base}_`) && name.endsWith(".pdf"));
  if (matches.length !== 1) throw new Error(`Expected exactly one supplied PDF for ${language}`);
  const data = await readFile(new URL(matches[0], sourceDir));
  if (data.subarray(0, 5).toString() !== "%PDF-") throw new Error(`Invalid PDF for ${language}`);
  const sha256 = createHash("sha256").update(data).digest("hex");
  const object = bucket.file([...prefix, handbookObjectPath(language as keyof typeof handbookFiles)].join("/"));
  const [exists] = await object.exists();
  if (exists) {
    const [metadata] = await object.getMetadata();
    if (metadata.metadata?.sha256 !== sha256) {
      throw new Error(`A different ${language} edition already exists; choose a new edition instead of overwriting it`);
    }
  } else {
    await object.save(data, {
      resumable: true,
      validation: "crc32c",
      preconditionOpts: { ifGenerationMatch: 0 },
      metadata: { contentType: "application/pdf", metadata: { sha256 } },
    });
  }
  const [metadata] = await object.getMetadata();
  if (Number(metadata.size) !== data.length) throw new Error(`Upload size mismatch for ${language}`);
  console.log(`${language}: verified ${data.length} bytes`);
}
