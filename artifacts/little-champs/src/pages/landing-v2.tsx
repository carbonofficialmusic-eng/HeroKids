import { useEffect, useState } from "react";
import {
  Star,
  CheckCircle2,
  Shield,
  Heart,
  ArrowRight,
  Play,
  Gamepad2,
  Gift,
  Sparkles,
  Loader2,
  Smartphone,
  Monitor,
  Tablet,
  Tv,
  Check,
  Trophy,
  Users,
  Crown,
  Instagram,
  ExternalLink,
  Target,
  Vote,
  Compass,
  Coins,
  ClipboardCheck,
  Gem,
  Send,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { AuthPanel } from "@/components/AuthPanel";
import logoUrl from "@assets/littlechamps_logo_opt.webp";

const APP_STORE_URL = "https://apps.apple.com/de/app/little-champs-chore-rewards/id6778834955";

// ─── Design tokens — Warm Light Glass + Little Champs Cyan & Gold-Orange ─────
const C = {
  bg: "#fffcf5",
  bgCard: "#ffffff",
  bgSection: "#ffffff",
  bgSoftCyan: "#f1fbfe",
  border: "#ecd9c6",
  borderCyan: "rgba(13, 170, 229, 0.28)",
  fg: "#182436",
  fgMuted: "#526074",
  orange: "#ff5d00",
  orangeD: "#d24500",
  yellow: "#ffb905",
  cyan: "#0daae5",
  cyanDeep: "#0369a1",
  emerald: "#16a34a",
} as const;

const landingV2Styles = `
@keyframes hk2-float {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-10px); }
}
@keyframes hk2-float-slow {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-7px); }
}
.hk2-float { animation: hk2-float 6s ease-in-out infinite; }
.hk2-float-slow { animation: hk2-float-slow 7.5s ease-in-out infinite 0.8s; }
.hk2-display { font-family: 'Bricolage Grotesque', 'Nunito', sans-serif; letter-spacing: -0.02em; }
.hk2-fredoka { font-family: 'Fredoka', 'Nunito', sans-serif; }

.hk2-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 3rem;
  align-items: center;
  max-width: 1240px;
  margin: 0 auto;
}
.hk2-hero-copy { min-width: 0; text-align: center; }
.hk2-hero-subtitle { margin: 0 auto 2rem; }
.hk2-hero-actions, .hk2-hero-proof, .hk2-platforms { justify-content: center; }

.hk2-platforms { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 0.75rem; }
.hk2-platform {
  display: inline-flex; align-items: center; gap: 0.4rem;
  padding: 0.45rem 0.78rem;
  border: 1px solid #ecd9c6;
  border-radius: 0.8rem;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  color: #182436;
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.hk2-platform svg { width: 16px; height: 16px; flex-shrink: 0; color: #0daae5; }
.hk2-platform--link { cursor: pointer; }
.hk2-platform--link:hover {
  transform: translateY(-2px);
  border-color: rgba(13, 170, 229, 0.55);
  box-shadow: 0 8px 20px -10px rgba(13, 170, 229, 0.45);
}
.hk2-platform--soon {
  background: rgba(255, 243, 217, 0.88);
  border-color: rgba(255, 185, 5, 0.45);
}
.hk2-platform--soon svg { color: #d24500; }

.hk2-glass-pill {
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 34px -12px rgba(24, 36, 54, 0.24), 0 0 0 1px rgba(13, 170, 229, 0.18);
}

.hk2-glass-card {
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(236, 217, 198, 0.9);
  box-shadow: 0 14px 34px -20px rgba(24, 36, 54, 0.2);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}
.hk2-glass-card:hover {
  transform: translateY(-3px);
  border-color: rgba(13, 170, 229, 0.45);
  box-shadow: 0 20px 40px -20px rgba(13, 170, 229, 0.28);
}

.hk2-phone-frame {
  position: relative;
  width: 100%;
  max-width: 340px;
  margin: 0 auto;
  border-radius: 2.4rem;
  padding: 10px;
  background: linear-gradient(155deg, #273449 0%, #0f172a 100%);
  box-shadow: 0 28px 65px -20px rgba(15, 23, 42, 0.42), 0 0 0 1px rgba(255, 255, 255, 0.14) inset;
}
.hk2-phone-screen {
  position: relative;
  overflow: hidden;
  border-radius: 1.85rem;
  background: #e9f5fb;
  min-height: 540px;
  display: flex;
  flex-direction: column;
}
.hk2-phone-notch {
  width: 84px;
  height: 20px;
  border-radius: 999px;
  background: #0f172a;
  margin: 8px auto 6px;
  position: relative;
  z-index: 4;
}
.hk2-v2-card {
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 8px 20px -12px rgba(15, 23, 42, 0.24);
}
.hk2-v2-card-cyan {
  background: linear-gradient(155deg, rgba(224, 247, 254, 0.94) 0%, rgba(240, 250, 255, 0.9) 100%);
  border: 1.5px solid rgba(13, 170, 229, 0.45);
  box-shadow: 0 10px 22px -14px rgba(13, 170, 229, 0.45);
}
.hk2-v2-card-gold {
  background: linear-gradient(155deg, rgba(255, 247, 224, 0.95) 0%, rgba(255, 251, 238, 0.92) 100%);
  border: 1.5px solid rgba(245, 158, 11, 0.48);
  box-shadow: 0 10px 22px -14px rgba(245, 158, 11, 0.42);
}

.hk2-cta-pattern {
  background-image:
    radial-gradient(rgba(255, 255, 255, 0.16) 1.5px, transparent 1.5px),
    radial-gradient(rgba(255, 255, 255, 0.1) 1.5px, transparent 1.5px);
  background-size: 28px 28px;
  background-position: 0 0, 14px 14px;
}

.hk2-preview-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.5rem;
  align-items: center;
}

@media (min-width: 1024px) {
  .hk2-preview-grid {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    gap: 3.5rem;
  }
}

@media (min-width: 1440px) {
  .hk2-hero-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4rem; }
  .hk2-hero-copy { text-align: left; }
  .hk2-hero-subtitle { margin-left: 0; margin-right: 0; }
  .hk2-hero-actions, .hk2-hero-proof, .hk2-platforms { justify-content: flex-start; }
}

@media (max-width: 540px) {
  .hk2-nav-pricing { display: none !important; }
  .hk2-hero-badge-left { left: 2% !important; top: 4% !important; }
  .hk2-hero-badge-right { right: 2% !important; bottom: 4% !important; }
}
`;

export default function LandingV2() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [previewBoard, setPreviewBoard] = useState<"kid" | "parent">("kid");
  const isDe = (i18n.language || "de").toLowerCase().startsWith("de");

  const copy = isDe
    ? {
        proofLabel: "Gemeinsam gestaltet für Kinder & Eltern",
        appPreviewBadge: "Neu in Version 1.8 · Lichtdurchflutetes Glas-Design",
        appPreviewTitle: "So sieht Little Champs auf dem Handy aus",
        appPreviewSubtitle:
          "Aufgeräumt, hell und spielerisch: Kinder sehen sofort ihre Aufgaben, Punkte und Schatztruhe – Eltern behalten Genehmigungen und Familienziele mit einem Blick im Griff.",
        tabKid: "Kinder-Board",
        tabParent: "Eltern-Board",
        kidGreeting: "Hallo Mila!",
        parentGreeting: "Hallo Mama!",
        starsLabel: "Sterne",
        gamesLabel: "Spiele",
        pointsLabel: "Punkte",
        tasksCard: "Aufgaben",
        tasksSubKid: "3 offen heute",
        tasksSubParent: "+ Neue Aufgabe",
        rewardsCard: "Belohnungen",
        rewardsSubKid: "2 einlösbar!",
        rewardsSubParent: "+ Neu im Shop",
        treasureTitle: "Schatztruhe",
        treasureSub: "1 Gutschein bereit",
        approvalsTitle: "Genehmigungen",
        approvalsSub: "2 warten auf dich",
        goalsQuick: "Familienziele",
        sendPointsQuick: "Punkte senden",
        pinboardQuick: "Pinnwand",
        leaderboardQuick: "Bestenliste",
        bonusQuick: "Bonus",
        previewPointsKid: [
          "Sofort erkennbar, welche Aufgaben heute anstehen und wie viele Punkte winken",
          "Persönliche Sammel-Welten & transparente Charakter-Avatare im Glas-Look",
          "Ein Tap zur Schatztruhe, zum Belohnungs-Shop und zu den Familienzielen",
        ],
        previewPointsParent: [
          "Offene Genehmigungen direkt prominent auf der Startseite im Blick",
          "Aufgaben & Belohnungen mit einem Tippen anlegen oder Punkte verschenken",
          "Klar strukturiert auf Smartphone, iPad und im Browser – hell oder dunkel",
        ],
        highlightsBadge: "Mehr als eine Aufgabenliste",
        highlightsTitle: "Alles, was Familien wirklich zusammenbringt",
        highlightsSubtitle:
          "Vom gemeinsamen Wochenend-Ausflug bis zu sammelbaren Welten – Little Champs wächst mit eurem Alltag mit.",
        highlights: [
          {
            icon: Target,
            accent: C.cyan,
            title: "Gemeinsame Familienziele",
            desc: "Alle zahlen gemeinsam Punkte in ein großes Ziel ein – zum Beispiel für den nächsten Tierpark- oder Kino-Ausflug.",
          },
          {
            icon: Vote,
            accent: C.orange,
            title: "Familienabstimmungen",
            desc: "Was gibt es am Wochenende zu essen oder wohin geht der Ausflug? Alle stimmen mit – das Ergebnis bleibt 24 Stunden prominent sichtbar.",
          },
          {
            icon: Sparkles,
            accent: C.yellow,
            title: "Sammel-Welten, Skins & Minispiele",
            desc: "Versteckte Sterne entdecken, liebevoll illustrierte Themenwelten freischalten und zwischendurch kleine Minispiele spielen.",
          },
          {
            icon: Compass,
            accent: C.emerald,
            title: "Optionaler Fokus-Modus (FamilyPro)",
            desc: "Für Einrichtungen oder Familien, die es besonders ruhig mögen: jederzeit umschaltbar auf eine reduzierte, klare Oberfläche ohne Datenverlust.",
          },
        ],
      }
    : {
        proofLabel: "Crafted together for kids & parents",
        appPreviewBadge: "New in Version 1.8 · Bright Glass Design",
        appPreviewTitle: "See how Little Champs looks on your phone",
        appPreviewSubtitle:
          "Crisp, bright, and playful: kids immediately see their tasks, points, and treasure chest while parents stay on top of approvals and family goals at a glance.",
        tabKid: "Kid Board",
        tabParent: "Parent Board",
        kidGreeting: "Hi Mila!",
        parentGreeting: "Hi Mom!",
        starsLabel: "Stars",
        gamesLabel: "Games",
        pointsLabel: "Points",
        tasksCard: "Tasks",
        tasksSubKid: "3 open today",
        tasksSubParent: "+ New task",
        rewardsCard: "Rewards",
        rewardsSubKid: "2 ready!",
        rewardsSubParent: "+ Add reward",
        treasureTitle: "Treasure Chest",
        treasureSub: "1 reward ready",
        approvalsTitle: "Approvals",
        approvalsSub: "2 waiting for you",
        goalsQuick: "Family Goals",
        sendPointsQuick: "Send Points",
        pinboardQuick: "Pinboard",
        leaderboardQuick: "Leaderboard",
        bonusQuick: "Bonus",
        previewPointsKid: [
          "Instantly see today's tasks, progress, and how many points are waiting",
          "Personal collectible worlds & transparent hero avatars in a bright glass look",
          "One tap to the Treasure Chest, Reward Shop, and shared Family Goals",
        ],
        previewPointsParent: [
          "Pending approvals highlighted right at the top of the home screen",
          "Create tasks or rewards in one tap and send bonus points anytime",
          "Cleanly structured on iPhone, iPad, and Web – in light or dark mode",
        ],
        highlightsBadge: "More than a chore chart",
        highlightsTitle: "Everything that brings families together",
        highlightsSubtitle:
          "From saving up for a weekend trip to unlocking playful worlds – Little Champs grows with your daily rhythm.",
        highlights: [
          {
            icon: Target,
            accent: C.cyan,
            title: "Shared Family Goals",
            desc: "Everyone contributes points toward one big shared goal – like a zoo trip, movie night, or weekend adventure.",
          },
          {
            icon: Vote,
            accent: C.orange,
            title: "Family Polls",
            desc: "Decide dinner or weekend plans democratically – everyone votes, and winning results stay clearly highlighted.",
          },
          {
            icon: Sparkles,
            accent: C.yellow,
            title: "Collectible Worlds & Minigames",
            desc: "Find hidden stars, unlock illustrated worlds and character avatars, and enjoy 12 lighthearted minigames along the way.",
          },
          {
            icon: Compass,
            accent: C.emerald,
            title: "Optional Focus Mode (FamilyPro)",
            desc: "Need a calm, distraction-free layout for groups or organizations? Switch seamlessly anytime without losing data.",
          },
        ],
      };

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
          if (data.success)
            toast({
              title: t("pricing.subscriptionActivated") || "Subscription activated!",
              description: `${data.tier} tier activated for ${data.familyName}`,
            });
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

  const steps = [
    {
      icon: <Gamepad2 style={{ width: 28, height: 28, color: C.cyan }} />,
      glow: C.cyan,
      title: t("landing.features.step1Title"),
      desc: t("landing.features.step1Desc"),
    },
    {
      icon: <CheckCircle2 style={{ width: 28, height: 28, color: C.orange }} />,
      glow: C.orange,
      title: t("landing.features.step2Title"),
      desc: t("landing.features.step2Desc"),
    },
    {
      icon: <Gift style={{ width: 28, height: 28, color: C.yellow }} />,
      glow: C.yellow,
      title: t("landing.features.step3Title"),
      desc: t("landing.features.step3Desc"),
    },
  ];

  const testimonials = [
    {
      text: t("landing.testimonials.text1"),
      name: t("landing.testimonials.name1"),
      role: t("landing.testimonials.role1"),
      avatar: "/skins/minigames/bunny-girl.webp",
      bg: "#e0f7fe",
    },
    {
      text: t("landing.testimonials.text2"),
      name: t("landing.testimonials.name2"),
      role: t("landing.testimonials.role2"),
      avatar: "/skins/minigames/raccoon-girl.webp",
      bg: "#fff3d6",
    },
  ];

  const heroAvatars = [
    { src: "/skins/minigames/fox-girl.webp", bg: "#e0f7fe" },
    { src: "/skins/minigames/panda-girl.webp", bg: "#fff3d6" },
    { src: "/skins/minigames/bat-boy.webp", bg: "#ede9fe" },
    { src: "/skins/minigames/cat-girl.webp", bg: "#dcfce7" },
  ];

  const kidsFeatures = [
    t("landing.kids.feature1"),
    t("landing.kids.feature2"),
    t("landing.kids.feature3"),
  ];

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div style={{ background: C.bg, color: C.fg, fontFamily: "'Nunito', sans-serif", overflowX: "hidden" }}>
      <style>{landingV2Styles}</style>

      {/* Ambient cyan + warm gold/orange halos matching the Light Mode app */}
      <div
        style={{
          position: "fixed",
          top: "-18%",
          left: "-12%",
          width: "52%",
          height: "52%",
          background: `radial-gradient(circle, rgba(13, 170, 229, 0.16) 0%, transparent 70%)`,
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: "fixed",
          top: "12%",
          right: "-14%",
          width: "46%",
          height: "46%",
          background: `radial-gradient(circle, rgba(255, 185, 5, 0.2) 0%, transparent 70%)`,
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: "fixed",
          bottom: "-8%",
          left: "20%",
          width: "44%",
          height: "44%",
          background: `radial-gradient(circle, rgba(255, 93, 0, 0.12) 0%, transparent 70%)`,
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* ── Navigation ── */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "rgba(255, 252, 245, 0.84)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          borderBottom: `1px solid ${C.border}`,
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div
          style={{
            maxWidth: 1152,
            margin: "0 auto",
            padding: "0 1rem",
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img src={logoUrl} alt="Little Champs" style={{ width: 40, height: 40 }} data-testid="img-logo-v2" />
            <span className="hk2-display" style={{ fontWeight: 800, fontSize: "1.35rem", color: C.fg }}>
              Little Champs
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Button
              variant="ghost"
              size="sm"
              className="hk2-nav-pricing"
              style={{ color: C.fgMuted }}
              onClick={() => scrollTo("app-preview")}
            >
              App
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="hk2-nav-pricing"
              style={{ color: C.fgMuted }}
              onClick={() => scrollTo("pricing")}
            >
              {t("landing.nav.pricing") || "Pricing"}
            </Button>
            <Link href="/link-device">
              <Button variant="ghost" size="sm" style={{ color: C.fgMuted }}>
                <Smartphone className="h-4 w-4 mr-1" />
                {t("landing.nav.connectDevice")}
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ position: "relative", padding: "3.75rem 1rem 4.75rem", overflow: "hidden", zIndex: 1 }}>
        <div className="hk2-hero-grid" data-testid="landing-v2-hero-grid">
          {/* Left: copy */}
          <div className="hk2-hero-copy">
            <div
              className="hk2-glass-pill"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "7px 16px",
                borderRadius: 999,
                marginBottom: 26,
                color: C.cyanDeep,
                fontSize: "0.875rem",
                fontWeight: 700,
              }}
            >
              <Sparkles style={{ width: 15, height: 15, color: C.orange }} />
              {t("landing.hero.badge")}
            </div>

            <h1
              className="hk2-display"
              style={{
                fontSize: "clamp(2.7rem, 5.8vw, 4.6rem)",
                fontWeight: 800,
                lineHeight: 1.07,
                marginBottom: "1.4rem",
              }}
            >
              <span style={{ color: C.fg }}>{t("landing.hero.title1")}</span>
              <br />
              <span style={{ color: C.orange }}>{t("landing.hero.title2")}</span>
            </h1>

            <p
              style={{ fontSize: "1.1rem", color: C.fgMuted, maxWidth: 480, lineHeight: 1.7 }}
              className="hk2-hero-subtitle"
            >
              {t("landing.heroSubtitle")}
            </p>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }} className="hk2-hero-actions">
              <button
                onClick={() => scrollTo("auth-panel")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "0 2rem",
                  height: 52,
                  borderRadius: 999,
                  background: `linear-gradient(135deg, ${C.orange} 0%, #ff7b1c 100%)`,
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "1rem",
                  border: "none",
                  cursor: "pointer",
                  boxShadow: "0 10px 26px -8px rgba(255, 93, 0, 0.55)",
                }}
              >
                {t("landing.hero.ctaPrimary")} <ArrowRight style={{ width: 18, height: 18 }} />
              </button>
              <button
                onClick={() => scrollTo("app-preview")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "0 1.5rem",
                  height: 52,
                  borderRadius: 999,
                  background: "rgba(255, 255, 255, 0.85)",
                  backdropFilter: "blur(10px)",
                  color: C.fg,
                  fontWeight: 700,
                  fontSize: "1rem",
                  border: `1.5px solid ${C.borderCyan}`,
                  cursor: "pointer",
                }}
              >
                <Play style={{ width: 14, height: 14, fill: C.cyan, color: C.cyan }} />{" "}
                {t("landing.hero.ctaSecondary")}
              </button>
            </div>

            {/* Platform chips — iOS & iPad link directly to the App Store */}
            <div style={{ marginTop: "1.75rem", color: C.fgMuted }} data-testid="landing-v2-platforms">
              <p style={{ fontSize: ".85rem", fontWeight: 700 }}>{t("landing.platforms.title")}</p>
              <div className="hk2-platforms">
                <button
                  type="button"
                  onClick={() => scrollTo("auth-panel")}
                  className="hk2-platform hk2-platform--link"
                >
                  <Monitor aria-hidden="true" />
                  {t("landing.platforms.web")}
                </button>
                <a
                  href={APP_STORE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hk2-platform hk2-platform--link"
                >
                  <Smartphone aria-hidden="true" />
                  {t("landing.platforms.ios", { defaultValue: "iOS App" })}
                  <ExternalLink style={{ width: 12, height: 12, opacity: 0.55 }} aria-hidden="true" />
                </a>
                <a
                  href={APP_STORE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hk2-platform hk2-platform--link"
                >
                  <Tablet aria-hidden="true" />
                  {t("landing.platforms.ipad", { defaultValue: "iPad App" })}
                  <ExternalLink style={{ width: 12, height: 12, opacity: 0.55 }} aria-hidden="true" />
                </a>
                <span className="hk2-platform hk2-platform--soon">
                  <Tv aria-hidden="true" />
                  {t("landing.platforms.tv", { defaultValue: "LG TV App" })} · {t("landing.platforms.soon")}
                </span>
              </div>
            </div>

            {/* Local Little Champs hero avatars + clear label */}
            <div
              style={{
                marginTop: "1.6rem",
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontSize: "0.875rem",
                color: C.fgMuted,
                fontWeight: 700,
              }}
              className="hk2-hero-proof"
            >
              <div style={{ display: "flex" }}>
                {heroAvatars.map((av, i) => (
                  <div
                    key={av.src}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      border: `2px solid ${C.bg}`,
                      background: av.bg,
                      marginLeft: i > 0 ? -9 : 0,
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 4px 10px -4px rgba(24,36,54,0.22)",
                    }}
                  >
                    <img
                      src={av.src}
                      alt=""
                      style={{ width: "92%", height: "92%", objectFit: "contain" }}
                    />
                  </div>
                ))}
              </div>
              <span>{copy.proofLabel}</span>
            </div>
          </div>

          {/* Right: floating illustration with bright frosted glass pills */}
          <div className="hk2-float" style={{ position: "relative", display: "flex", justifyContent: "center" }}>
            <div
              style={{
                position: "absolute",
                inset: "8%",
                background: `radial-gradient(circle, rgba(13, 170, 229, 0.24) 0%, rgba(255, 185, 5, 0.18) 55%, transparent 75%)`,
                borderRadius: "2.25rem",
                filter: "blur(32px)",
              }}
            />
            <div style={{ position: "relative", width: "100%", maxWidth: 500 }}>
              <img
                src="/images/herokids-hero.png"
                alt={t("landing.hero.title1")}
                style={{
                  width: "100%",
                  borderRadius: "1.65rem",
                  display: "block",
                  border: "3px solid rgba(255, 255, 255, 0.9)",
                  boxShadow: "0 26px 60px -18px rgba(24, 36, 54, 0.34)",
                }}
              />

              {/* Bright Light-Glass Badge: Completed task */}
              <div
                className="hk2-float-slow hk2-glass-pill hk2-hero-badge-left"
                style={{
                  position: "absolute",
                  top: "9%",
                  left: "-7%",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 16px",
                  borderRadius: 999,
                  whiteSpace: "nowrap",
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #22c55e, #16a34a)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    boxShadow: "0 4px 12px -2px rgba(34, 197, 94, 0.55)",
                  }}
                >
                  <CheckCircle2 style={{ width: 18, height: 18, color: "#fff" }} />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "0.66rem",
                      fontWeight: 800,
                      color: C.emerald,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {t("landing.hero.done")}
                  </div>
                  <div style={{ fontSize: "0.88rem", fontWeight: 800, color: C.fg }}>
                    {t("landing.hero.roomCleaned")}
                  </div>
                </div>
              </div>

              {/* Bright Light-Glass Badge: Points earned */}
              <div
                className="hk2-glass-pill hk2-hero-badge-right"
                style={{
                  position: "absolute",
                  bottom: "9%",
                  right: "-5%",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 16px",
                  borderRadius: 999,
                  whiteSpace: "nowrap",
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: `linear-gradient(135deg, ${C.yellow}, #f59e0b)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    boxShadow: "0 4px 12px -2px rgba(245, 158, 11, 0.55)",
                  }}
                >
                  <Star style={{ width: 20, height: 20, color: "#fff", fill: "#fff" }} />
                </div>
                <div>
                  <div className="hk2-fredoka" style={{ fontSize: "1.15rem", fontWeight: 800, color: C.fg, lineHeight: 1.05 }}>
                    +50
                  </div>
                  <div
                    style={{
                      fontSize: "0.64rem",
                      fontWeight: 800,
                      color: C.cyanDeep,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {t("landing.hero.pointsEarned")}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Auth Panel ── */}
      <section id="auth-panel" style={{ padding: "1.5rem 1rem 4.75rem", zIndex: 1, position: "relative", scrollMarginTop: "4.5rem" }}>
        <div style={{ maxWidth: 480, margin: "0 auto" }}>
          <AuthPanel />
        </div>
      </section>

      {/* ── How it Works ── */}
      <section
        id="how-it-works"
        style={{
          padding: "5rem 1rem",
          background: `linear-gradient(180deg, ${C.bgSection} 0%, ${C.bgSoftCyan} 100%)`,
          position: "relative",
          zIndex: 1,
          scrollMarginTop: "4rem",
        }}
      >
        <div style={{ maxWidth: 1152, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3.25rem" }}>
            <h2 className="hk2-display" style={{ fontSize: "clamp(1.85rem, 4vw, 2.75rem)", fontWeight: 800, marginBottom: "0.75rem" }}>
              {t("landing.howItWorks")}
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.1rem" }}>{t("landing.features.subtitle")}</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1.5rem" }}>
            {steps.map((step, i) => (
              <div key={i} className="hk2-glass-card" style={{ borderRadius: 22, padding: "2rem" }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    background: `${step.glow}1e`,
                    border: `1px solid ${step.glow}40`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "1.25rem",
                  }}
                >
                  {step.icon}
                </div>
                <h3 className="hk2-display" style={{ fontWeight: 800, fontSize: "1.2rem", marginBottom: "0.5rem" }}>
                  {step.title}
                </h3>
                <p style={{ color: C.fgMuted, lineHeight: 1.65 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── NEW: Live V2 Smartphone Preview (Kid & Parent Board Switcher) ── */}
      <section
        id="app-preview"
        style={{
          padding: "5.25rem 1rem",
          background: `linear-gradient(180deg, ${C.bgSoftCyan} 0%, ${C.bg} 100%)`,
          position: "relative",
          zIndex: 1,
          scrollMarginTop: "4rem",
        }}
      >
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <div className="hk2-preview-grid">
            {/* Left: Interactive V2 Phone Mockup */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <div className="hk2-phone-frame" data-testid="landing-v2-phone-preview">
                <div className="hk2-phone-screen">
                  {/* Soft bright skin world background */}
                  <img
                    src="/skins/minigames/world-backdrop.webp"
                    alt=""
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      opacity: 0.42,
                      pointerEvents: "none",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(180deg, rgba(240, 250, 255, 0.55) 0%, rgba(255, 252, 245, 0.72) 55%, rgba(240, 250, 255, 0.88) 100%)",
                      pointerEvents: "none",
                    }}
                  />

                  <div className="hk2-phone-notch" />

                  <div
                    style={{
                      position: "relative",
                      zIndex: 2,
                      padding: "6px 14px 18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {/* Hero Character + Greeting */}
                    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "2px 4px" }}>
                      <div
                        style={{
                          width: 68,
                          height: 68,
                          borderRadius: 20,
                          background: "rgba(255, 255, 255, 0.78)",
                          border: "1.5px solid rgba(255, 255, 255, 0.95)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          boxShadow: "0 8px 18px -8px rgba(13, 170, 229, 0.35)",
                        }}
                      >
                        <img
                          src={
                            previewBoard === "kid"
                              ? "/skins/minigames/fox-girl.webp"
                              : "/skins/minigames/panda-girl.webp"
                          }
                          alt=""
                          style={{ width: 60, height: 60, objectFit: "contain" }}
                        />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="hk2-fredoka" style={{ fontSize: "1.35rem", fontWeight: 700, color: C.fg, lineHeight: 1.1 }}>
                          {previewBoard === "kid" ? copy.kidGreeting : copy.parentGreeting}
                        </div>
                        <div
                          style={{
                            marginTop: 4,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "2px 10px",
                            borderRadius: 999,
                            background: "rgba(13, 170, 229, 0.14)",
                            color: C.cyanDeep,
                            fontSize: "0.7rem",
                            fontWeight: 800,
                          }}
                        >
                          <Sparkles style={{ width: 11, height: 11 }} />
                          Little Champs V2
                        </div>
                      </div>
                    </div>

                    {/* 3-column V2 glass stat bar */}
                    <div
                      className="hk2-v2-card"
                      style={{
                        borderRadius: 16,
                        padding: "9px 10px",
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: 6,
                        textAlign: "center",
                      }}
                    >
                      <div>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, fontSize: "0.82rem", color: C.fg }}>
                          <Star style={{ width: 13, height: 13, color: C.yellow, fill: C.yellow }} /> 14/48
                        </div>
                        <div style={{ fontSize: "0.62rem", fontWeight: 700, color: C.fgMuted }}>{copy.starsLabel}</div>
                      </div>
                      <div style={{ borderLeft: "1px solid rgba(24,36,54,0.08)", borderRight: "1px solid rgba(24,36,54,0.08)" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, fontSize: "0.82rem", color: C.fg }}>
                          <Gamepad2 style={{ width: 13, height: 13, color: C.cyan }} /> 4/12
                        </div>
                        <div style={{ fontSize: "0.62rem", fontWeight: 700, color: C.fgMuted }}>{copy.gamesLabel}</div>
                      </div>
                      <div>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, fontSize: "0.82rem", color: C.fg }}>
                          <Coins style={{ width: 13, height: 13, color: C.orange }} /> {previewBoard === "kid" ? "240" : "580"}
                        </div>
                        <div style={{ fontSize: "0.62rem", fontWeight: 700, color: C.fgMuted }}>{copy.pointsLabel}</div>
                      </div>
                    </div>

                    {/* 2 Hero V2 Cards: Tasks (Cyan) + Rewards (Gold) */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
                      <div className="hk2-v2-card-cyan" style={{ borderRadius: 18, padding: "13px 10px", textAlign: "center" }}>
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            margin: "0 auto 7px",
                            borderRadius: 13,
                            background: "rgba(13, 170, 229, 0.16)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <CheckCircle2 style={{ width: 20, height: 20, color: C.cyanDeep }} />
                        </div>
                        <div className="hk2-fredoka" style={{ fontSize: "0.95rem", fontWeight: 700, color: C.fg }}>
                          {copy.tasksCard}
                        </div>
                        <div
                          style={{
                            marginTop: 5,
                            display: "inline-block",
                            padding: "2px 9px",
                            borderRadius: 999,
                            background: "rgba(13, 170, 229, 0.18)",
                            color: C.cyanDeep,
                            fontSize: "0.65rem",
                            fontWeight: 800,
                          }}
                        >
                          {previewBoard === "kid" ? copy.tasksSubKid : copy.tasksSubParent}
                        </div>
                      </div>

                      <div className="hk2-v2-card-gold" style={{ borderRadius: 18, padding: "13px 10px", textAlign: "center" }}>
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            margin: "0 auto 7px",
                            borderRadius: 13,
                            background: "rgba(245, 158, 11, 0.18)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Gift style={{ width: 20, height: 20, color: C.orangeD }} />
                        </div>
                        <div className="hk2-fredoka" style={{ fontSize: "0.95rem", fontWeight: 700, color: C.fg }}>
                          {copy.rewardsCard}
                        </div>
                        <div
                          style={{
                            marginTop: 5,
                            display: "inline-block",
                            padding: "2px 9px",
                            borderRadius: 999,
                            background: "rgba(245, 158, 11, 0.2)",
                            color: C.orangeD,
                            fontSize: "0.65rem",
                            fontWeight: 800,
                          }}
                        >
                          {previewBoard === "kid" ? copy.rewardsSubKid : copy.rewardsSubParent}
                        </div>
                      </div>
                    </div>

                    {/* Wide Accent Bar: Treasure Chest (Kid) or Approvals (Parent) */}
                    <div
                      className="hk2-v2-card"
                      style={{
                        borderRadius: 16,
                        padding: "11px 13px",
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        borderColor: previewBoard === "kid" ? "rgba(245, 158, 11, 0.45)" : "rgba(255, 93, 0, 0.4)",
                      }}
                    >
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 12,
                          background: previewBoard === "kid" ? "rgba(245, 158, 11, 0.18)" : "rgba(255, 93, 0, 0.14)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {previewBoard === "kid" ? (
                          <Gem style={{ width: 18, height: 18, color: C.orangeD }} />
                        ) : (
                          <ClipboardCheck style={{ width: 18, height: 18, color: C.orange }} />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: "0.84rem", fontWeight: 800, color: C.fg }}>
                          {previewBoard === "kid" ? copy.treasureTitle : copy.approvalsTitle}
                        </div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 600, color: C.fgMuted }}>
                          {previewBoard === "kid" ? copy.treasureSub : copy.approvalsSub}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: previewBoard === "kid" ? C.emerald : C.orange,
                          color: "#fff",
                          fontSize: "0.7rem",
                          fontWeight: 800,
                        }}
                      >
                        {previewBoard === "kid" ? "1" : "2"}
                      </span>
                    </div>

                    {/* Quick Row */}
                    <div style={{ display: "grid", gridTemplateColumns: previewBoard === "parent" ? "1fr 1fr" : "1fr", gap: 8 }}>
                      {previewBoard === "parent" && (
                        <div
                          className="hk2-v2-card"
                          style={{
                            borderRadius: 14,
                            padding: "9px 10px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                            fontSize: "0.74rem",
                            fontWeight: 800,
                            color: C.orangeD,
                          }}
                        >
                          <Send style={{ width: 13, height: 13 }} /> {copy.sendPointsQuick}
                        </div>
                      )}
                      <div
                        className="hk2-v2-card"
                        style={{
                          borderRadius: 14,
                          padding: "9px 10px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          fontSize: "0.74rem",
                          fontWeight: 800,
                          color: C.cyanDeep,
                        }}
                      >
                        <Target style={{ width: 14, height: 14 }} /> {copy.goalsQuick}
                      </div>
                    </div>

                    {/* Bottom 3 pills */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 7 }}>
                      {[copy.pinboardQuick, copy.leaderboardQuick, copy.bonusQuick].map((label) => (
                        <div
                          key={label}
                          className="hk2-v2-card"
                          style={{
                            borderRadius: 13,
                            padding: "8px 4px",
                            textAlign: "center",
                            fontSize: "0.68rem",
                            fontWeight: 800,
                            color: C.fg,
                          }}
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Copy + Board Switcher */}
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 14px",
                  borderRadius: 999,
                  background: "rgba(13, 170, 229, 0.12)",
                  border: `1px solid ${C.borderCyan}`,
                  color: C.cyanDeep,
                  fontSize: "0.82rem",
                  fontWeight: 800,
                  marginBottom: 18,
                }}
              >
                <Smartphone style={{ width: 14, height: 14 }} />
                {copy.appPreviewBadge}
              </div>

              <h2
                className="hk2-display"
                style={{
                  fontSize: "clamp(1.85rem, 3.8vw, 2.75rem)",
                  fontWeight: 800,
                  lineHeight: 1.15,
                  marginBottom: "1rem",
                }}
              >
                {copy.appPreviewTitle}
              </h2>

              <p style={{ color: C.fgMuted, fontSize: "1.08rem", lineHeight: 1.7, marginBottom: "1.75rem" }}>
                {copy.appPreviewSubtitle}
              </p>

              {/* Interactive Kid / Parent toggle */}
              <div
                style={{
                  display: "inline-flex",
                  padding: 4,
                  borderRadius: 999,
                  background: "rgba(24, 36, 54, 0.06)",
                  border: `1px solid ${C.border}`,
                  marginBottom: "1.75rem",
                  gap: 4,
                }}
                role="tablist"
                aria-label="Board preview switcher"
              >
                {(["kid", "parent"] as const).map((tab) => {
                  const active = previewBoard === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewBoard(tab)}
                      style={{
                        padding: "9px 20px",
                        borderRadius: 999,
                        border: "none",
                        cursor: "pointer",
                        fontWeight: 800,
                        fontSize: "0.9rem",
                        transition: "all 0.18s ease",
                        background: active ? C.bgCard : "transparent",
                        color: active ? (tab === "kid" ? C.cyanDeep : C.orangeD) : C.fgMuted,
                        boxShadow: active ? "0 4px 14px -4px rgba(24, 36, 54, 0.22)" : "none",
                      }}
                    >
                      {tab === "kid" ? copy.tabKid : copy.tabParent}
                    </button>
                  );
                })}
              </div>

              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 13 }}>
                {(previewBoard === "kid" ? copy.previewPointsKid : copy.previewPointsParent).map((point) => (
                  <li key={point} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: "1rem", fontWeight: 700, color: C.fg }}>
                    <CheckCircle2
                      style={{
                        width: 21,
                        height: 21,
                        color: previewBoard === "kid" ? C.cyan : C.orange,
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    />
                    <span style={{ lineHeight: 1.5 }}>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── Kids Feature ── */}
      <section style={{ padding: "4.75rem 1rem", position: "relative", zIndex: 1 }}>
        <div
          style={{
            maxWidth: 1152,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "4rem",
            alignItems: "center",
          }}
        >
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", inset: 0, background: `${C.yellow}18`, borderRadius: "3rem", transform: "rotate(-2deg)" }} />
            <img
              src="/images/herokids-rewards.png"
              alt={t("landing.kids.title")}
              className="hk2-float-slow"
              style={{
                position: "relative",
                width: "100%",
                borderRadius: "1.75rem",
                border: `2px solid ${C.border}`,
                boxShadow: "0 24px 60px -18px rgba(255, 185, 5, 0.32)",
              }}
            />
          </div>
          <div>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: `${C.yellow}24`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "1.25rem",
              }}
            >
              <Star style={{ width: 28, height: 28, color: C.yellow, fill: C.yellow }} />
            </div>
            <h2 className="hk2-display" style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.5rem)", fontWeight: 800, marginBottom: "1rem", lineHeight: 1.2 }}>
              {t("landing.kids.title")}
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.1rem", marginBottom: "1.5rem", lineHeight: 1.65 }}>
              {t("landing.kids.desc")}
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
              {kidsFeatures.map((item, i) => (
                <li key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: "1.05rem" }}>
                  <CheckCircle2 style={{ width: 22, height: 22, color: C.orange, flexShrink: 0 }} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Parents Feature ── */}
      <section
        style={{
          margin: "0 1rem 3.5rem",
          borderRadius: "2rem",
          padding: "4rem 2rem",
          position: "relative",
          overflow: "hidden",
          background: `linear-gradient(135deg, ${C.bgCard} 0%, #eef9fe 52%, #ffeed9 100%)`,
          border: `1px solid ${C.border}`,
          zIndex: 1,
        }}
      >
        <div
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "4rem",
            alignItems: "center",
            position: "relative",
          }}
        >
          <div>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: "rgba(13, 170, 229, 0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "1.25rem",
              }}
            >
              <Shield style={{ width: 28, height: 28, color: C.cyanDeep }} />
            </div>
            <h2 className="hk2-display" style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.5rem)", fontWeight: 800, marginBottom: "1rem", lineHeight: 1.2 }}>
              {t("landing.parents.title")}
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.1rem", marginBottom: "1.75rem", lineHeight: 1.65 }}>
              {t("landing.parents.desc")}
            </p>
            <button
              onClick={() => scrollTo("auth-panel")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "0 1.75rem",
                height: 48,
                borderRadius: 999,
                background: C.bgCard,
                color: C.fg,
                fontWeight: 700,
                border: `1.5px solid ${C.borderCyan}`,
                cursor: "pointer",
                fontSize: "1rem",
              }}
            >
              {t("landing.parents.cta")} <ArrowRight style={{ width: 16, height: 16 }} />
            </button>
          </div>
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", inset: 0, background: `${C.cyan}12`, borderRadius: "2.5rem", transform: "rotate(2deg)" }} />
            <img
              src="/images/herokids-mascot.png"
              alt={t("landing.parents.title")}
              className="hk2-float"
              style={{
                position: "relative",
                width: "100%",
                borderRadius: "1.75rem",
                border: "2px solid rgba(255, 255, 255, 0.85)",
                boxShadow: "0 28px 70px -24px rgba(13, 170, 229, 0.3)",
              }}
            />
          </div>
        </div>
      </section>

      {/* ── NEW: Feature Highlights Bento Grid ── */}
      <section style={{ padding: "4.5rem 1rem", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1152, margin: "0 auto" }}>
          <div style={{ textAlign: "center", maxWidth: 680, margin: "0 auto 3rem" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "5px 14px",
                borderRadius: 999,
                background: "rgba(255, 93, 0, 0.1)",
                color: C.orangeD,
                fontSize: "0.8rem",
                fontWeight: 800,
                marginBottom: 14,
              }}
            >
              <Sparkles style={{ width: 13, height: 13 }} />
              {copy.highlightsBadge}
            </div>
            <h2 className="hk2-display" style={{ fontSize: "clamp(1.8rem, 3.8vw, 2.65rem)", fontWeight: 800, marginBottom: "0.75rem" }}>
              {copy.highlightsTitle}
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.06rem", lineHeight: 1.65 }}>{copy.highlightsSubtitle}</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.35rem" }}>
            {copy.highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="hk2-glass-card" style={{ borderRadius: 22, padding: "1.75rem" }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: `${item.accent}1c`,
                      border: `1px solid ${item.accent}42`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: "1rem",
                    }}
                  >
                    <Icon style={{ width: 24, height: 24, color: item.accent }} />
                  </div>
                  <h3 className="hk2-display" style={{ fontWeight: 800, fontSize: "1.12rem", marginBottom: "0.45rem" }}>
                    {item.title}
                  </h3>
                  <p style={{ color: C.fgMuted, fontSize: "0.95rem", lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Testimonials (with local Little Champs avatars) ── */}
      <section style={{ padding: "4.5rem 1rem", position: "relative", zIndex: 1 }}>
        <div style={{ maxWidth: 1152, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <Heart style={{ width: 42, height: 42, color: C.orange, fill: C.orange, margin: "0 auto 1rem" }} />
            <h2 className="hk2-display" style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.5rem)", fontWeight: 800 }}>
              {t("landing.whyFamiliesLove")}
            </h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem" }}>
            {testimonials.map((item, i) => (
              <div key={i} className="hk2-glass-card" style={{ borderRadius: 22, padding: "2rem" }}>
                <div style={{ display: "flex", marginBottom: "1rem", gap: 2 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} style={{ width: 18, height: 18, color: C.yellow, fill: C.yellow }} />
                  ))}
                </div>
                <p style={{ color: C.fg, fontSize: "1.05rem", fontStyle: "italic", lineHeight: 1.65, marginBottom: "1.25rem" }}>
                  {item.text}
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      overflow: "hidden",
                      background: item.bg,
                      border: `1.5px solid ${C.border}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <img src={item.avatar} alt={item.name} style={{ width: "90%", height: "90%", objectFit: "contain" }} />
                  </div>
                  <div>
                    <p style={{ fontWeight: 800, fontSize: "0.95rem" }}>{item.name}</p>
                    <p style={{ color: C.fgMuted, fontSize: "0.85rem" }}>{item.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section
        id="pricing"
        style={{
          padding: "5rem 1rem",
          background: `linear-gradient(180deg, ${C.bgSection} 0%, ${C.bgSoftCyan} 100%)`,
          position: "relative",
          zIndex: 1,
          scrollMarginTop: "4rem",
        }}
      >
        <div style={{ maxWidth: 1152, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <h2 className="hk2-display" style={{ fontSize: "clamp(1.8rem, 4vw, 2.75rem)", fontWeight: 800, marginBottom: "0.75rem" }}>
              {t("pricing.title")}
            </h2>
            <p style={{ color: C.fgMuted, fontSize: "1.1rem", maxWidth: 480, margin: "0 auto" }}>{t("pricing.subtitle")}</p>
          </div>

          {/* Billing toggle */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, marginBottom: 40 }}>
            <div style={{ display: "flex", alignItems: "center", background: "rgba(24,36,54,0.06)", borderRadius: 999, padding: 4, gap: 4 }}>
              {(["monthly", "yearly"] as const).map((cycle) => (
                <button
                  key={cycle}
                  onClick={() => setBillingCycle(cycle)}
                  style={{
                    padding: "8px 20px",
                    borderRadius: 999,
                    fontSize: "0.875rem",
                    fontWeight: 700,
                    border: "none",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    background: billingCycle === cycle ? C.bgCard : "transparent",
                    color: billingCycle === cycle ? C.fg : C.fgMuted,
                    boxShadow: billingCycle === cycle ? "0 2px 8px rgba(0,0,0,0.12)" : "none",
                  }}
                >
                  {cycle === "monthly" ? t("pricing.billingMonthly") : t("pricing.billingYearly")}
                </button>
              ))}
            </div>
            {billingCycle === "monthly" ? (
              <button
                onClick={() => setBillingCycle("yearly")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 20px",
                  borderRadius: 999,
                  fontSize: "0.875rem",
                  fontWeight: 700,
                  color: "#fff",
                  border: "none",
                  cursor: "pointer",
                  background: `linear-gradient(135deg, ${C.orange}, ${C.yellow})`,
                  boxShadow: "0 4px 16px -4px rgba(255, 93, 0, 0.45)",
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
                cta: t("landing.hero.ctaPrimary"),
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
                  background: "rgba(255, 255, 255, 0.92)",
                  backdropFilter: "blur(12px)",
                  border: tier.popular ? `2px solid ${C.orange}` : `1px solid ${C.border}`,
                  borderRadius: 22,
                  padding: "2rem",
                  display: "flex",
                  flexDirection: "column",
                  boxShadow: tier.popular
                    ? "0 14px 36px -12px rgba(255, 93, 0, 0.34)"
                    : "0 8px 24px -14px rgba(24, 36, 54, 0.14)",
                }}
              >
                {tier.popular && (
                  <div
                    style={{
                      position: "absolute",
                      top: -14,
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
                    <div className="hk2-display" style={{ fontWeight: 800, fontSize: "1.15rem" }}>
                      {tier.name}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: C.fgMuted }}>{tier.description}</div>
                  </div>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                    <span className="hk2-display" style={{ fontSize: "2.5rem", fontWeight: 800 }}>
                      {tier.price}
                    </span>
                    <span style={{ color: C.fgMuted, fontSize: "0.875rem" }}>/{tier.period}</span>
                  </div>
                  <div style={{ fontSize: "0.85rem", color: C.fgMuted, marginTop: 2 }}>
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
                    boxShadow: tier.popular ? "0 8px 22px -8px rgba(255, 93, 0, 0.55)" : "none",
                  }}
                >
                  {tier.id === "free" ? t("landing.hero.ctaPrimary") : tier.cta}
                </button>
              </div>
            ))}
          </div>

          <p style={{ textAlign: "center", marginTop: "2.5rem", fontSize: "0.85rem", color: C.fgMuted }}>
            {billingCycle === "yearly" ? t("pricing.paymentInfoYearly") : t("pricing.paymentInfo")}
          </p>
        </div>
      </section>

      {/* ── Final CTA (Pure CSS pattern, zero external image URLs) ── */}
      <section
        style={{
          margin: "2rem 1rem 3rem",
          borderRadius: "2.25rem",
          padding: "5rem 2rem",
          textAlign: "center",
          background: `linear-gradient(135deg, ${C.orangeD} 0%, ${C.orange} 52%, ${C.yellow} 100%)`,
          position: "relative",
          overflow: "hidden",
          zIndex: 1,
        }}
      >
        <div className="hk2-cta-pattern" style={{ position: "absolute", inset: 0, borderRadius: "2.25rem", pointerEvents: "none" }} />
        <div style={{ position: "relative", maxWidth: 680, margin: "0 auto" }}>
          <h2 className="hk2-display" style={{ fontSize: "clamp(2rem, 5vw, 3.25rem)", fontWeight: 800, color: "#fff", marginBottom: "1rem", lineHeight: 1.15 }}>
            {t("landing.readyToMakeFun")}
          </h2>
          <p style={{ color: "rgba(255,255,255,0.88)", fontSize: "1.15rem", marginBottom: "2rem" }}>
            {t("landing.joinThousands")}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.75rem" }}>
            <button
              onClick={() => scrollTo("auth-panel")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "0 2.5rem",
                height: 56,
                borderRadius: 999,
                background: C.bg,
                color: C.fg,
                fontWeight: 800,
                fontSize: "1.1rem",
                border: "none",
                cursor: "pointer",
                boxShadow: "0 12px 32px -8px rgba(0,0,0,0.4)",
              }}
            >
              {t("landing.cta.button")}
            </button>
            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "0 1.5rem",
                height: 56,
                borderRadius: 999,
                background: "rgba(24, 36, 54, 0.92)",
                color: "#fff",
                fontWeight: 800,
                fontSize: "1rem",
                textDecoration: "none",
                boxShadow: "0 12px 32px -8px rgba(0,0,0,0.38)",
              }}
            >
              <Smartphone style={{ width: 20, height: 20 }} />
              {t("landing.footer.appStore")}
              <ExternalLink style={{ width: 16, height: 16, opacity: 0.7 }} />
            </a>
          </div>
          <p style={{ color: "rgba(255,255,255,0.7)", marginTop: "0.85rem", fontSize: "0.875rem" }}>
            {t("landing.cta.noCreditCard")}
          </p>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ borderTop: `1px solid ${C.border}`, padding: "2.5rem 1rem", zIndex: 1, position: "relative" }}>
        <div
          style={{
            maxWidth: 1152,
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
            <span className="hk2-display" style={{ fontWeight: 700, color: C.fg }}>
              Little Champs
            </span>
          </div>
          <p>
            © {new Date().getFullYear()} Little Champs {t("landing.footer.rights")}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "1rem 1.5rem" }}>
            <button
              onClick={() => scrollTo("pricing")}
              style={{ background: "none", border: "none", color: C.fgMuted, cursor: "pointer", fontSize: "0.875rem", padding: 0 }}
            >
              {t("landing.nav.pricing") || "Pricing"}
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
