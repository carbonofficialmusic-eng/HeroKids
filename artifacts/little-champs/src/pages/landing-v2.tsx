import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Coins,
  Crown,
  ExternalLink,
  Gift,
  Globe,
  Instagram,
  Loader2,
  MessageCircle,
  Monitor,
  Pin,
  RefreshCw,
  Share2,
  ShoppingCart,
  Smartphone,
  Tablet,
  Target,
  Trophy,
  Tv,
  Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { AuthPanel } from "@/components/AuthPanel";
import { getKidHubV2HeroUrl } from "@/lib/kid-starter-media";
import logoUrl from "@assets/littlechamps_logo_opt.webp";
import {
  LANDING_LANGUAGES,
  SHOWCASE_SKINS,
  getLandingV2Copy,
} from "@/components/landing-v2/landing-v2-copy";
import { V2PhoneMockup } from "@/components/landing-v2/V2PhoneMockup";
import {
  AdventureWorldSections,
  SparkAccent,
} from "@/components/landing-v2/AdventureWorldSections";

const APP_STORE_URL = "https://apps.apple.com/de/app/little-champs-chore-rewards/id6778834955";

const C = {
  bg: "#FFFAF5",
  bgCard: "#ffffff",
  border: "#ecd9c6",
  fg: "#10223E",
  fgMuted: "#526074",
  orange: "#FF5D00",
  orangeD: "#d24500",
  yellow: "#FFB905",
  cyan: "#0DAAE5",
  emerald: "#16a34a",
} as const;

const pageStyles = `
@keyframes lc2-float {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-9px); }
}
@keyframes lc2-float-alt {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-6px); }
}
@keyframes lc2-crossfade {
  from { opacity: 0.15; transform: scale(0.985); }
  to   { opacity: 1; transform: scale(1); }
}
.lc2-float-gentle { animation: lc2-float 6s ease-in-out infinite; }
.lc2-float-gentle-alt { animation: lc2-float-alt 7.2s ease-in-out infinite 0.9s; }
.lc2-crossfade { animation: lc2-crossfade 380ms ease-out both; }
.lc2-display { font-family: 'Bricolage Grotesque', 'Nunito', sans-serif; letter-spacing: -0.02em; }
.lc2-fredoka { font-family: 'Fredoka', 'Nunito', sans-serif; }

.lc2-nav-links { display: none; align-items: center; gap: 1.5rem; }
.lc2-hero-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.75rem;
  align-items: center;
  max-width: 1220px;
  margin: 0 auto;
}
.lc2-adventure-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
  align-items: center;
}
.lc2-skin-preview-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
  align-items: center;
}
.lc2-skin-picker-col { order: 2; }
.lc2-skin-phone-col { order: 1; }
.lc2-skin-hero-col { order: 3; }
.lc2-skin-picker-list {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 8px;
}
.lc2-double-panel-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.5rem;
}
.lc2-boards-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
}
.lc2-world-card, .lc2-game-card, .lc2-step-card, .lc2-feature-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.lc2-world-card:hover, .lc2-game-card:hover, .lc2-step-card:hover, .lc2-feature-card:hover {
  transform: translateY(-4px);
}
.lc2-scroll-strip {
  scrollbar-width: thin;
  scrollbar-color: rgba(13, 170, 229, 0.35) transparent;
}
.lc2-hero-stage {
  position: relative;
  min-height: 360px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.lc2-hero-family-mask {
  -webkit-mask-image: radial-gradient(ellipse 84% 86% at 54% 48%, #000 58%, transparent 100%);
  mask-image: radial-gradient(ellipse 84% 86% at 54% 48%, #000 58%, transparent 100%);
}
.lc2-desktop-mock-grid {
  grid-template-columns: minmax(0, 1fr) !important;
}

.lc2-root section,
.lc2-root footer,
.lc2-nav-inner {
  padding-left: max(1.25rem, calc(1.25rem + env(safe-area-inset-left))) !important;
  padding-right: max(1.25rem, calc(1.25rem + env(safe-area-inset-right))) !important;
}

@media (min-width: 640px) {
  .lc2-root section,
  .lc2-root footer,
  .lc2-nav-inner {
    padding-left: max(2.25rem, calc(1.5rem + env(safe-area-inset-left))) !important;
    padding-right: max(2.25rem, calc(1.5rem + env(safe-area-inset-right))) !important;
  }
  .lc2-adventure-hero-grid {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    gap: 1.5rem;
  }
}

@media (min-width: 768px) {
  .lc2-desktop-mock-grid {
    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr) !important;
  }
  .lc2-boards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2rem;
  }
}

@media (min-width: 1024px) {
  .lc2-nav-links { display: flex; }
  .lc2-hero-layout {
    grid-template-columns: minmax(0, 390px) minmax(0, 1fr) 256px;
    gap: 1rem;
    align-items: center;
    min-height: 490px;
  }
  .lc2-hero-stage {
    min-height: 460px;
    justify-content: flex-end;
  }
  .lc2-adventure-hero-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    gap: 2.5rem;
  }
  .lc2-skin-preview-grid {
    grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr) minmax(0, 0.9fr);
    gap: 1.75rem;
  }
  .lc2-skin-picker-col { order: 1; }
  .lc2-skin-phone-col { order: 2; }
  .lc2-skin-hero-col { order: 3; }
  .lc2-skin-picker-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    overflow-x: visible;
    padding-bottom: 0;
  }
  .lc2-double-panel-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2.75rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lc2-float-gentle, .lc2-float-gentle-alt, .lc2-crossfade {
    animation: none !important;
  }
}
`;

