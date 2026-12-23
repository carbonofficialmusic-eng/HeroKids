import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  Coins,
  Crown,
  ExternalLink,
  Gift,
  Globe,
  Instagram,
  Loader2,
  Menu,
  MessageCircle,
  Monitor,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Target,
  Trophy,
  Tv,
  Users,
  X,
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
.lc2-skin-section-bg { display: none; }
.lc2-skin-hero-stage { display: flex; width: 100%; max-width: 440px; margin: 0 auto; padding: 22px 16px 16px; overflow: hidden; border-radius: 24px; border: 1.5px solid rgba(125, 211, 252, 0.35); }
.lc2-skin-stage-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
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
.lc2-more-features-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}
@media (min-width: 720px) {
  .lc2-more-features-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.35rem;
  }
}

.lc2-root section:not(.lc-hero),
.lc2-root footer {
  padding-left: max(1.25rem, calc(1.25rem + env(safe-area-inset-left))) !important;
  padding-right: max(1.25rem, calc(1.25rem + env(safe-area-inset-right))) !important;
}

@media (min-width: 640px) {
  .lc2-root section:not(.lc-hero),
  .lc2-root footer {
    padding-left: max(2.25rem, calc(1.5rem + env(safe-area-inset-left))) !important;
    padding-right: max(2.25rem, calc(1.5rem + env(safe-area-inset-right))) !important;
  }
  .lc2-adventure-hero-grid {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    gap: 1.5rem;
  }
}

