import crypto from "crypto";

/**
 * APNs device tokens are purely hexadecimal. Firebase registration tokens are
 * not (they contain ":" and other characters), so the token itself tells the
 * delivery service apart without touching the stored iOS tokens.
 */
export function isFcmToken(token: string): boolean {
  return !/^[0-9a-f]+$/i.test(token);
}

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

let cachedAccess: { value: string; expiresAt: number } | null = null;

function readServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed.project_id && parsed.client_email && parsed.private_key) return parsed;
  } catch {
    // Report below without echoing the secret.
  }
  throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not a valid service account");
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  if (cachedAccess && cachedAccess.expiresAt > Date.now() + 60_000) return cachedAccess.value;
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const signingInput = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = crypto.sign("RSA-SHA256", Buffer.from(signingInput), account.private_key);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${signingInput}.${signature.toString("base64url")}`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`FCM authentication failed (${response.status})`);
  const data = (await response.json()) as { access_token: string; expires_in: number };
  cachedAccess = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

export async function sendFcmPush(
  deviceToken: string,
  title: string,
  body: string,
  extra?: { notificationType?: string; memberId?: string },
): Promise<void> {
  const account = readServiceAccount();
  if (!account) {
    console.warn("[FCM] Secret not configured — skipping push");
    return;
  }
  const data = Object.fromEntries(
    Object.entries(extra ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await getAccessToken(account)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token: deviceToken,
          notification: { title, body },
          data,
          android: { priority: "HIGH", notification: { channel_id: "default", sound: "default" } },
        },
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) throw new Error(`FCM rejected push (${response.status})`);
}
