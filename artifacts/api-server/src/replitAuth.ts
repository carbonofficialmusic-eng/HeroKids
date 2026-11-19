import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import * as cookieSignature from "cookie-signature";
import { z } from "zod/v4";
import crypto from "crypto";
import bcrypt from "bcrypt";
import fs from "fs";
import { storage } from "./storage";
import { canMemberAct } from "@shared/member-selection";
import type { FamilyMember } from "@workspace/db";
import { pool } from "./db";
import { verifyAccessToken } from "./mobileAuth";
import { EmailProviderNotConfiguredError, isTransactionalEmailConfigured, sendPasswordResetEmail, sendVerificationEmail } from "./email";
import { createEmailVerificationUrl, createPasswordResetUrl } from "./authLinks";
import { isAllowedTvApiRequest } from "./tvRouteAccess";

const registerSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(100),
  lastName: z.string().max(100).optional().nullable(),
});

const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().email().max(320),
});

const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8).max(128),
});

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function authRateLimit(maxRequests: number, windowMs: number): RequestHandler {
  return async (req: any, res, next) => {
    const clientIp = req.ip || req.connection?.remoteAddress || "unknown";
    const key = `${clientIp}:${req.path}`;
    try {
      const result = await storage.incrementAuthRateLimit(key, maxRequests, windowMs);
      if (result.allowed) {
        return next();
      }
      const retryAfter = result.retryAfter;
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({ message: "Zu viele Versuche. Bitte versuche es später erneut.", retryAfter });
    } catch (error) {
      console.error("Auth rate limit error:", error);
      next();
    }
  };
}

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function parseExplicitTvCredential(authHeader: unknown): { explicit: boolean; token?: string } {
  if (typeof authHeader !== "string") return { explicit: false };
  const tvScheme = /^TV(?:\s|$)/i.test(authHeader);
  const bearerMatch = /^Bearer(?:\s+|$)(.*)$/i.exec(authHeader);
  const bearerCredential = bearerMatch?.[1] ?? "";
  const bearerIsTv = /^tv/i.test(bearerCredential);
  if (!tvScheme && !bearerIsTv) return { explicit: false };
  const credential = tvScheme
    ? /^TV\s+(\S+)$/i.exec(authHeader)?.[1]
    : bearerCredential;
  return {
    explicit: true,
    token: credential && /^tv_[a-f0-9]{64}$/.test(credential) ? credential : undefined,
  };
}

function createToken() {
  return crypto.randomBytes(32).toString("hex");
}

function createSessionUser(userId: string) {
  return {
    claims: { sub: userId },
    authMethod: "local",
  };
}

function sanitizeUser(user: any) {
  if (!user) return user;
  const {
    passwordHash,
    emailVerificationTokenHash,
    emailVerificationTokenExpiresAt,
    passwordResetTokenHash,
    passwordResetTokenExpiresAt,
    pendingEmailVerificationTokenHash,
    pendingEmailVerificationTokenExpiresAt,
    ...safeUser
  } = user;
  return safeUser;
}