/* ── Exact Header, Hero (motiv.css), & Platform Bar from design reference ── */
.lc-header-inner {
  max-width: 1920px;
  margin-inline: auto;
  padding-inline: 5%;
  height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.lc-header-desktop-nav { display: none; align-items: center; gap: clamp(1.25rem, 2.4vw, 2.5rem); }
.lc-header-desktop-right { display: none; align-items: center; gap: 14px; flex-shrink: 0; }
.lc-header-mobile-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
@media (max-width: 359px) {
  .lc-header-wordmark { display: none; }
}
@media (min-width: 1100px) {
  .lc-header-inner { height: clamp(76px, 5.625vw, 90px); }
  .lc-header-desktop-nav { display: flex; }
  .lc-header-desktop-right { display: flex; }
  .lc-header-mobile-right { display: none; }
}

.lc-hero-outer {
  background: #FFFAF4;
  width: 100%;
  overflow-x: clip;
}
.lc-hero {
  isolation: isolate;
  position: relative;
  display: grid;
  align-items: center;
  background: #FFFAF4;
  max-width: 1920px;
  margin-inline: auto;
  container-type: inline-size;
  padding: 0 !important;
}
.lc-copy {
  grid-area: 1/1;
  position: relative;
  z-index: 2;
  width: 36.5%;
  margin-left: 5.125%;
  padding-block: 4cqw 6.5cqw;
}
.lc-copy-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: clamp(12px, 1.35cqw, 22px);
  font-size: clamp(12px, 0.94cqw, 15px);
  font-weight: 800;
  letter-spacing: 1.35px;
  text-transform: uppercase;
  color: #B95010;
}
.lc-copy h1 {
  font-family: 'Bricolage Grotesque', 'Nunito', sans-serif;
  font-size: 3.9375cqw;
  font-weight: 800;
  line-height: 1.127;
  letter-spacing: -0.035em;
  color: #10233F;
  margin: 0 0 clamp(14px, 1.6cqw, 26px);
}
.lc-copy-line1 { display: block; color: #10233F; white-space: nowrap; }
.lc-copy-line2 { display: block; color: #FF6106; }
.lc-copy-sub {
  font-size: clamp(16px, 1.44cqw, 23px);
  font-weight: 500;
  line-height: 1.48;
  color: #42536B;
  max-width: 30ch;
  margin: 0 0 clamp(22px, 2.35cqw, 38px);
}
.lc-cta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: clamp(12px, 1.1875cqw, 19px);
}
.lc-cta-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: clamp(190px, 15.3cqw, 245px);
  height: clamp(50px, 3.875cqw, 62px);
  padding: 0 clamp(20px, 1.8cqw, 28px);
  border-radius: 999px;
  background: #FF6106;
  color: #ffffff;
  font-weight: 800;
  font-size: clamp(15px, 1.06cqw, 17px);
  border: none;
  cursor: pointer;
  box-shadow: 0 12px 26px -10px rgba(255, 97, 6, 0.58);
  transition: transform 0.16s ease, box-shadow 0.16s ease;
  white-space: nowrap;
}
.lc-cta-primary:hover { transform: translateY(-1px); box-shadow: 0 16px 30px -10px rgba(255, 97, 6, 0.65); }
.lc-cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-width: clamp(165px, 12.8cqw, 205px);
  height: clamp(50px, 3.875cqw, 62px);
  padding: 0 clamp(18px, 1.6cqw, 24px);
  border-radius: 999px;
  background: #ffffff;
  color: #10233F;
  font-weight: 800;
  font-size: clamp(15px, 1.06cqw, 17px);
  border: 1px solid #E2DAD1;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease;
  white-space: nowrap;
}
.lc-cta-secondary:hover { transform: translateY(-1px); border-color: #c9bdb0; }

.lc-scene {
  grid-area: 1/1;
  justify-self: end;
  align-self: end;
  width: 65.625%;
  aspect-ratio: 3 / 2;
  position: relative;
}
.lc-photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.lc-scene::before {
  content: "";
  pointer-events: none;
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(
    90deg,
    #fffaf4,
    rgba(255, 250, 244, 0.98) 5.1%,
    rgba(255, 250, 244, 0.73) 13%,
    rgba(255, 250, 244, 0.24) 22.3%,
    transparent 30.1%
  );
}
.lc-product {
  position: absolute;
  z-index: 2;
  left: 7.333%;
  top: 27.429%;
  width: 18.476%;
  aspect-ratio: 200 / 408;
}
.lc-device {
  position: absolute;
  inset: 0;
  transform: rotate(5deg);
  background: #101b23;
  border-radius: 16% / 7.843%;
  overflow: hidden;
  box-shadow:
    inset 0 0 0 1px #727880,
    inset 0 0 0 4px #101318,
    -0.32cqw 1.05cqw 1.56cqw rgb(36 22 8 / 30%);
}
.lc-device::after {
  content: "";
  position: absolute;
  top: 2.45%;
  left: 36.5%;
  width: 27%;
  height: 2.45%;
  background: #030507;
  border-radius: 100px;
}
.lc-board {
  position: absolute;
  left: 3%;
  top: 4.657%;
  width: 94%;
  height: auto;
  border-radius: 8% / 4%;
}
.lc-fox {
  position: absolute;
  left: 65%;
  top: 77.206%;
  width: 56%;
  height: auto;
  pointer-events: none;
  filter: drop-shadow(0 4px 5px rgb(66 35 5 / 17%));
}

.lc-platform-bar {
  background: #ffffff;
  border-top: 1px solid #EFE7DF;
  padding: 26px 5%;
}
.lc-platform-inner {
  max-width: 1200px;
  margin-inline: auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 14px 32px;
}
.lc-platform-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 14px 26px;
}
.lc-platform-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: none;
  border: none;
  padding: 4px 2px;
  font-size: 0.96rem;
  font-weight: 700;
  color: #1F2E44;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
}
.lc-platform-item:hover { color: #FF6106; }
.lc-platform-sep {
  display: none;
  width: 1px;
  height: 20px;
  background: #E8DFD6;
}
@media (min-width: 1100px) {
  .lc-platform-bar {
    min-height: 96px;
    display: flex;
    align-items: center;
    padding: 0 5%;
  }
  .lc-platform-sep { display: inline-block; }
}

@media (max-width: 1099px) {
  .lc-hero { display: flex; flex-direction: column; }
  .lc-copy {
    width: min(90%, 640px);
    margin: 0 auto;
    padding: 34px 0 32px;
    text-align: center;
  }
  .lc-copy-eyebrow {
    justify-content: center;
    font-size: 12px;
    margin-bottom: 18px;
  }
  .lc-copy h1 {
    font-size: min(10.145cqw, 56px);
    line-height: 1.12;
    letter-spacing: -0.031em;
    margin-bottom: 16px;
  }
  .lc-copy-line1 { white-space: normal; }
  .lc-copy-sub {
    font-size: clamp(16px, 4.1cqw, 20px);
    line-height: 1.47;
    margin: 0 auto 26px;
    max-width: 30ch;
  }
  .lc-cta-row {
    justify-content: center;
    gap: 11px;
    padding-inline: 6px;
  }
  .lc-cta-primary,
  .lc-cta-secondary {
    height: 50px;
    min-width: 0;
    padding: 0 20px;
    font-size: 15px;
  }
  .lc-scene { width: 100%; }
  .lc-scene::before {
    background: linear-gradient(
      180deg,
      #fffaf4,
      rgba(255, 250, 244, 0.83) 4.3%,
      rgba(255, 250, 244, 0.2) 8.7%,
      transparent 13%
    );
  }
  .lc-product { left: 3.623%; top: 12.681%; width: 22.947%; }
  .lc-device {
    box-shadow:
      inset 0 0 0 1px #727880,
      inset 0 0 0 2px #101318,
      -2px 8px 13px rgb(36 22 8 / 30%);
  }
  .lc-platform-bar { padding: 18px 12px; }
  .lc-platform-inner { flex-direction: column; gap: 12px; }
  .lc-platform-group { gap: 8px 14px; }
  .lc-platform-item { font-size: 0.84rem; gap: 5px; }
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
  .lc2-skin-section-bg { display: block; }
  .lc2-skin-hero-stage { display: inline-flex; width: auto; max-width: none; margin: 0; padding: 0; overflow: visible; border: 0; }
  .lc2-skin-stage-bg { display: none; }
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
  const foxHeroUrl = getKidHubV2HeroUrl("fox-girl") || "/skins/minigames/fox-girl.webp";
  const pandaHeroUrl = getKidHubV2HeroUrl("panda-girl") || "/skins/minigames/panda-girl.webp";
  const bunnyHeroUrl = getKidHubV2HeroUrl("bunny-girl") || "/skins/minigames/bunny-girl.webp";

  const stepIcons = [
    { icon: ClipboardList, color: "#0DAAE5", bg: "rgba(13, 170, 229, 0.14)" },
    { icon: Coins, color: "#F59E0B", bg: "rgba(255, 185, 5, 0.2)" },
    { icon: Gift, color: "#FF5D00", bg: "rgba(255, 93, 0, 0.14)" },
  ];

  const featureCardsMeta = [
    { icon: ClipboardList, accent: "#FF5D00" },
    { icon: ShieldCheck, accent: "#FF5D00" },
    { icon: Gift, accent: "#0DAAE5" },
    { icon: Target, accent: "#0DAAE5" },
    { icon: CalendarDays, accent: "#8B5CF6" },
    { icon: MessageCircle, accent: "#8B5CF6" },
    { icon: Trophy, accent: "#E59A00" },
    { icon: SlidersHorizontal, accent: "#E59A00" },
  ];

  return (
    <div className="lc2-root" style={{ background: C.bg, color: C.fg, fontFamily: "'Nunito', sans-serif", overflowX: "hidden" }}>
      <style>{pageStyles}</style>

      {/* ── 3. Sticky Adaptive Navigation (White on Hero, Navy in Adventure World) ── */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: inAdventureZone ? "rgba(7, 21, 46, 0.9)" : "#ffffff",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          borderBottom: inAdventureZone
            ? "1px solid rgba(56, 189, 248, 0.2)"
            : "1px solid #EFE7DF",
          paddingTop: "env(safe-area-inset-top)",
          transition: "background 0.28s ease, border-color 0.28s ease",
        }}
      >
        <div className="lc-header-inner">
          {/* Left: Logo + Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
              document.getElementById("root")?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", flexShrink: 0 }}
          >
            <img src={logoUrl} alt="Little Champs" width={40} height={40} style={{ width: 38, height: 38, objectFit: "contain" }} />
            <span
              className="lc2-display lc-header-wordmark"
              style={{
                fontWeight: 800,
                fontSize: "clamp(1.1rem, 1.4vw, 1.35rem)",
                color: inAdventureZone ? "#ffffff" : "#10233F",
                transition: "color 0.25s ease",
                whiteSpace: "nowrap",
              }}
            >
              Little Champs
            </span>
          </a>

          {/* Center (Desktop >= 1100px): 4 Menu Links */}
          <div className="lc-header-desktop-nav">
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
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: inAdventureZone ? "rgba(226, 232, 240, 0.92)" : "#10233F",
                  padding: "6px 2px",
                  whiteSpace: "nowrap",
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Right (Desktop >= 1100px): Language + Anmelden + Kostenlos starten */}
          <div className="lc-header-desktop-right">
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "7px 12px",
                borderRadius: 999,
                border: inAdventureZone
                  ? "1px solid rgba(255,255,255,0.22)"
                  : "1px solid #E2DAD1",
                background: inAdventureZone ? "rgba(255,255,255,0.08)" : "#ffffff",
                color: inAdventureZone ? "#ffffff" : "#10233F",
                fontSize: "0.84rem",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <Globe style={{ width: 15, height: 15, color: inAdventureZone ? "#38bdf8" : "#526074" }} aria-hidden="true" />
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
                  fontSize: "0.84rem",
                  cursor: "pointer",
                  outline: "none",
                }}
              >
                {LANDING_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} style={{ color: "#10233F" }}>
                    {lang.short}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => scrollTo("auth-panel")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontWeight: 800,
                fontSize: "0.94rem",
                color: inAdventureZone ? "#e2e8f0" : "#10233F",
                padding: "6px 8px",
                whiteSpace: "nowrap",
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
                justifyContent: "center",
                padding: "0 24px",
                height: 46,
                borderRadius: 999,
                background: "#FF6106",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "0.92rem",
                border: "none",
                cursor: "pointer",
                boxShadow: "0 8px 20px -8px rgba(255, 97, 6, 0.55)",
                whiteSpace: "nowrap",
              }}
            >
              {copy.nav.startFree}
            </button>
          </div>

          {/* Right (Mobile < 1100px): Orange CTA + Hamburger Menu */}
          <div className="lc-header-mobile-right">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                scrollTo("auth-panel");
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 16px",
                height: 38,
                borderRadius: 999,
                background: "#FF6106",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "0.84rem",
                border: "none",
                cursor: "pointer",
                boxShadow: "0 6px 16px -6px rgba(255, 97, 6, 0.5)",
                whiteSpace: "nowrap",
              }}
            >
              {copy.nav.startFree}
            </button>
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "transparent",
                border: "none",
                color: inAdventureZone ? "#ffffff" : "#10233F",
                cursor: "pointer",
              }}
            >
              {mobileMenuOpen ? <X style={{ width: 24, height: 24 }} /> : <Menu style={{ width: 24, height: 24 }} />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div
            style={{
              background: inAdventureZone ? "#091834" : "#ffffff",
              borderTop: inAdventureZone ? "1px solid rgba(56,189,248,0.18)" : "1px solid #EFE7DF",
              padding: "16px 5% 20px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {[
              { id: "more-features", label: copy.nav.features },
              { id: "how-it-works", label: copy.nav.howItWorks },
              { id: "adventure-world", label: copy.nav.adventure },
              { id: "pricing", label: copy.nav.pricing },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollTo(item.id);
                }}
                style={{
                  background: "none",
                  border: "none",
                  textAlign: "left",
                  padding: "8px 0",
                  fontSize: "1rem",
                  fontWeight: 700,
                  color: inAdventureZone ? "#f1f5f9" : "#10233F",
                  cursor: "pointer",
                }}
              >
                {item.label}
              </button>
            ))}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingTop: 10,
                marginTop: 4,
                borderTop: inAdventureZone ? "1px solid rgba(255,255,255,0.12)" : "1px solid #EFE7DF",
              }}
            >
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 12px",
                  borderRadius: 999,
                  border: inAdventureZone ? "1px solid rgba(255,255,255,0.22)" : "1px solid #E2DAD1",
                  color: inAdventureZone ? "#ffffff" : "#10233F",
                  fontSize: "0.86rem",
                  fontWeight: 800,
                }}
              >
                <Globe style={{ width: 15, height: 15 }} aria-hidden="true" />
                <select
                  aria-label="Language"
                  value={currentLang}
                  onChange={(e) => void i18n.changeLanguage(e.target.value)}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "inherit",
                    fontWeight: 800,
                    fontSize: "0.86rem",
                    outline: "none",
                  }}
                >
                  {LANDING_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} style={{ color: "#10233F" }}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollTo("auth-panel");
                }}
                style={{
                  background: "none",
                  border: "none",
                  fontWeight: 800,
                  fontSize: "0.95rem",
                  color: inAdventureZone ? "#ffffff" : "#10233F",
                  cursor: "pointer",
                }}
              >
                {copy.nav.login}
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* ═══════════════════════════════════════════════════════════════════════
          SCREEN 1 — HERO (Exact motiv.css & REPLIT.md composition)
         ═══════════════════════════════════════════════════════════════════════ */}
      <div className="lc-hero-outer">
        <section id="top" className="lc-hero">
          <div className="lc-copy">
            <div className="lc-copy-eyebrow">
              <SparkAccent color="#FF6106" />
              <span>LITTLE CHAMPS · CHORE REWARDS</span>
            </div>

            <h1 data-testid="landing-v2-hero-title">
              <span className="lc-copy-line1">{copy.hero.titleLine1}</span>
              <span className="lc-copy-line2">{copy.hero.titleLine2}</span>
            </h1>

            <p className="lc-copy-sub">{copy.hero.subtitle}</p>

            <div className="lc-cta-row">
              <button
                type="button"
                className="lc-cta-primary"
                onClick={() => scrollTo("auth-panel")}
              >
                <span>{copy.hero.ctaPrimary}</span>
                <ArrowRight style={{ width: 18, height: 18, flexShrink: 0 }} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="lc-cta-secondary"
                onClick={() => scrollTo("how-it-works")}
              >
                <span>{copy.hero.ctaSecondary}</span>
                <ArrowDown style={{ width: 17, height: 17, flexShrink: 0 }} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right/Bottom 3:2 Breakfast Family Scene with anchored tilted Smartphone + upright Fox Girl */}
          <div className="lc-scene">
            <img
              className="lc-photo"
              src="/images/little-champs-fruehstueck.webp"
              alt="Familie deckt gemeinsam den Frühstückstisch mit Little Champs"
              width={1536}
              height={1024}
              fetchPriority="high"
            />
            <div className="lc-product" aria-label="Little Champs Kinderboard App-Vorschau">
              <div className="lc-device">
                <img
                  className="lc-board"
                  src="/images/hero-kinderboard-max.webp"
                  alt="Little Champs Kinderboard"
                  width={390}
                  height={844}
                  fetchPriority="high"
                />
              </div>
              <img
                className="lc-fox"
                src="/images/hero-fox-girl.webp"
                alt={t("skinNames.fox-girl", { defaultValue: "Fuchsmädchen" })}
                width={320}
                height={380}
                fetchPriority="high"
              />
            </div>
          </div>
        </section>
      </div>

      {/* ── Dedicated White Platform Availability Bar directly below Hero ── */}
      <div className="lc-platform-bar">
        <div className="lc-platform-inner">
          <div className="lc-platform-group">
            <button
              type="button"
              className="lc-platform-item"
              onClick={() => scrollTo("auth-panel")}
            >
              <Monitor style={{ width: 18, height: 18, color: "#42536B" }} aria-hidden="true" />
              <span>{t("landing.platforms.web")}</span>
              <ArrowUpRight style={{ width: 14, height: 14, color: "#7B8798" }} aria-hidden="true" />
            </button>

            <span className="lc-platform-sep" aria-hidden="true" />

            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noreferrer"
              className="lc-platform-item"
            >
              <Smartphone style={{ width: 18, height: 18, color: "#42536B" }} aria-hidden="true" />
              <span>{t("landing.platforms.ios", { defaultValue: "iOS-App" })}</span>
              <ArrowUpRight style={{ width: 14, height: 14, color: "#7B8798" }} aria-hidden="true" />
            </a>

            <span className="lc-platform-sep" aria-hidden="true" />

            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noreferrer"
              className="lc-platform-item"
            >
              <Tablet style={{ width: 18, height: 18, color: "#42536B" }} aria-hidden="true" />
              <span>{t("landing.platforms.ipad", { defaultValue: "iPad-App" })}</span>
              <ArrowUpRight style={{ width: 14, height: 14, color: "#7B8798" }} aria-hidden="true" />
            </a>
          </div>

          <span className="lc-platform-sep" aria-hidden="true" />

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 9,
              fontSize: "0.94rem",
              fontWeight: 700,
              color: "#1F2E44",
              whiteSpace: "nowrap",
            }}
          >
            <Tv style={{ width: 18, height: 18, color: "#42536B" }} aria-hidden="true" />
            <span>{t("landing.platforms.tv", { defaultValue: "LG-TV-App" })}</span>
            <span
              style={{
                padding: "4px 12px",
                borderRadius: 999,
                background: "#FDECE0",
                color: "#B95010",
                fontSize: "0.78rem",
                fontWeight: 800,
              }}
            >
              {t("landing.platforms.soon")}
            </span>
          </div>
        </div>
      </div>

      {/* Soft peach wave transitioning from white Platform Bar into the 3-card benefits band */}
      <div style={{ lineHeight: 0, overflow: "hidden", background: "#ffffff", marginTop: -2, marginBottom: -2, position: "relative", zIndex: 1 }} aria-hidden="true">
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

      {/* ── 12. Alles für euren Familienalltag (8-card 2×4 feature grid) ── */}
      <section
        id="more-features"
        style={{
          padding: "4.5rem 1rem 5rem",
          background: C.bg,
          borderBottom: `1px solid ${C.border}`,
          scrollMarginTop: "4rem",
        }}
      >
        <div style={{ maxWidth: 1080, margin: "0 auto" }}>
          <div style={{ textAlign: "center", maxWidth: 660, margin: "0 auto 3rem" }}>
            <h2 className="lc2-display" style={{ fontSize: "clamp(1.9rem, 4vw, 2.85rem)", fontWeight: 800, color: C.fg, marginBottom: "0.65rem" }}>
              {copy.moreFeatures.title.replace(copy.moreFeatures.titleAccent, "")}
              <span style={{ color: "#FF6106" }}>{copy.moreFeatures.titleAccent}</span>
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.06rem", lineHeight: 1.6 }}>{copy.moreFeatures.subtitle}</p>
          </div>

          <div className="lc2-more-features-grid">
            {copy.moreFeatures.items.map((feat, idx) => {
              const meta = featureCardsMeta[idx % featureCardsMeta.length];
              const Icon = meta.icon;
              const accent = meta.accent;
              return (
                <div
                  key={feat.title}
                  className="lc2-feature-card"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "1.55rem 1.6rem",
                    borderRadius: 22,
                    background: "#ffffff",
                    border: `1px solid ${C.border}`,
                    boxShadow: "0 14px 32px -24px rgba(16, 34, 62, 0.16)",
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      background: `${accent}18`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon style={{ width: 22, height: 22, color: accent }} />
                  </div>
                  <div>
                    <h3 className="lc2-display" style={{ fontSize: "1.12rem", fontWeight: 800, color: C.fg, marginBottom: 6 }}>
                      {feat.title}
                    </h3>
                    <p style={{ fontSize: "0.94rem", color: C.fgMuted, lineHeight: 1.6, margin: 0 }}>{feat.desc}</p>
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
