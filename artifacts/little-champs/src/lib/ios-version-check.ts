export const IOS_APP_STORE_URL = "https://apps.apple.com/app/id6778834955";

const SEMVER_PATTERN = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/i;

/**
 * Parses a numeric dot-separated app version (e.g. "1.3", "1.4.0", "1.10.2").
 * Returns null for empty or malformed inputs so version checks always fail open.
 */
export function parseSemver(raw: string | null | undefined): [number, number, number] | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = SEMVER_PATTERN.exec(trimmed);
  if (!match) return null;
  const major = Number.parseInt(match[1], 10);
  const minor = match[2] !== undefined ? Number.parseInt(match[2], 10) : 0;
  const patch = match[3] !== undefined ? Number.parseInt(match[3], 10) : 0;
  if (!Number.isFinite(major) || !Number.isFinite(minor) || !Number.isFinite(patch)) {
    return null;
  }
  return [major, minor, patch];
}

/**
 * Returns true strictly when both versions parse cleanly and `installed < minimum`.
 * Always returns false (fail-open) if either version is empty, missing, or invalid.
 */
export function isVersionOlder(
  installed: string | null | undefined,
  minimum: string | null | undefined,
): boolean {
  const current = parseSemver(installed);
  const min = parseSemver(minimum);
  if (!current || !min) return false;
  for (let i = 0; i < 3; i += 1) {
    if (current[i] < min[i]) return true;
    if (current[i] > min[i]) return false;
  }
  return false;
}