function loginAsync(req: any, user: any) {
  return new Promise<void>((resolve, reject) => {
    req.login(user, (error: any) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function clearAccountSessionState(req: any) {
  if (req.session?.actingAsMemberId) {
    delete req.session.actingAsMemberId;
  }
}

async function trySendVerificationEmail(user: any, token: string) {
  const verificationUrl = createEmailVerificationUrl(token);
  return sendVerificationEmail(user.email, user.firstName, verificationUrl);
}

export const isDev = process.env.NODE_ENV !== "production";

// ── Native OAuth exchange token store ────────────────────────────────────────
// SFSafariViewController and WKWebView have separate cookie stores on iOS.
// After Google OAuth completes in the in-app browser the WKWebView has no
// session cookie. We bridge this by generating a short-lived (30 s), single-use
// token that the native app POSTs back to us from the WKWebView context.
//
// Two delivery paths for the exchange token:
//   A) herokids:// deep link (requires new binary with URL scheme registered)
//   B) Poll key: the WKWebView polls /api/auth/native-check?pollKey=XXX — no
//      binary change required.  The app generates a random pollKey before
//      opening the browser; the server stores the exchange token under that key
//      after OAuth completes; the WKWebView retrieves it by polling.
interface NativeExchangeEntry {
  userId: string;
  expiresAt: Date;
}
const nativeExchangeStore = new Map<string, NativeExchangeEntry>();

// pollKey → exchange token (2-minute TTL, consumed on first read)
const nativePollStore = new Map<string, { token: string; expiresAt: Date }>();

function createNativeExchangeToken(userId: string): string {
  const token = crypto.randomBytes(32).toString("hex");
  nativeExchangeStore.set(token, {
    userId,
    expiresAt: new Date(Date.now() + 30_000), // 30 seconds
  });
  return token;
}

function storePollKeyToken(pollKey: string, exchangeToken: string): void {
  nativePollStore.set(pollKey, {
    token: exchangeToken,
    expiresAt: new Date(Date.now() + 120_000), // 2 minutes
  });
}

// In-memory dev token store — bypasses cookie restrictions in Replit's embedded iframe preview
interface DevTokenEntry {
  user: any;
  actingAsMemberId?: string | null;
  expiresAt: number;
}
const devTokenStore = new Map<string, DevTokenEntry>();
const devTokenStorePath = `/tmp/herokids-dev-tokens-${process.env.REPL_ID || "local"}.json`;
const devTokenTtlMs = 7 * 24 * 60 * 60 * 1000;

function persistDevTokenStore(): void {
  if (!isDev) return;
  try {
    const serialized = Object.fromEntries(
      [...devTokenStore.entries()].map(([tokenHash, entry]) => [
        tokenHash,
        {
          userId: entry.user?.claims?.sub,
          actingAsMemberId: entry.actingAsMemberId ?? null,
          expiresAt: entry.expiresAt,
        },
      ]),
    );
    const temporaryPath = `${devTokenStorePath}.tmp`;
    fs.writeFileSync(temporaryPath, JSON.stringify(serialized), { mode: 0o600 });
    fs.renameSync(temporaryPath, devTokenStorePath);
  } catch (error) {
    console.error("Failed to persist dev authentication tokens:", error);
  }
}

function restoreDevTokenStore(): void {
  if (!isDev) return;
  try {
    const stored = JSON.parse(fs.readFileSync(devTokenStorePath, "utf8")) as Record<
      string,
      { userId?: string; actingAsMemberId?: string | null; expiresAt?: number }
    >;
    const now = Date.now();
    for (const [tokenHash, entry] of Object.entries(stored)) {
      if (!entry.userId || !entry.expiresAt || entry.expiresAt <= now) continue;
      devTokenStore.set(tokenHash, {
        user: createSessionUser(entry.userId),
        actingAsMemberId: entry.actingAsMemberId ?? null,
        expiresAt: entry.expiresAt,
      });
    }
  } catch (error: any) {
    if (error?.code !== "ENOENT") {
      console.error("Failed to restore dev authentication tokens:", error);
    }
  }
}

restoreDevTokenStore();

export function createDevToken(user: any): string {
  const token = crypto.randomBytes(32).toString("hex");
  devTokenStore.set(hashToken(token), {
    user,
    expiresAt: Date.now() + devTokenTtlMs,
  });
  persistDevTokenStore();
  return token;
}

export function getDevTokenEntry(token: string): DevTokenEntry | undefined {
  const tokenHash = hashToken(token);
  const entry = devTokenStore.get(tokenHash);
  if (entry && entry.expiresAt <= Date.now()) {
    devTokenStore.delete(tokenHash);
    persistDevTokenStore();
    return undefined;
  }
  return entry;
}

export function setDevTokenActingAs(token: string, memberId: string | null): void {
  const entry = devTokenStore.get(hashToken(token));
  if (entry) {
    entry.actingAsMemberId = memberId;
    persistDevTokenStore();
  }
}

export function deleteDevToken(token: string): void {
  devTokenStore.delete(hashToken(token));
  persistDevTokenStore();
}

export function deleteDevTokensForUser(userId: string): void {
  for (const [key, entry] of devTokenStore) {
    if (entry.user?.claims?.sub === userId) devTokenStore.delete(key);
  }
  persistDevTokenStore();
}

let _wsSessionStore: session.Store;

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000;

  const pgStore = connectPg(session);
  const store: session.Store = new pgStore({
    pool: pool as any,
    // Keep preview logins across API restarts without sharing production sessions.
    createTableIfMissing: isDev,
    ttl: sessionTtl,
    tableName: isDev ? "dev_sessions" : "sessions",
  });

  _wsSessionStore = store;

  return session({
    secret: process.env.SESSION_SECRET || "dev-secret-fallback",
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "lax" : false,
      maxAge: sessionTtl,
    },
  });
}

function parseCookieValue(cookieHeader: string, cookieName: string): string | null {
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx < 0) continue;
    const name = pair.slice(0, idx).trim();
    if (name !== cookieName) continue;
    return decodeURIComponent(pair.slice(idx + 1).trim());
  }
  return null;
}

function parseSessionId(cookieHeader: string): string | null {
  const secret = process.env.SESSION_SECRET || "dev-secret-fallback";
  const raw = parseCookieValue(cookieHeader, "connect.sid");
  if (!raw || !raw.startsWith("s:")) return null;
  const unsigned = cookieSignature.unsign(raw.slice(2), secret);
  return unsigned || null;
}