export default function LandingV2() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [inAdventureZone, setInAdventureZone] = useState(false);

  const copy = getLandingV2Copy(i18n.language);
  const currentLang = (i18n.language || "de").toLowerCase().slice(0, 2);

  // Adapt sticky navigation palette softly when scrolling over the deep-navy adventure world
  useEffect(() => {
    const handleScroll = () => {
      const el = document.getElementById("adventure-world");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setInAdventureZone(rect.top < 72 && rect.bottom > 72);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    const rootEl = document.getElementById("root");
    rootEl?.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      rootEl?.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Preserve existing email verification & Stripe checkout return handling
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const sessionId = p.get("session_id");
    const verified = p.get("verified");

    if (verified === "success") {
      toast({ title: t("auth.emailVerifiedTitle"), description: t("auth.emailVerifiedDescription") });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      window.history.replaceState({}, "", "/");
    } else if (verified === "invalid") {
      toast({
        title: t("auth.verificationFailedTitle"),
        description: t("auth.verificationFailedDescription"),
        variant: "destructive",
      });
      window.history.replaceState({}, "", "/");
    }

    if (sessionId && p.get("subscription") === "success") {
      setVerifyingPayment(true);
      fetch("/api/verify-checkout-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.success) {
            toast({
              title: t("pricing.subscriptionActivated") || "Subscription activated!",
              description: `${data.tier} tier activated for ${data.familyName}`,
            });
          }
          window.location.href = "/";
        })
        .catch(() => {
          window.location.href = "/";
        });
    }
  }, [toast, t]);

  if (verifyingPayment) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: C.bg }}>
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" style={{ color: C.orange }} />
          <p className="text-lg" style={{ color: C.fgMuted }}>
            {t("pricing.verifyingPayment") || "Verifying payment..."}
          </p>
        </div>
      </div>
    );
  }

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  const heroSkin = SHOWCASE_SKINS[0]; // Fox Girl
  const parentBoardSkin = SHOWCASE_SKINS[1]; // Galaxy Scout
  const kidBoardSkin = SHOWCASE_SKINS[0]; // Fox Girl
  const foxHeroUrl = getKidHubV2HeroUrl("fox-girl") || "/skins/minigames/fox-girl.webp";
  const pandaHeroUrl = getKidHubV2HeroUrl("panda-girl") || "/skins/minigames/panda-girl.webp";
  const bunnyHeroUrl = getKidHubV2HeroUrl("bunny-girl") || "/skins/minigames/bunny-girl.webp";

  const stepIcons = [
    { icon: ClipboardList, color: "#0DAAE5", bg: "rgba(13, 170, 229, 0.14)" },
    { icon: Coins, color: "#F59E0B", bg: "rgba(255, 185, 5, 0.2)" },
    { icon: Gift, color: "#FF5D00", bg: "rgba(255, 93, 0, 0.14)" },
  ];

  const featureIcons = [
    RefreshCw,
    Gift,
    Target,
    CalendarDays,
    MessageCircle,
    Pin,
    ShoppingCart,
    Share2,
    Bell,
  ];

  return (
    <div className="lc2-root" style={{ background: C.bg, color: C.fg, fontFamily: "'Nunito', sans-serif", overflowX: "hidden" }}>
      <style>{pageStyles}</style>

      {/* ── 3. Sticky Adaptive Navigation ── */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: inAdventureZone
            ? "rgba(7, 21, 46, 0.86)"
            : "rgba(255, 250, 245, 0.88)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          borderBottom: inAdventureZone
            ? "1px solid rgba(56, 189, 248, 0.2)"
            : `1px solid ${C.border}`,
          paddingTop: "env(safe-area-inset-top)",
          transition: "background 0.28s ease, border-color 0.28s ease",
        }}
      >
        <div
          className="lc2-nav-inner"
          style={{
            maxWidth: 1220,
            margin: "0 auto",
            padding: "0 1rem",
            height: 66,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          {/* Left: Original Logo */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
              document.getElementById("root")?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            style={{ display: "flex", alignItems: "center", gap: 9, textDecoration: "none", flexShrink: 0 }}
          >
            <img src={logoUrl} alt="Little Champs" style={{ width: 36, height: 36 }} />
            <span
              className="lc2-display"
              style={{
                fontWeight: 800,
                fontSize: "clamp(1.05rem, 3.5vw, 1.28rem)",
                color: inAdventureZone ? "#ffffff" : C.fg,
                transition: "color 0.25s ease",
              }}
            >
              Little Champs
            </span>
          </a>

          {/* Center: Section links */}
          <div className="lc2-nav-links">
            {[
              { id: "more-features", label: copy.nav.features },
              { id: "how-it-works", label: copy.nav.howItWorks },
              { id: "adventure-world", label: copy.nav.adventure },
              { id: "pricing", label: copy.nav.pricing },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "0.92rem",
                  fontWeight: 700,
                  color: inAdventureZone ? "rgba(226, 232, 240, 0.9)" : C.fg,
                  padding: "4px 2px",
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Right: Sign in, Start Free CTA, Language Selector */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
                padding: "5px 7px",
                borderRadius: 999,
                border: inAdventureZone
                  ? "1px solid rgba(255,255,255,0.22)"
                  : `1px solid ${C.border}`,
                background: inAdventureZone ? "rgba(255,255,255,0.08)" : "#ffffff",
                color: inAdventureZone ? "#ffffff" : C.fg,
                fontSize: "0.75rem",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <Globe style={{ width: 13, height: 13, color: C.cyan }} aria-hidden="true" />
              <select
                aria-label="Language"
                value={currentLang}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                data-testid="select-landing-language"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "inherit",
                  fontWeight: 800,
                  fontSize: "0.75rem",
                  cursor: "pointer",
                  outline: "none",
                  maxWidth: 44,
                }}
              >
                {LANDING_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} style={{ color: "#10223E" }}>
                    {lang.short}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => scrollTo("auth-panel")}
              className="hidden sm:inline-flex"
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontWeight: 800,
                fontSize: "0.88rem",
                color: inAdventureZone ? "#e2e8f0" : C.fg,
                padding: "6px 10px",
              }}
            >
              {copy.nav.login}
            </button>

            <button
              type="button"
              onClick={() => scrollTo("auth-panel")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 13px",
                borderRadius: 999,
                background: C.orange,
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "0.8rem",
                border: "none",
                cursor: "pointer",
                boxShadow: "0 8px 20px -8px rgba(255, 93, 0, 0.65)",
                whiteSpace: "nowrap",
              }}
            >
              {copy.nav.startFree}
            </button>
          </div>
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════════════════════════
          SCREEN 1 — FAMILIENALLTAG (Warm #FFFAF5)
         ═══════════════════════════════════════════════════════════════════════ */}
      <section
        id="top"
        style={{
          position: "relative",
          padding: "clamp(1.75rem, 4vw, 3rem) 1rem 0",
          background: "#FFFAF5",
          overflow: "hidden",
        }}
      >
        <div
          className="lc2-hero-layout"
          style={{
            position: "relative",
            zIndex: 2,
            maxWidth: 1260,
          }}
        >
          {/* Desktop wide family photo scaled down by ~1/3, aligned vertically with the smartphone */}
          <div
            className="hidden lg:block"
            aria-hidden="true"
            style={{
              position: "absolute",
              bottom: "17%",
              left: "26%",
              width: "54%",
              height: "68%",
              pointerEvents: "none",
              zIndex: 0,
              overflow: "hidden",
            }}
          >
            <img
              src="/images/landing-family-hero.webp"
              alt=""
              fetchPriority="high"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "100% 30%",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(90deg, #FFFAF5 0%, rgba(255,250,245,0.65) 14%, rgba(255,250,245,0) 28%, rgba(255,250,245,0) 86%, #FFFAF5 100%), linear-gradient(180deg, #FFFAF5 0%, rgba(255,250,245,0) 18%, rgba(255,250,245,0) 82%, #FFFAF5 100%)",
              }}
            />
          </div>

          {/* Left: Strong Headline + CTA */}
          <div style={{ position: "relative", zIndex: 3, paddingBottom: "2.25rem" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
              <SparkAccent color={C.orange} />
              <span
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 800,
                  color: C.orangeD,
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                }}
              >
                Little Champs · Chore Rewards
              </span>
            </div>

            <h1
              className="lc2-display"
              data-testid="landing-v2-hero-title"
              style={{
                fontSize: "clamp(2.6rem, 5.4vw, 4.35rem)",
                fontWeight: 800,
                lineHeight: 1.06,
                color: C.fg,
                marginBottom: "1.15rem",
              }}
            >
              {copy.hero.titleLine1}
              <br />
              <span style={{ color: C.orange }}>{copy.hero.titleLine2}</span>
            </h1>

            <p
              style={{
                fontSize: "clamp(1.05rem, 1.8vw, 1.22rem)",
                color: C.fgMuted,
                lineHeight: 1.65,
                maxWidth: 460,
                marginBottom: "1.85rem",
              }}
            >
              {copy.hero.subtitle}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: "1.75rem" }}>
              <button
                type="button"
                onClick={() => scrollTo("auth-panel")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "0 2rem",
                  height: 54,
                  borderRadius: 999,
                  background: `linear-gradient(135deg, ${C.orange} 0%, #ff7b1c 100%)`,
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "1.02rem",
                  border: "none",
                  cursor: "pointer",
                  boxShadow: "0 12px 28px -10px rgba(255, 93, 0, 0.6)",
                }}
              >
                {copy.hero.ctaPrimary}
                <ArrowRight style={{ width: 18, height: 18 }} />
              </button>

              <button
                type="button"
                onClick={() => scrollTo("how-it-works")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "0 1.5rem",
                  height: 54,
                  borderRadius: 999,
                  background: "rgba(255, 255, 255, 0.9)",
                  backdropFilter: "blur(8px)",
                  color: C.fg,
                  fontWeight: 800,
                  fontSize: "0.98rem",
                  border: `1.5px solid ${C.border}`,
                  cursor: "pointer",
                }}
              >
                {copy.hero.ctaSecondary}
              </button>
            </div>

            {/* Platform availability chips */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                onClick={() => scrollTo("auth-panel")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.92)",
                  border: `1px solid ${C.border}`,
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  color: C.fg,
                  cursor: "pointer",
                }}
              >
                <Monitor style={{ width: 15, height: 15, color: C.cyan }} />
                {t("landing.platforms.web")}
              </button>
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.92)",
                  border: `1px solid ${C.border}`,
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  color: C.fg,
                  textDecoration: "none",
                }}
              >
                <Smartphone style={{ width: 15, height: 15, color: C.cyan }} />
                {t("landing.platforms.ios", { defaultValue: "iOS App" })}
                <ExternalLink style={{ width: 11, height: 11, opacity: 0.55 }} />
              </a>
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.92)",
                  border: `1px solid ${C.border}`,
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  color: C.fg,
                  textDecoration: "none",
                }}
              >
                <Tablet style={{ width: 15, height: 15, color: C.cyan }} />
                {t("landing.platforms.ipad", { defaultValue: "iPad App" })}
                <ExternalLink style={{ width: 11, height: 11, opacity: 0.55 }} />
              </a>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 12,
                  background: "#fff3d9",
                  border: "1px solid rgba(255, 185, 5, 0.45)",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  color: C.orangeD,
                }}
              >
                <Tv style={{ width: 15, height: 15 }} />
                {t("landing.platforms.tv", { defaultValue: "LG TV App" })} · {t("landing.platforms.soon")}
              </span>
            </div>
          </div>

          {/* Center spacer on desktop so all 4 family members stay 100% unobstructed */}
          <div className="hidden lg:block" aria-hidden="true" />

          {/* Right: Live V2 Kid Smartphone + Overflowing Fox Girl (plus clean family photo banner on mobile) */}
          <div className="lc2-hero-stage" style={{ position: "relative", zIndex: 3, paddingBottom: "1.5rem" }}>
            {/* Mobile-only clean family photo behind/beside the phone */}
            <img
              src="/images/landing-family-hero.webp"
              alt="Familie erledigt gemeinsam Aufgaben mit Little Champs"
              fetchPriority="high"
              className="lg:hidden lc2-hero-family-mask"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "88%",
                objectFit: "cover",
                objectPosition: "86% 28%",
                borderRadius: "2rem",
                pointerEvents: "none",
              }}
            />

            {/* Foreground live V2 Kid Dashboard smartphone positioned cleanly on the far right */}
            <div
              style={{
                position: "relative",
                zIndex: 3,
                marginLeft: "auto",
                marginRight: 0,
                marginTop: "clamp(10px, 2vw, 14px)",
                width: "clamp(230px, 28vw, 256px)",
              }}
            >
              <V2PhoneMockup
                mode="kid"
                skin={heroSkin}
                skinName={t(`skinNames.${heroSkin.id}`, { defaultValue: "Fuchsmädchen" })}
                copy={copy.phone}
                theme="light"
                compact
              />
            </div>

            {/* Overflowing transparent original Little Champs avatar beside the phone */}
            <img
              src={foxHeroUrl}
              alt={t("skinNames.fox-girl", { defaultValue: "Fuchsmädchen" })}
              className="lc2-float-gentle"
              style={{
                position: "absolute",
                bottom: -14,
                right: -6,
                zIndex: 5,
                height: "clamp(112px, 15vw, 168px)",
                width: "auto",
                objectFit: "contain",
                filter: "drop-shadow(0 16px 24px rgba(16, 34, 62, 0.34))",
                pointerEvents: "none",
              }}
            />
          </div>
        </div>
      </section>

      {/* Soft peach wave transitioning from Hero into the 3-card benefits band */}
      <div style={{ lineHeight: 0, overflow: "hidden", background: "#FFFAF5", marginTop: -2, marginBottom: -2, position: "relative", zIndex: 1 }} aria-hidden="true">
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          style={{ width: "100%", height: "clamp(36px, 4.5vw, 68px)", display: "block" }}
        >
          <path
            d="M0,34 C190,6 400,70 650,40 C900,10 1160,66 1440,24 L1440,82 L0,82 Z"
            fill="#FFF3E6"
          />
        </svg>
      </div>

      {/* ── 5. So funktioniert Little Champs (3 bright horizontal cards) ── */}
      <section
        id="how-it-works"
        style={{
          padding: "1.25rem 1rem 3.5rem",
          background: "#FFF3E6",
          scrollMarginTop: "4.5rem",
        }}
      >
        <div
          style={{
            maxWidth: 1180,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1.35rem",
          }}
        >
          {copy.howItWorks.cards.map((card, i) => {
            const Icon = stepIcons[i].icon;
            return (
              <div
                key={card.title}
                className="lc2-step-card"
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 16,
                  padding: "1.5rem 1.5rem",
                  borderRadius: 24,
                  background: "#ffffff",
                  border: `1px solid ${C.border}`,
                  boxShadow: "0 14px 32px -20px rgba(16, 34, 62, 0.18)",
                }}
              >
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 18,
                    background: stepIcons[i].bg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon style={{ width: 29, height: 29, color: stepIcons[i].color }} />
                </div>
                <div>
                  <h3
                    className="lc2-display"
                    style={{ fontSize: "1.14rem", fontWeight: 800, color: C.fg, marginBottom: 4 }}
                  >
                    {card.title}
                  </h3>
                  <p style={{ fontSize: "0.93rem", color: C.fgMuted, lineHeight: 1.55 }}>
                    {card.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          SCREEN 2 — DIE LITTLE-CHAMPS-ABENTEUERWELT (Deep Navy + Interactive Skin Preview + Legacy + Minigames)
         ═══════════════════════════════════════════════════════════════════════ */}
      <AdventureWorldSections copy={copy} />

      {/* ═══════════════════════════════════════════════════════════════════════
          SCREEN 3 — ZURÜCK ZUM FAMILIENALLTAG (Warm #FFFAF5)
         ═══════════════════════════════════════════════════════════════════════ */}

      {/* ── 12. Für Kinder ein Abenteuer. Für Eltern eine Erleichterung. ── */}
      <section style={{ padding: "4.75rem 1rem", background: C.bg }}>
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <div style={{ textAlign: "center", maxWidth: 720, margin: "0 auto 3.25rem" }}>
            <h2
              className="lc2-display"
              style={{
                fontSize: "clamp(2rem, 4.4vw, 3.1rem)",
                fontWeight: 800,
                lineHeight: 1.1,
                color: C.fg,
                marginBottom: "0.85rem",
              }}
            >
              {copy.boards.titleLine1}
              <br />
              <span style={{ color: C.orange }}>{copy.boards.titleLine2}</span>
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.08rem", lineHeight: 1.65 }}>
              {copy.boards.subtitle}
            </p>
          </div>

          {/* Parent Board & Kid Board V2 side-by-side */}
          <div className="lc2-boards-grid" style={{ marginBottom: "2.5rem" }}>
            {/* Parent Board card */}
            <div
              style={{
                borderRadius: 28,
                padding: "2rem 1.65rem",
                background: "linear-gradient(155deg, #ffffff 0%, #fff6ec 100%)",
                border: `1px solid ${C.border}`,
                boxShadow: "0 18px 42px -24px rgba(16, 34, 62, 0.16)",
                display: "flex",
                flexDirection: "column",
                gap: 24,
              }}
            >
              <div>
                <h3 className="lc2-display" style={{ fontSize: "1.45rem", fontWeight: 800, color: C.fg, marginBottom: 14 }}>
                  {copy.boards.parentTitle}
                </h3>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                  {copy.boards.parentItems.map((item) => (
                    <li key={item} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.92rem", fontWeight: 700, color: C.fg }}>
                      <CheckCircle2 style={{ width: 18, height: 18, color: C.orange, flexShrink: 0 }} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <V2PhoneMockup
                mode="parent"
                skin={parentBoardSkin}
                skinName={t(`skinNames.${parentBoardSkin.id}`, { defaultValue: "Galaxie-Späher" })}
                copy={copy.phone}
                theme="light"
                compact
              />
            </div>

            {/* Kid Board card */}
            <div
              style={{
                borderRadius: 28,
                padding: "2rem 1.65rem",
                background: "linear-gradient(155deg, #ffffff 0%, #edfaff 100%)",
                border: "1px solid rgba(13, 170, 229, 0.28)",
                boxShadow: "0 18px 42px -24px rgba(13, 170, 229, 0.2)",
                display: "flex",
                flexDirection: "column",
                gap: 24,
              }}
            >
              <div>
                <h3 className="lc2-display" style={{ fontSize: "1.45rem", fontWeight: 800, color: C.fg, marginBottom: 14 }}>
                  {copy.boards.kidTitle}
                </h3>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                  {copy.boards.kidItems.map((item) => (
                    <li key={item} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.92rem", fontWeight: 700, color: C.fg }}>
                      <CheckCircle2 style={{ width: 18, height: 18, color: C.cyan, flexShrink: 0 }} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <V2PhoneMockup
                mode="kid"
                skin={kidBoardSkin}
                skinName={t(`skinNames.${kidBoardSkin.id}`, { defaultValue: "Fuchsmädchen" })}
                copy={copy.phone}
                theme="light"
                compact
              />
            </div>
          </div>

          {/* Desktop Web App note */}
          <div style={{ maxWidth: 680, margin: "0 auto", textAlign: "center" }}>
            <div className="lc2-display" style={{ fontSize: "1.25rem", fontWeight: 800, color: C.fg }}>
              {copy.boards.desktopLabel}
            </div>
            <p style={{ color: C.fgMuted, fontSize: "0.95rem", marginTop: 4 }}>{copy.boards.desktopDesc}</p>
          </div>
        </div>
      </section>

      {/* ── 13. Weitere Funktionen (9-card clean icon grid) ── */}
      <section
        id="more-features"
        style={{
          padding: "4.5rem 1rem",
          background: "#ffffff",
          borderTop: `1px solid ${C.border}`,
          borderBottom: `1px solid ${C.border}`,
          scrollMarginTop: "4rem",
        }}
      >
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 3rem" }}>
            <h2 className="lc2-display" style={{ fontSize: "clamp(1.8rem, 3.8vw, 2.65rem)", fontWeight: 800, color: C.fg, marginBottom: "0.6rem" }}>
              {copy.moreFeatures.title}
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.05rem" }}>{copy.moreFeatures.subtitle}</p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1.15rem",
            }}
          >
            {copy.moreFeatures.items.map((feat, idx) => {
              const Icon = featureIcons[idx % featureIcons.length];
              const accents = [C.cyan, C.orange, C.yellow];
              const accent = accents[idx % accents.length];
              return (
                <div
                  key={feat.title}
                  className="lc2-feature-card"
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 14,
                    padding: "1.3rem",
                    borderRadius: 20,
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      background: `${accent}1e`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon style={{ width: 22, height: 22, color: accent }} />
                  </div>
                  <div>
                    <h3 className="lc2-display" style={{ fontSize: "1.02rem", fontWeight: 800, color: C.fg, marginBottom: 3 }}>
                      {feat.title}
                    </h3>
                    <p style={{ fontSize: "0.88rem", color: C.fgMuted, lineHeight: 1.5 }}>{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 14. Preise (Existing tiers, prices, features untouched) ── */}
      <section id="pricing" style={{ padding: "5rem 1rem", background: C.bg, scrollMarginTop: "4rem" }}>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "2.25rem" }}>
            <h2 className="lc2-display" style={{ fontSize: "clamp(1.85rem, 4vw, 2.75rem)", fontWeight: 800, marginBottom: "0.65rem" }}>
              {t("pricing.title")}
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.08rem", maxWidth: 480, margin: "0 auto" }}>
              {t("pricing.subtitle")}
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, marginBottom: 36 }}>
            <div style={{ display: "flex", alignItems: "center", background: "rgba(16, 34, 62, 0.06)", borderRadius: 999, padding: 4, gap: 4 }}>
              {(["monthly", "yearly"] as const).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBillingCycle(cycle)}
                  style={{
                    padding: "8px 20px",
                    borderRadius: 999,
                    fontSize: "0.875rem",
                    fontWeight: 700,
                    border: "none",
                    cursor: "pointer",
                    background: billingCycle === cycle ? "#ffffff" : "transparent",
                    color: billingCycle === cycle ? C.fg : C.fgMuted,
                    boxShadow: billingCycle === cycle ? "0 2px 8px rgba(0,0,0,0.1)" : "none",
                  }}
                >
                  {cycle === "monthly" ? t("pricing.billingMonthly") : t("pricing.billingYearly")}
                </button>
              ))}
            </div>
            {billingCycle === "monthly" ? (
              <button
                type="button"
                onClick={() => setBillingCycle("yearly")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 20px",
                  borderRadius: 999,
                  fontSize: "0.86rem",
                  fontWeight: 700,
                  color: "#fff",
                  border: "none",
                  cursor: "pointer",
                  background: `linear-gradient(135deg, ${C.orange}, ${C.yellow})`,
                }}
              >
                <span>🎁</span> {t("pricing.yearlyDiscountTeaser")}
              </button>
            ) : (
              <span
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color: C.orange,
                  background: "rgba(255, 93, 0, 0.1)",
                  padding: "6px 16px",
                  borderRadius: 999,
                }}
              >
                ✓ {t("pricing.yearlyDiscount")}
              </span>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", maxWidth: 960, margin: "0 auto" }}>
            {[
              {
                id: "free",
                name: "Free",
                Icon: Users,
                price: "€0",
                period: t("pricing.forever"),
                description: t("pricing.tierFreeDesc"),
                features: t("pricing.tierFreeFeatures", { returnObjects: true }) as string[],
                popular: false,
                memberLimit: 3,
                cta: copy.nav.startFree,
                accent: C.cyan,
              },
              {
                id: "family",
                name: "Family",
                Icon: Trophy,
                price: billingCycle === "monthly" ? "€3,99" : "€29,99",
                period: billingCycle === "monthly" ? t("pricing.perMonth") : t("pricing.perYear"),
                description: t("pricing.tierFamilyDesc"),
                features: t("pricing.tierFamilyFeatures", { returnObjects: true }) as string[],
                popular: true,
                memberLimit: 6,
                cta: t("pricing.choosePlan", { name: "Family" }),
                accent: C.orange,
              },
              {
                id: "family_hero",
                name: "FamilyPro",
                Icon: Crown,
                price: billingCycle === "monthly" ? "€9,99" : "€69,99",
                period: billingCycle === "monthly" ? t("pricing.perMonth") : t("pricing.perYear"),
                description: t("pricing.tierFamilyHeroDesc"),
                features: t("pricing.tierFamilyHeroFeatures", { returnObjects: true }) as string[],
                popular: false,
                memberLimit: 999,
                cta: t("pricing.choosePlan", { name: "FamilyPro" }),
                accent: C.yellow,
              },
            ].map((tier) => (
              <div
                key={tier.id}
                style={{
                  position: "relative",
                  background: "#ffffff",
                  border: tier.popular ? `2px solid ${C.orange}` : `1px solid ${C.border}`,
                  borderRadius: 24,
                  padding: "2rem",
                  display: "flex",
                  flexDirection: "column",
                  boxShadow: tier.popular
                    ? "0 16px 38px -14px rgba(255, 93, 0, 0.3)"
                    : "0 8px 24px -16px rgba(16, 34, 62, 0.14)",
                }}
              >
                {tier.popular && (
                  <div
                    style={{
                      position: "absolute",
                      top: -13,
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: C.orange,
                      color: "#fff",
                      fontSize: "0.75rem",
                      fontWeight: 800,
                      padding: "4px 16px",
                      borderRadius: 999,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t("pricing.mostPopular")}
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      background: `${tier.accent}20`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <tier.Icon style={{ width: 24, height: 24, color: tier.accent }} />
                  </div>
                  <div>
                    <div className="lc2-display" style={{ fontWeight: 800, fontSize: "1.15rem" }}>
                      {tier.name}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: C.fgMuted }}>{tier.description}</div>
                  </div>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                    <span className="lc2-display" style={{ fontSize: "2.45rem", fontWeight: 800 }}>
                      {tier.price}
                    </span>
                    <span style={{ color: C.fgMuted, fontSize: "0.875rem" }}>/{tier.period}</span>
                  </div>
                  <div style={{ fontSize: "0.84rem", color: C.fgMuted, marginTop: 2 }}>
                    {tier.memberLimit === 999
                      ? t("pricing.unlimitedMembers")
                      : t("pricing.upToMembers", { count: tier.memberLimit })}
                  </div>
                </div>

                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 auto", display: "flex", flexDirection: "column", gap: 10 }}>
                  {tier.features.map((f, i) => (
                    <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.9rem" }}>
                      <Check style={{ width: 16, height: 16, color: C.emerald, flexShrink: 0, marginTop: 2 }} />
                      <span style={{ color: C.fg, lineHeight: 1.5 }}>{f}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => scrollTo("auth-panel")}
                  style={{
                    marginTop: 24,
                    width: "100%",
                    padding: "12px 0",
                    borderRadius: 999,
                    fontWeight: 800,
                    fontSize: "0.95rem",
                    border: tier.popular ? "none" : `1.5px solid ${C.border}`,
                    cursor: "pointer",
                    background: tier.popular ? C.orange : "transparent",
                    color: tier.popular ? "#fff" : C.fg,
                  }}
                >
                  {tier.cta}
                </button>
              </div>
            ))}
          </div>

          <p style={{ textAlign: "center", marginTop: "2rem", fontSize: "0.85rem", color: C.fgMuted }}>
            {billingCycle === "yearly" ? t("pricing.paymentInfoYearly") : t("pricing.paymentInfo")}
          </p>
        </div>
      </section>

      {/* ── 15. FAQ Accordion ── */}
      <section style={{ padding: "4rem 1rem", background: "#ffffff", borderTop: `1px solid ${C.border}` }}>
        <div style={{ maxWidth: 820, margin: "0 auto" }}>
          <h2 className="lc2-display" style={{ textAlign: "center", fontSize: "clamp(1.75rem, 3.6vw, 2.45rem)", fontWeight: 800, color: C.fg, marginBottom: "2rem" }}>
            {copy.faq.title}
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {copy.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  style={{
                    borderRadius: 18,
                    background: C.bg,
                    border: `1px solid ${isOpen ? "rgba(13, 170, 229, 0.45)" : C.border}`,
                    overflow: "hidden",
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "1.15rem 1.35rem",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      fontSize: "1.02rem",
                      fontWeight: 800,
                      color: C.fg,
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      style={{
                        width: 20,
                        height: 20,
                        color: C.cyan,
                        flexShrink: 0,
                        transform: isOpen ? "rotate(180deg)" : undefined,
                        transition: "transform 0.2s ease",
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div style={{ padding: "0 1.35rem 1.2rem", color: C.fgMuted, fontSize: "0.95rem", lineHeight: 1.65 }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Existing Registration / Login AuthPanel ── */}
      <section id="auth-panel" style={{ padding: "4rem 1rem 3rem", background: C.bg, scrollMarginTop: "4.5rem" }}>
        <div style={{ maxWidth: 480, margin: "0 auto" }}>
          <AuthPanel />
        </div>
      </section>

      {/* ── 16. Abschließender Abenteuer-CTA ("Bereit für euer Abenteuer?") ── */}
      <section
        style={{
          position: "relative",
          padding: "4.5rem 1rem 4.75rem",
          background: "linear-gradient(180deg, #FFFAF5 0%, #eef9fe 100%)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "relative",
            zIndex: 2,
            maxWidth: 960,
            margin: "0 auto",
            textAlign: "center",
          }}
        >
          {/* Friendly flanking original characters */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: "clamp(12px, 4vw, 32px)",
              marginBottom: "1.5rem",
            }}
          >
            <img
              src={pandaHeroUrl}
              alt={t("skinNames.panda-girl", { defaultValue: "Pandamädchen" })}
              loading="lazy"
              className="lc2-float-gentle-alt"
              style={{ height: "clamp(84px, 12vw, 120px)", width: "auto", objectFit: "contain" }}
            />
            <img
              src={foxHeroUrl}
              alt={t("skinNames.fox-girl", { defaultValue: "Fuchsmädchen" })}
              loading="lazy"
              className="lc2-float-gentle"
              style={{ height: "clamp(100px, 14vw, 142px)", width: "auto", objectFit: "contain" }}
            />
            <img
              src={bunnyHeroUrl}
              alt={t("skinNames.bunny-girl", { defaultValue: "Hasenmädchen" })}
              loading="lazy"
              className="lc2-float-gentle-alt"
              style={{ height: "clamp(84px, 12vw, 120px)", width: "auto", objectFit: "contain" }}
            />
          </div>

          <h2
            className="lc2-display"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: 10,
              fontSize: "clamp(2rem, 4.8vw, 3.25rem)",
              fontWeight: 800,
              color: C.fg,
              marginBottom: "0.85rem",
              lineHeight: 1.12,
            }}
          >
            <SparkAccent color={C.cyan} />
            <span>{copy.finalCta.title}</span>
            <SparkAccent color={C.cyan} flip />
          </h2>

          <p
            style={{
              color: C.fgMuted,
              fontSize: "1.12rem",
              maxWidth: 580,
              margin: "0 auto 2rem",
              lineHeight: 1.65,
            }}
          >
            {copy.finalCta.subtitle}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
            <button
              type="button"
              onClick={() => scrollTo("auth-panel")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "0 2.4rem",
                height: 56,
                borderRadius: 999,
                background: `linear-gradient(135deg, ${C.orange} 0%, #ff7b1c 100%)`,
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "1.08rem",
                border: "none",
                cursor: "pointer",
                boxShadow: "0 14px 32px -10px rgba(255, 93, 0, 0.58)",
              }}
            >
              {copy.finalCta.button}
              <ArrowRight style={{ width: 18, height: 18 }} />
            </button>

            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "0 1.6rem",
                height: 56,
                borderRadius: 999,
                background: C.fg,
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "0.98rem",
                textDecoration: "none",
              }}
            >
              <Smartphone style={{ width: 19, height: 19 }} />
              {t("landing.footer.appStore")}
              <ExternalLink style={{ width: 15, height: 15, opacity: 0.7 }} />
            </a>
          </div>

          <p style={{ marginTop: "1rem", fontSize: "0.86rem", color: C.fgMuted, fontWeight: 700 }}>
            {t("landing.cta.noCreditCard")} ·{" "}
            <button
              type="button"
              onClick={() => scrollTo("auth-panel")}
              style={{ background: "none", border: "none", color: C.cyan, fontWeight: 800, cursor: "pointer", padding: 0 }}
            >
              {copy.finalCta.webAccess}
            </button>
          </p>
        </div>
      </section>

      {/* ── Footer (Preserving all legal & social links) ── */}
      <footer style={{ borderTop: `1px solid ${C.border}`, background: "#ffffff", padding: "2.25rem 1rem" }}>
        <div
          style={{
            maxWidth: 1180,
            margin: "0 auto",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            color: C.fgMuted,
            fontSize: "0.875rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <img src={logoUrl} alt="Little Champs" style={{ width: 28, height: 28 }} />
            <span className="lc2-display" style={{ fontWeight: 700, color: C.fg }}>
              Little Champs
            </span>
          </div>
          <p>
            © {new Date().getFullYear()} Little Champs {t("landing.footer.rights")}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "1rem 1.4rem" }}>
            <Link href="/link-device" style={{ color: C.fgMuted, textDecoration: "none" }}>
              {t("landing.nav.connectDevice")}
            </Link>
            <button
              type="button"
              onClick={() => scrollTo("pricing")}
              style={{ background: "none", border: "none", color: C.fgMuted, cursor: "pointer", fontSize: "0.875rem", padding: 0 }}
            >
              {copy.nav.pricing}
            </button>
            <a href={APP_STORE_URL} target="_blank" rel="noreferrer" style={{ color: C.fgMuted, textDecoration: "none" }}>
              {t("landing.footer.appStore")}
            </a>
            <a
              href="https://www.instagram.com/littlechampsapp/"
              target="_blank"
              rel="noreferrer"
              style={{ color: C.fgMuted, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <Instagram style={{ width: 14, height: 14 }} />
              {t("landing.footer.instagram")}
            </a>
            <Link href="/privacy" style={{ color: C.fgMuted, textDecoration: "none" }}>
              {t("landing.footer.privacy")}
            </Link>
            <Link href="/impressum" style={{ color: C.fgMuted, textDecoration: "none" }}>
              {t("landing.footer.imprint")}
            </Link>
            <Link href="/terms" style={{ color: C.fgMuted, textDecoration: "none" }}>
              {t("landing.footer.terms")}
            </Link>
            <Link href="/contact" style={{ color: C.fgMuted, textDecoration: "none" }}>
              {t("landing.footer.contact")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