async function sessionUserIdFromStore(sessionId: string): Promise<string | null> {
  if (!_wsSessionStore) return null;
  return new Promise((resolve) => {
    _wsSessionStore.get(sessionId, (err, sess) => {
      if (err || !sess) return resolve(null);
      const sub = (sess as any)?.passport?.user?.claims?.sub;
      resolve(typeof sub === "string" ? sub : null);
    });
  });
}

export async function resolveWsUserId(opts: {
  cookieHeader?: string;
  mobileToken?: string;
  devToken?: string;
}): Promise<string | null> {
  if (opts.mobileToken) {
    try {
      const payload = verifyAccessToken(opts.mobileToken);
      if (payload) {
        const member = await storage.getFamilyMember(payload.memberId);
        if (member) return `mobile:${member.id}`;
      }
    } catch (_) {}
  }

  if (isDev && opts.devToken) {
    const entry = getDevTokenEntry(opts.devToken);
    if (entry?.user?.claims?.sub) {
      try {
        const account = await storage.getUser(entry.user.claims.sub);
        if (account && !account.isDisabled) return entry.user.claims.sub as string;
      } catch (_) {}
    }
  }

  if (opts.cookieHeader) {
    const deviceToken = parseCookieValue(opts.cookieHeader, "child_device_token");
    if (deviceToken) {
      try {
        const session = await storage.findValidChildDeviceSession(deviceToken);
        if (session) {
          const member = await storage.getFamilyMember(session.memberId);
          if (member?.role === "child") {
            await storage.updateDeviceSessionLastSeen(session.id);
            return `device:${member.id}`;
          }
        }
      } catch (_) {}
    }

    const sessionId = parseSessionId(opts.cookieHeader);
    if (sessionId) {
      const userId = await sessionUserIdFromStore(sessionId);
      if (userId) return userId;
    }
  }

  return null;
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  // ── Google OAuth ────────────────────────────────────────────────────────────
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (googleClientId && googleClientSecret) {
    const callbackURL = process.env.APP_BASE_URL
      ? `${process.env.APP_BASE_URL}/api/auth/google/callback`
      : `${process.env.PUBLIC_APP_URL || ""}/api/auth/google/callback`;

    passport.use(
      new GoogleStrategy(
        {
          clientID: googleClientId,
          clientSecret: googleClientSecret,
          callbackURL,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            if (!email) return done(new Error("No email from Google"), undefined);
            const user = await storage.upsertGoogleUser({
              googleId: profile.id,
              email,
              firstName: profile.name?.givenName || profile.displayName || email,
              lastName: profile.name?.familyName,
              profileImageUrl: profile.photos?.[0]?.value,
            });
            return done(null, createSessionUser(user.id));
          } catch (err) {
            return done(err as Error, undefined);
          }
        }
      )
    );

    app.get("/api/auth/google", (req: any, res, next) => {
      const isNative = req.query.native === "1";
      const isFromPwa = req.query.pwa === "1";
      const pollKey = typeof req.query.pollKey === "string" ? req.query.pollKey : null;
      // Store flags in the session *before* redirecting so we can read them
      // on the callback without relying on the OAuth state parameter
      // (passport-oauth2 replaces our state value with its own random nonce).
      req.session.googleNative = isNative;
      req.session.googleFromPwa = isFromPwa;
      if (pollKey) req.session.googleNativePollKey = pollKey;
      req.session.save((saveErr: any) => {
        if (saveErr) console.error("Google OAuth: session save error before redirect:", saveErr);
        passport.authenticate("google", {
          scope: ["profile", "email"],
          state: true, // let passport-oauth2 manage CSRF state nonce
        } as any)(req, res, next);
      });
    });

    app.get(
      "/api/auth/google/callback",
      (req: any, res, next) => {
        passport.authenticate("google", (err: any, user: any, info: any) => {
          if (err) {
            console.error("Google OAuth callback error:", err);
            return res.redirect("/?googleError=1");
          }
          if (!user) {
            console.error("Google OAuth callback – no user:", info?.message ?? info);
            return res.redirect("/?googleError=1");
          }
          // ⚠️  Passport 0.6+ calls req.session.regenerate() inside req.logIn,
          // which wipes every custom key we stored before the OAuth redirect.
          // Capture the values NOW, before logIn destroys the old session.
          const isNative = req.session.googleNative === true;
          const isFromPwa = req.session.googleFromPwa === true;
          const nativePollKey = req.session.googleNativePollKey as string | undefined;

          req.logIn(user, (loginErr: any) => {
            if (loginErr) {
              console.error("Google OAuth login error:", loginErr);
              return res.redirect("/?googleError=1");
            }
            clearAccountSessionState(req);
            storage.updateUserLastLogin(user.claims.sub).catch((e: any) =>
              console.error("Google OAuth updateUserLastLogin error:", e),
            );
            // (googleNative / googleNativePollKey were on the OLD session which
            // was already regenerated by req.logIn — nothing to delete here)
            req.session.save((saveErr: any) => {
              if (saveErr) console.error("Google OAuth: session save error after login:", saveErr);
              if (isNative) {
                // On native iOS, SFSafariViewController and WKWebView share no
                // cookies.  Generate a short-lived single-use exchange token so
                // the WKWebView can establish its own session via a POST request.
                const exchangeToken = createNativeExchangeToken(user.claims.sub);
                // Path B: store under pollKey so WKWebView can retrieve it by
                // polling /api/auth/native-check — works without a new binary.
                if (nativePollKey) storePollKeyToken(nativePollKey, exchangeToken);
                // Path A: herokids:// deep link (requires binary with URL scheme).
                res.redirect(`herokids://auth-done?token=${exchangeToken}`);
              } else if (isFromPwa) {
                // iOS PWA (standalone) opens OAuth in a new Safari tab via
                // window.open().  After login we redirect to /auth/close so the
                // tab can close itself — the PWA polls /api/auth/user and detects
                // the new session cookie (cookies are shared between Safari and PWA).
                res.redirect("/auth/close");
              } else {
                res.redirect("/");
              }
            });
          });
        })(req, res, next);
      },
    );
  } else {
    // Placeholder routes when Google OAuth is not yet configured
    app.get("/api/auth/google", (_req, res) => {
      res.redirect("/?googleError=not_configured");
    });
    app.get("/api/auth/google/callback", (_req, res) => {
      res.redirect("/?googleError=not_configured");
    });
  }
  // ────────────────────────────────────────────────────────────────────────────

  // ── Apple Sign In (native iOS — Guideline 4.8) ──────────────────────────────
  // The client sends the Apple identity token (JWT); we verify it using Apple's
  // public keys and create/link a local account.
  app.post("/api/auth/apple", authRateLimit(10, 60 * 1000), async (req: any, res) => {
    try {
      const { identityToken, firstName, lastName, email } = req.body;
      if (!identityToken || typeof identityToken !== "string") {
        return res.status(400).json({ message: "Missing identityToken" });
      }

      // Decode the JWT header to get the key ID (kid)
      const [headerB64] = identityToken.split(".");
      const header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8"));
      const kid = header.kid;

      // Fetch Apple's public keys
      const jwksRes = await fetch("https://appleid.apple.com/auth/keys");
      if (!jwksRes.ok) {
        return res.status(502).json({ message: "Failed to fetch Apple public keys" });
      }
      const { keys } = await jwksRes.json() as { keys: any[] };
      const jwk = keys.find((k: any) => k.kid === kid);
      if (!jwk) {
        return res.status(401).json({ message: "Apple key not found" });
      }

      // Import the JWK and verify the token
      const { createPublicKey } = await import("crypto");
      const { jwtVerify, importJWK } = await import("jose");
      const publicKey = await importJWK(jwk, "RS256");
      const { payload } = await jwtVerify(identityToken, publicKey, {
        issuer: "https://appleid.apple.com",
        audience: "app.herokids.com", // must match your App Store bundle ID
      });

      const appleId = payload.sub as string;
      if (!appleId) {
        return res.status(401).json({ message: "Invalid Apple token: no sub" });
      }

      // Find or create user
      const user = await storage.upsertAppleUser({
        appleId,
        email: (email as string) || (payload.email as string | undefined),
        firstName: firstName as string | undefined,
        lastName: lastName as string | undefined,
      });

      // Create session
      const sessionUser = createSessionUser(user.id);
      clearAccountSessionState(req);
      req.session.passport = { user: sessionUser };
      await storage.updateUserLastLogin(user.id);

      req.session.save((err: any) => {
        if (err) {
          console.error("Apple sign-in session save error:", err);
          return res.status(500).json({ message: "Session error" });
        }
        res.json({ user: sanitizeUser(user) });
        return undefined;
      });
    } catch (error: any) {
      console.error("Apple sign-in error:", error?.message ?? error);
      res.status(401).json({ message: "Apple Sign In failed" });
    }
    return undefined;
  });

  app.get("/api/login", (_req, res) => {
    res.redirect("/");
  });

  app.get("/api/callback", (_req, res) => {
    res.redirect("/");
  });

  app.post("/api/auth/register", async (req: any, res) => {
    try {
      const parsed = registerSchema.parse(req.body);
      const email = normalizeEmail(parsed.email);
      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ message: "Für diese E-Mail-Adresse gibt es bereits ein Konto." });
      }

      const passwordHash = await bcrypt.hash(parsed.password, 12);
      const verificationToken = createToken();
      const verificationTokenHash = hashToken(verificationToken);
      const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const user = await storage.createLocalUser({
        email,
        firstName: parsed.firstName.trim(),
        lastName: parsed.lastName?.trim() || null,
        passwordHash,
        emailVerificationTokenHash: verificationTokenHash,
        emailVerificationTokenExpiresAt: verificationExpiresAt,
      });

      clearAccountSessionState(req);
      await loginAsync(req, createSessionUser(user.id));
      clearAccountSessionState(req);

      let emailStatus: any = { status: "sent" };
      try {
        const delivery = await trySendVerificationEmail(user, verificationToken);
        emailStatus = { status: "sent", provider: delivery.provider };
      } catch (error) {
        if (error instanceof EmailProviderNotConfiguredError) {
          emailStatus = {
            status: "not_configured",
            message: "E-Mail-Versand ist noch nicht verbunden. Registrierung funktioniert, Bestätigungsmail wurde nicht gesendet.",
          };
        } else {
          console.error("Verification email failed:", error);
          emailStatus = { status: "failed", message: "Bestätigungsmail konnte nicht gesendet werden." };
        }
      }

      const responseBody: any = { user: sanitizeUser(user), emailStatus };
      if (isDev) responseBody.devToken = createDevToken(createSessionUser(user.id));
      res.status(201).json(responseBody);
    } catch (error: any) {
      console.error("Register error:", error);
      res.status(400).json({ message: error?.message || "Registrierung fehlgeschlagen" });
    }
    return undefined;
  });

  app.post("/api/auth/login", authRateLimit(10, 60 * 1000), async (req: any, res) => {
    try {
      const parsed = loginSchema.parse(req.body);
      const email = normalizeEmail(parsed.email);
      const user = await storage.getUserByEmail(email);

      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: "E-Mail oder Passwort ist falsch." });
      }

      if (user.isDisabled) {
        return res.status(403).json({ message: "Dieses Konto ist deaktiviert." });
      }

      const isValidPassword = await bcrypt.compare(parsed.password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "E-Mail oder Passwort ist falsch." });
      }

      await storage.updateUserLastLogin(user.id);
      clearAccountSessionState(req);
      await loginAsync(req, createSessionUser(user.id));
      clearAccountSessionState(req);
      const updatedUser = await storage.getUser(user.id);
      const responseBody: any = { user: sanitizeUser(updatedUser || user) };
      if (isDev) {
        responseBody.devToken = createDevToken(createSessionUser(user.id));
      }
      res.json(responseBody);
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(400).json({ message: error?.message || "Login fehlgeschlagen" });
    }
    return undefined;
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const parsed = forgotPasswordSchema.parse(req.body);
      const email = normalizeEmail(parsed.email);
      const canSendEmail = await isTransactionalEmailConfigured();

      if (!canSendEmail) {
        return res.status(503).json({
          message: "E-Mail-Versand ist noch nicht verbunden. Bitte richte Resend oder SendGrid ein, bevor Passwort-Reset-E-Mails verschickt werden können.",
        });
      }

      const user = await storage.getUserByEmail(email);

      if (!user) {
        return res.json({ message: "Falls ein Konto existiert, senden wir dir eine E-Mail." });
      }

      const resetToken = createToken();
      await storage.updateUserAuthFields(user.id, {
        passwordResetTokenHash: hashToken(resetToken),
        passwordResetTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });

      const resetUrl = createPasswordResetUrl(resetToken);
      try {
        await sendPasswordResetEmail(email, user.firstName, resetUrl);
      } catch (error) {
        if (error instanceof EmailProviderNotConfiguredError) {
          return res.status(503).json({
            message: "E-Mail-Versand ist noch nicht verbunden. Bitte richte Resend oder SendGrid ein, bevor Passwort-Reset-E-Mails verschickt werden können.",
          });
        }
        throw error;
      }

      res.json({ message: "Falls ein Konto existiert, senden wir dir eine E-Mail." });
    } catch (error: any) {
      console.error("Forgot password error:", error);
      res.status(400).json({ message: error?.message || "Passwort-Reset fehlgeschlagen" });
    }
    return undefined;
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const parsed = resetPasswordSchema.parse(req.body);
      const tokenHash = hashToken(parsed.token);
      const user = await storage.getUserByPasswordResetToken(tokenHash);

      if (!user || !user.passwordResetTokenExpiresAt || user.passwordResetTokenExpiresAt < new Date()) {
        return res.status(400).json({ message: "Der Reset-Link ist ungültig oder abgelaufen." });
      }

      const passwordHash = await bcrypt.hash(parsed.password, 12);
      await storage.updateUserAuthFields(user.id, {
        passwordHash,
        passwordResetTokenHash: null,
        passwordResetTokenExpiresAt: null,
      });
      clearAccountSessionState(req);

      res.json({ message: "Passwort wurde aktualisiert." });
    } catch (error: any) {
      console.error("Reset password error:", error);
      res.status(400).json({ message: error?.message || "Passwort konnte nicht aktualisiert werden" });
    }
    return undefined;
  });

  app.get("/api/auth/verify-email", async (req, res) => {
    try {
      const token = String(req.query.token || "");
      if (!token) {
        return res.redirect("/?verified=invalid");
      }

      const tokenHash = hashToken(token);

      // First check normal initial-verification token
      const user = await storage.getUserByEmailVerificationToken(tokenHash);
      if (user) {
        if (!user.emailVerificationTokenExpiresAt || user.emailVerificationTokenExpiresAt < new Date()) {
          return res.redirect("/?verified=invalid");
        }
        await storage.updateUserAuthFields(user.id, {
          isEmailVerified: true,
          emailVerificationTokenHash: null,
          emailVerificationTokenExpiresAt: null,
        });
        return res.redirect("/?verified=success");
      }

      // Then check pending-email-change token — promote pendingEmail → email
      const pendingUser = await storage.getUserByPendingEmailVerificationToken(tokenHash);
      if (
        pendingUser &&
        pendingUser.pendingEmail &&
        pendingUser.pendingEmailVerificationTokenExpiresAt &&
        pendingUser.pendingEmailVerificationTokenExpiresAt >= new Date()
      ) {
        await storage.updateUserAuthFields(pendingUser.id, {
          email: pendingUser.pendingEmail,
          isEmailVerified: true,
          pendingEmail: null,
          pendingEmailVerificationTokenHash: null,
          pendingEmailVerificationTokenExpiresAt: null,
        });
        return res.redirect("/?verified=success");
      }

      res.redirect("/?verified=invalid");
    } catch (error) {
      console.error("Verify email error:", error);
      res.redirect("/?verified=invalid");
    }
  });

  app.post("/api/auth/resend-verification", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const user = await storage.getUser(userId);
      if (!user?.email) {
        return res.status(404).json({ message: "Konto nicht gefunden." });
      }

      if (user.isEmailVerified) {
        return res.json({ message: "E-Mail ist bereits bestätigt." });
      }

      const token = createToken();
      await storage.updateUserAuthFields(user.id, {
        emailVerificationTokenHash: hashToken(token),
        emailVerificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      try {
        const delivery = await trySendVerificationEmail(user, token);
        res.json({ message: "Bestätigungsmail wurde gesendet.", provider: delivery.provider });
      } catch (error) {
        if (error instanceof EmailProviderNotConfiguredError) {
          return res.status(503).json({ message: error.message });
        }
        throw error;
      }
    } catch (error: any) {
      console.error("Resend verification error:", error);
      res.status(400).json({ message: error?.message || "Bestätigungsmail konnte nicht gesendet werden" });
    }
    return undefined;
  });

  // Resend the verification email for a pending email-address change
  app.post("/api/auth/resend-pending-email-change", isAuthenticated, authRateLimit(5, 60 * 1000), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Konto nicht gefunden." });

      if (!user.pendingEmail) {
        return res.status(400).json({ message: "Keine ausstehende E-Mail-Änderung gefunden." });
      }

      const token = createToken();
      await storage.updateUserAuthFields(user.id, {
        pendingEmailVerificationTokenHash: hashToken(token),
        pendingEmailVerificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      try {
        const verificationUrl = createEmailVerificationUrl(token);
        await sendVerificationEmail(user.pendingEmail, user.firstName, verificationUrl);
        res.json({ message: "Bestätigungsmail wurde gesendet." });
      } catch (emailError) {
        if (emailError instanceof EmailProviderNotConfiguredError) {
          return res.status(503).json({ message: (emailError as Error).message });
        }
        throw emailError;
      }
    } catch (error: any) {
      console.error("Resend pending email change error:", error);
      res.status(400).json({ message: error?.message || "Bestätigungsmail konnte nicht gesendet werden" });
    }
    return undefined;
  });

  const changePasswordSchema = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  });

  app.post("/api/auth/change-password", isAuthenticated, authRateLimit(5, 60 * 1000), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Nicht eingeloggt." });

      const user = await storage.getUser(userId);
      if (!user?.passwordHash) {
        return res.status(400).json({ message: "Dieses Konto hat kein Passwort." });
      }

      const parsed = changePasswordSchema.parse(req.body);
      const isValid = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: "Das aktuelle Passwort ist falsch." });
      }

      const newPasswordHash = await bcrypt.hash(parsed.newPassword, 12);
      await storage.updateUserAuthFields(userId, { passwordHash: newPasswordHash });

      res.json({ message: "Passwort wurde geändert." });
    } catch (error: any) {
      console.error("Change password error:", error);
      res.status(400).json({ message: error?.message || "Passwortänderung fehlgeschlagen." });
    }
    return undefined;
  });

  const changeEmailSchema = z.object({
    currentPassword: z.string().min(1).max(128),
    newEmail: z.string().email().max(320),
  });

  app.post("/api/auth/change-email", isAuthenticated, authRateLimit(5, 60 * 1000), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Nicht eingeloggt." });

      const user = await storage.getUser(userId);
      if (!user?.passwordHash) {
        return res.status(400).json({ message: "Dieses Konto hat kein Passwort." });
      }

      const parsed = changeEmailSchema.parse(req.body);
      const isValid = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: "Das aktuelle Passwort ist falsch." });
      }

      const newEmail = normalizeEmail(parsed.newEmail);
      if (newEmail === normalizeEmail(user.email || "")) {
        return res.status(400).json({ message: "Die neue E-Mail-Adresse ist identisch mit der aktuellen." });
      }

      const existing = await storage.getUserByEmail(newEmail);
      if (existing && existing.id !== userId && existing.isEmailVerified) {
        return res.status(409).json({ message: "Diese E-Mail-Adresse wird bereits von einem anderen Konto genutzt." });
      }

      // Store as pending — old email stays active until the new one is confirmed
      const token = createToken();
      await storage.updateUserAuthFields(userId, {
        pendingEmail: newEmail,
        pendingEmailVerificationTokenHash: hashToken(token),
        pendingEmailVerificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      try {
        const verificationUrl = createEmailVerificationUrl(token);
        await sendVerificationEmail(newEmail, user.firstName, verificationUrl);
      } catch (emailError) {
        if (emailError instanceof EmailProviderNotConfiguredError) {
          return res.json({ message: "Bestätigungsmail konnte nicht gesendet werden (kein E-Mail-Anbieter konfiguriert). Deine alte Adresse bleibt aktiv." });
        }
        console.error("Change email: verification send failed:", emailError);
      }

      res.json({ message: "Bestätigungsmail wurde gesendet. Deine alte Adresse bleibt aktiv bis zur Bestätigung." });
    } catch (error: any) {
      console.error("Change email error:", error);
      res.status(400).json({ message: error?.message || "E-Mail-Änderung fehlgeschlagen." });
    }
    return undefined;
  });

  app.post("/api/auth/logout", (req, res) => {
    if (isDev) {
      const devToken = req.headers["x-dev-token"] as string | undefined;
      if (devToken) deleteDevToken(devToken);
    }
    req.logout(() => {
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ success: true });
      });
    });
  });

  // ── Native iOS session exchange ──────────────────────────────────────────
  // Poll endpoint for the native iOS app (Path B: no deep link needed).
  // The WKWebView polls this with the pollKey it generated before opening the
  // browser.  Returns the exchange token once OAuth has completed and stored it.
  app.get("/api/auth/native-check", (req: any, res) => {
    // Must never be cached — the WKWebView would otherwise serve the
    // { ready: false } response from cache and miss the { ready: true } reply.
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");

    const pollKey = typeof req.query.pollKey === "string" ? req.query.pollKey : "";
    if (!pollKey) return res.status(400).json({ message: "pollKey required" });
    const entry = nativePollStore.get(pollKey);
    if (!entry || entry.expiresAt < new Date()) {
      nativePollStore.delete(pollKey);
      return res.json({ ready: false });
    }
    nativePollStore.delete(pollKey); // single-use
    return res.json({ ready: true, token: entry.token });
  });

  // After Google OAuth the SFSafariViewController holds the session cookie but
  // the WKWebView does not (separate cookie stores on iOS).  The app POSTs the
  // short-lived exchange token it received via the herokids:// deep link or the
  // poll check; this endpoint validates the token and establishes a proper
  // session in WKWebView.
  app.post("/api/auth/native-exchange", async (req: any, res) => {
    const token = String(req.body?.token || "");
    if (!token) return res.status(400).json({ message: "token required" });

    const entry = nativeExchangeStore.get(token);
    if (!entry || entry.expiresAt < new Date()) {
      nativeExchangeStore.delete(token);
      return res.status(401).json({ message: "Invalid or expired exchange token" });
    }
    nativeExchangeStore.delete(token); // single-use

    const sessionUser = createSessionUser(entry.userId);
    try {
      await loginAsync(req, sessionUser);
      clearAccountSessionState(req);
      await new Promise<void>((resolve, reject) =>
        req.session.save((err: any) => (err ? reject(err) : resolve())),
      );
      const user = await storage.getUser(entry.userId);
      return res.json({ user: sanitizeUser(user) });
    } catch (err) {
      console.error("native-exchange login error:", err);
      return res.status(500).json({ message: "Session setup failed" });
    }
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.redirect("/");
      });
    });
  });
}

async function continueForActiveMember(req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2], member?: FamilyMember | null) {
  // Keep read access to account/settings and let parents resolve overflow.
  if (req.method === "GET" || req.method === "HEAD" || member?.role !== "child") return next();
  try {
    const family = await storage.getFamily(member.familyName);
    const members = await storage.getFamilyMembersByFamily(member.familyName);
    if (!family || !canMemberAct(family, members, member.id)) {
      return res.status(403).json({ message: "MEMBER_OVER_LIMIT" });
    }
    next();
  } catch (error) {
    next(error);
  }
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;
  const authHeader = req.headers.authorization;

  // TV credentials are an explicit, isolated authentication method. Never let a
  // cookie/dev/mobile identity override any malformed or invalid TV credential.
  const tvCredential = parseExplicitTvCredential(authHeader);
  if (tvCredential.explicit) {
    if (!tvCredential.token) return res.status(401).json({ message: "Invalid TV authorization" });
    const token = tvCredential.token;
    const path = req.path;
    const allowed =
      (req.method === "GET" && (path === "/api/tasks" || path === "/api/skins")) ||
      (req.method === "POST" && (
        path === "/api/skins/discover" ||
        path === "/api/skins/select" ||
        /^\/api\/tasks\/[^/]+\/complete$/.test(path)
      )) ||
      isAllowedTvApiRequest(req.method, path);
    if (!allowed) return res.status(403).json({ message: "TV authorization is not allowed for this endpoint" });
    const tvSession = await storage.getTvSessionByTokenHash(hashToken(token));
    if (!tvSession) return res.status(401).json({ message: "Unauthorized" });
    if (!tvSession.selectedMemberId) return res.status(401).json({ message: "Select a family member first" });
    const tvMember = await storage.getFamilyMember(tvSession.selectedMemberId);
    if (!tvMember || tvMember.familyName !== tvSession.familyName || tvMember.isPaused) {
      return res.status(401).json({ message: "Selected family member is no longer available" });
    }
    (req as any).user = {
      claims: { sub: `tv:${tvSession.familyName}:${tvMember.id}` },
      authMethod: "device",
      member: tvMember,
      tvSession,
    };
    return continueForActiveMember(req, res, next, tvMember);
  }

  if (req.isAuthenticated() && user?.claims?.sub) {
    const account = await storage.getUser(user.claims.sub);
    if (account && !account.isDisabled) {
      return continueForActiveMember(req, res, next, await storage.getFamilyMemberByUserId(user.claims.sub));
    }
  }

  // Dev-only: bearer token stored in localStorage bypasses cookie restrictions in Replit preview iframe
  if (isDev) {
    const devTokenHeader = req.headers["x-dev-token"] as string | undefined;
    if (devTokenHeader) {
      const entry = getDevTokenEntry(devTokenHeader);
      if (entry?.user?.claims?.sub) {
        const account = await storage.getUser(entry.user.claims.sub);
        if (account && !account.isDisabled) {
          (req as any).user = entry.user;
          // Restore session state (e.g. actingAsMemberId) that can't travel via cookie
          if (entry.actingAsMemberId) {
            req.session.actingAsMemberId = entry.actingAsMemberId;
          } else {
            delete req.session.actingAsMemberId;
          }
          return continueForActiveMember(req, res, next, await storage.getFamilyMemberByUserId(entry.user.claims.sub));
        }
      }
    }
  }

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);
    if (payload) {
      try {
        const member = await storage.getFamilyMember(payload.memberId);
        if (member) {
          (req as any).user = {
            claims: {
              sub: `mobile:${member.id}`,
            },
            authMethod: "mobile",
            member: member,
            jwtPayload: payload,
          };
          return continueForActiveMember(req, res, next, member);
        }
      } catch (error) {
        console.error("JWT token validation error:", error);
      }
    }
  }

  const deviceTokenMatch = typeof authHeader === "string"
    ? /^Device ([^\s]+)$/.exec(authHeader)
    : null;
  const deviceToken = deviceTokenMatch?.[1] || req.cookies?.child_device_token;
  const usingDeviceCookie = !deviceTokenMatch && Boolean(req.cookies?.child_device_token);
  if (deviceToken) {
    try {
      const session = await storage.findValidChildDeviceSession(deviceToken);
      if (session) {
        const member = await storage.getFamilyMember(session.memberId);
        if (member?.role === "child") {
          await storage.updateDeviceSessionLastSeen(session.id);
          (req as any).user = {
            claims: {
              sub: `device:${member.id}`,
            },
            authMethod: "device",
            deviceSession: session,
            member: member,
          };
          return continueForActiveMember(req, res, next, member);
        }
      }
    } catch (error) {
      console.error("Device token validation error:", error);
    }
    if (usingDeviceCookie) {
      res.clearCookie("child_device_token", { path: "/" });
    }
  }

  return res.status(401).json({ message: "Unauthorized" });
};
