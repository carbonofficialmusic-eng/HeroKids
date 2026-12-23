import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import "@/styles/subpages-warm-light.css";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { APP_LOGO_URL as logoUrl } from "@/lib/brand-assets";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useTranslation } from "react-i18next";
import { isNativeAndroid, isNativePlatform } from "@/lib/platform";
import { useAndroidNavigation } from "@/hooks/useAndroidNavigation";
import { apiRequest } from "@/lib/queryClient";
import { getBackgroundUrl } from "@/lib/skins";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { BackgroundLayerContext } from "@/components/background-layer";
import Dashboard from "@/pages/dashboard";
import AutoRedirect from "@/pages/auto-redirect";
import NativeLoginScreen from "@/pages/native-login";
import { AppLoadingScreen } from "@/components/app-loading-screen";
import { LegacyFinaleHost } from "@/components/legacy-finale/legacy-finale-host";
import { LegacyFinaleProvider } from "@/hooks/useLegacyFinale";
import { FokusProvider, useFokus } from "@/hooks/use-fokus";
import { AdaptiveGlassProvider } from "@/hooks/use-adaptive-glass";
import { IosUpdateGate } from "@/components/ios-update-gate";
import { FokusCollectionGuard } from "@/components/fokus/fokus-route-guard";
import { FokusRoute } from "@/components/fokus/fokus-route";
import { FokusRankingPage } from "@/components/fokus/fokus-ranking-page";
import { FokusCareTasks } from "@/components/fokus/fokus-care-tasks";
import { FokusCareOverview } from "@/components/fokus/fokus-care-overview";
import { FokusPollsPage } from "@/components/fokus/fokus-polls-page";

// Keep the parent dashboard, native login, and initial redirect in the bundled app entry.
// Only secondary routes load on demand; the first dashboard or iOS login must not suspend.
const NotFound = lazy(() => import("@/pages/not-found"));
const Landing = lazy(() => import("@/pages/landing-v2"));
const LandingV2 = Landing;
const KidDashboard = lazy(() => import("@/pages/kid-dashboard"));
const KidDashboardOld = lazy(() => import("@/pages/kid-dashboard-old"));
const Pricing = lazy(() => import("@/pages/pricing"));
const Analytics = lazy(() => import("@/pages/analytics"));
const Chat = lazy(() => import("@/pages/chat"));
const Approvals = lazy(() => import("@/pages/approvals"));
const RewardsBoard = lazy(() => import("@/pages/rewards-board"));
const Settings = lazy(() => import("@/pages/settings"));
const SkinsGallery = lazy(() => import("@/pages/skins-gallery"));
const Achievements = lazy(() => import("@/pages/achievements"));
const FamilyGoals = lazy(() => import("@/pages/family-goals"));
const MyRewards = lazy(() => import("@/pages/my-rewards"));
const ActiveRewards = lazy(() => import("@/pages/active-rewards"));
const MyAchievements = lazy(() => import("@/pages/my-achievements"));
const LinkDevice = lazy(() => import("@/pages/link-device"));
const Admin = lazy(() => import("@/pages/admin"));
const Privacy = lazy(() => import("@/pages/privacy"));
const Impressum = lazy(() => import("@/pages/impressum"));
const Terms = lazy(() => import("@/pages/terms"));
const Contact = lazy(() => import("@/pages/contact"));
const IosTest = lazy(() => import("@/pages/ios-test"));
const AccountPage = lazy(() => import("@/pages/account"));
const AuthClose = lazy(() => import("@/pages/auth-close"));
const CalendarPage = lazy(() => import("@/pages/calendar"));
const MinigamesPage = lazy(() => import("@/pages/minigames"));

interface FamilyMember {
  id: number;
  activeSkinId: string | null;
  useThemeBackground: boolean;
}

function RedirectToLanding() {
  useEffect(() => {
    // Preserve query parameters when redirecting (for Stripe session_id)
    const currentSearch = window.location.search;
    window.location.href = "/" + currentSearch;
  }, []);
  return null;
}

function BackgroundWrapper({ children }: { children: React.ReactNode }) {
  const [backgroundLayer, setBackgroundLayer] = useState<HTMLDivElement | null>(null);
  const { isAuthenticated } = useAuth();
  const { active: fokusActive } = useFokus();
  
  const { data: member } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: isAuthenticated,
    refetchOnMount: false,
  });

  // Only show background if useThemeBackground is true AND there's an active skin
  const shouldShowBackground = !fokusActive && member?.useThemeBackground !== false && !!member?.activeSkinId;
  const backgroundUrl = shouldShowBackground ? getBackgroundUrl(member?.activeSkinId) : undefined;
  
  const [currentBg, setCurrentBg] = useState<string | undefined>(backgroundUrl);
  const [previousBg, setPreviousBg] = useState<string | undefined>(undefined);
  const [showNew, setShowNew] = useState(true);

  useEffect(() => {
    if (backgroundUrl !== currentBg) {
      setPreviousBg(currentBg);
      setCurrentBg(backgroundUrl);
      setShowNew(false);
      
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setShowNew(true);
        });
      });
      
      const cleanupTimer = setTimeout(() => {
        setPreviousBg(undefined);
      }, 800);
      
      return () => clearTimeout(cleanupTimer);
    }
    return undefined;
  }, [backgroundUrl, currentBg]);

  return (
    <BackgroundLayerContext.Provider value={backgroundLayer}>
    <div className="min-h-full" data-skin-background={shouldShowBackground ? "visible" : "hidden"}>
      {/* Background container - extends 60px above layout viewport so it always
          covers the native status-bar zone even when iOS sets the WKWebView
          layout viewport origin to y=safe-area-inset-top instead of y=0. */}
      <div ref={setBackgroundLayer} data-background-layer className="fixed inset-x-0 bottom-0 pointer-events-none" style={{ zIndex: 0, top: '-60px' }}>
        {previousBg && (
          <img 
            src={previousBg}
            alt=""
            className="absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out"
            style={{
              objectFit: 'cover',
              objectPosition: 'center center',
              opacity: showNew ? 0 : 1,
            }}
          />
        )}
        
        {currentBg && (
          <img 
            src={currentBg}
            alt=""
            className="absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out"
            style={{
              objectFit: 'cover',
              objectPosition: 'center center',
              opacity: showNew ? 1 : 0,
            }}
          />
        )}

        {/* Fallback when no skin background is active. The html-level
            bg-background (index.css) also covers white-flash cases. */}
        {!currentBg && !previousBg && (
          <div className="absolute inset-0 bg-background" />
        )}

        {/* Dark vignette at the very top — ensures the status-bar area (behind
            the clock / wifi / battery icons) is always dark enough for iOS to
            keep its own .lightContent (white) icons without adding a solid
            black overlay of its own. The gradient fades out after the safe-area
            zone so it is invisible below the header. */}
        <div
          className="absolute inset-x-0 top-0 pointer-events-none"
          style={{
            height: 'calc(var(--sat, env(safe-area-inset-top)) + 4rem)',
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.70) 0%, rgba(0,0,0,0.40) 60%, rgba(0,0,0,0) 100%)',
          }}
        />
      </div>
      
      {/* isolation:isolate creates a stacking context so this layer paints
          above the z-index:0 background, without assigning an explicit z-index
          that could confuse WKWebView's fixed/sticky descendant layout. */}
      <div style={{ isolation: 'isolate' }}>
        {children}
      </div>
    </div>
    </BackgroundLayerContext.Provider>
  );
}


/** Parent overview: Fokus care view when active, otherwise the existing dashboard. */
function DashboardRoute({ routeKey }: { routeKey: string }) {
  return (
    <FokusRoute fokus={<FokusCareOverview />}>
      <Dashboard key={routeKey} />
    </FokusRoute>
  );
}

/**
 * /tasks "Aufgaben & Routinen": Fokus care task page for parents, the member
 * task page for children; Fokus off / native keep exactly the existing dashboard.
 */
function TasksRoute({ routeKey }: { routeKey: string }) {
  const { role } = useFokus();
  return (
    <FokusRoute fokus={role === "child" ? <KidDashboard key={routeKey} fokusViewOverride="tasks" /> : <FokusCareTasks />}>
      <Dashboard key={routeKey} />
    </FokusRoute>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const { active: fokusActive, ready: fokusReady, hasMember } = useFokus();
  usePushNotifications(isAuthenticated);

  // Safety valve: if the auth check hasn't resolved after 3 s (slow network,
  // hanging fetch), stop blocking and render the unauthenticated branch.
  const [authTimedOut, setAuthTimedOut] = useState(false);
  useEffect(() => {
    if (!isLoading) { setAuthTimedOut(false); return; }
    const t = setTimeout(() => setAuthTimedOut(true), 3000);
    return () => clearTimeout(t);
  }, [isLoading]);
  // Use location-based key to force complete remount when navigating between dashboards
  const [location] = useLocation();
  const [orientationEpoch, setOrientationEpoch] = useState(0);
  const dashboardKey = `dashboard-${location}-${orientationEpoch}`;

  // Scroll #root (our scroll container) back to top on every navigation
  useEffect(() => {
    document.getElementById('root')?.scrollTo({ top: 0, behavior: 'instant' });
  }, [location]);

  useAndroidNavigation();

  // Subscription cancel-sync: when app comes to foreground on iOS, check if
  // the server's paid tier is still backed by an active RC entitlement.
  // Catches missed EXPIRATION webhooks so the dashboard reflects cancellations
  // without the user having to open the pricing page.
  useEffect(() => {
    if (!isNativePlatform() || !isAuthenticated) return;
    let lastChecked = 0;
    const THROTTLE_MS = 5 * 60 * 1000; // at most once every 5 minutes

    const runCheck = async () => {
      const now = Date.now();
      if (now - lastChecked < THROTTLE_MS) return;
      lastChecked = now;

      try {
        // Only bother if the server thinks we have a paid tier — OR if the status
        // is "canceled" (DB may have been wrongly downgraded by a stale webhook;
        // the server self-heal will restore the correct tier from RC in that case).
        const familyData = queryClient.getQueryData<any>(["/api/families/current"]);
        const isCanceled = familyData?.subscriptionStatus === "canceled";
        if (!familyData || (familyData.subscriptionTier === "free" && !isCanceled) || familyData.isLifetimePurchase || familyData.isAdminGranted) return;

        // Always ask the server — it checks both fully-expired entitlements AND
        // cancelled-but-not-yet-expired subscriptions (unsubscribe_detected_at).
        // The server returns action:"skipped" when still genuinely active.
        console.log("[RC resume-check] Checking cancellation status with server…");
        const res = await apiRequest("POST", "/api/revenuecat-cancel-sync", {});
        const result = await res.json().catch(() => ({}));
        if (result?.action === "downgraded") {
          await queryClient.invalidateQueries({ queryKey: ["/api/families/current"] });
          console.log("[RC resume-check] Downgraded to free.");
        } else {
          console.log("[RC resume-check] Result:", result?.action ?? "ok");
        }
      } catch (err) {
        // Non-fatal — will retry next resume
        console.warn("[RC resume-check] Failed:", err);
      }
    };

    const onResume = () => { if (document.visibilityState !== "hidden") runCheck(); };
    document.addEventListener("visibilitychange", onResume);
    document.addEventListener("resume", onResume); // Capacitor native resume
    // Repair a false free/canceled state as soon as the app starts, rather than
    // waiting until the user backgrounds and resumes it once.
    runCheck();
    return () => {
      document.removeEventListener("visibilitychange", onResume);
      document.removeEventListener("resume", onResume);
    };
  }, [isAuthenticated]);

  // Cache env(safe-area-inset-top) as --sat CSS variable on :root.
  // Only set when value > 0 — if WKWebView hasn't resolved the inset yet it
  // returns 0, and a stored 0px would shadow the env() fallback permanently.
  useEffect(() => {
    const readSat = () => {
      const div = document.createElement('div');
      div.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:0;visibility:hidden;pointer-events:none';
      document.documentElement.appendChild(div);
      const px = parseFloat(getComputedStyle(div).height) || 0;
      document.documentElement.removeChild(div);
      return px;
    };
    const cacheSafeAreaTop = () => {
      const px = readSat();
      // Guard: plausible safe-area range only (0 < px < 100).
      // Transient WKWebView spikes (e.g. UIScrollView offset leaking in) are
      // rejected so a stale large value can never corrupt --sat.
      // Only set when > 0 on initial load — WKWebView may not have resolved
      // the inset yet and a stored 0px would shadow the env() fallback.
      if (px > 0 && px < 100) {
        document.documentElement.style.setProperty('--sat', `${px}px`);
      }
    };
    // On orientation change we MUST allow resetting to 0 (landscape has no
    // status-bar inset). Delay 350 ms so the browser has finished rotating
    // and env(safe-area-inset-top) reflects the new orientation.
    let orientationTimer: ReturnType<typeof setTimeout> | null = null;
    const onOrientationChange = () => {
      if (orientationTimer) clearTimeout(orientationTimer);
      orientationTimer = setTimeout(() => {
        const px = readSat();
        if (px < 100) { // spike guard only — allow 0
          document.documentElement.style.setProperty('--sat', `${px}px`);
        }
      }, 350);
    };
    cacheSafeAreaTop();
    // Retry shortly after — WKWebView may not know the inset on first paint
    const t1 = setTimeout(cacheSafeAreaTop, 100);
    const t2 = setTimeout(cacheSafeAreaTop, 500);
    window.addEventListener('orientationchange', onOrientationChange);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (orientationTimer) clearTimeout(orientationTimer);
      window.removeEventListener('orientationchange', onOrientationChange);
    };
  }, []);

  // iOS browser rotation hit-test repair:
  // Safari/WKWebView can retain the old button compositor/touch regions after a
  // rotation. Repainting styles is insufficient in the Replit iOS browser, so
  // remount the visible route tree after the orientation has fully settled.
  // Auth state and the React Query cache live above Router and remain intact.
  useEffect(() => {
    let isLandscape = window.innerWidth > window.innerHeight;
    let viewportWidth = window.innerWidth;
    const settleTimers = new Set<ReturnType<typeof setTimeout>>();

    const remountAtSettledSize = () => {
      const root = document.getElementById("root");
      const savedTop = root?.scrollTop ?? 0;
      window.scrollTo(1, 0);
      window.scrollTo(0, 0);
      setOrientationEpoch((epoch) => epoch + 1);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const currentRoot = document.getElementById("root");
          if (currentRoot) currentRoot.scrollTop = savedTop;
        });
      });
    };

    const scheduleRemount = () => {
      settleTimers.forEach(clearTimeout);
      settleTimers.clear();
      [350, 900].forEach((delay) => {
        const timer = setTimeout(() => {
          settleTimers.delete(timer);
          remountAtSettledSize();
        }, delay);
        settleTimers.add(timer);
      });
    };

    const detectViewportOrientationChange = () => {
      const nextViewportWidth = window.innerWidth;
      const widthChanged = Math.abs(nextViewportWidth - viewportWidth) > 80;
      viewportWidth = nextViewportWidth;

      // Opening the iOS keyboard can reduce innerHeight enough to make a
      // portrait viewport look landscape. A real rotation also changes width.
      if (!widthChanged) return;

      const nextIsLandscape = window.innerWidth > window.innerHeight;
      if (nextIsLandscape === isLandscape) return;
      isLandscape = nextIsLandscape;
      scheduleRemount();
    };

    // Replit's iOS browser reports different subsets of these signals depending
    // on how the preview is opened. Explicit orientation signals must schedule
    // a repair even when the iframe still exposes its old width and height.
    window.addEventListener("resize", detectViewportOrientationChange);
    window.addEventListener("orientationchange", scheduleRemount);
    window.visualViewport?.addEventListener("resize", detectViewportOrientationChange);
    screen.orientation?.addEventListener("change", scheduleRemount);

    return () => {
      window.removeEventListener("resize", detectViewportOrientationChange);
      window.removeEventListener("orientationchange", scheduleRemount);
      window.visualViewport?.removeEventListener("resize", detectViewportOrientationChange);
      screen.orientation?.removeEventListener("change", scheduleRemount);
      settleTimers.forEach(clearTimeout);
    };
  }, []);

  // Google OAuth native deep-link: herokids://auth-done?token=<exchange_token>
  // SFSafariViewController and WKWebView have separate cookie stores on iOS, so
  // simply closing the browser doesn't give WKWebView a session.  We bridge this
  // by POSTing the short-lived exchange token (generated by the server) back from
  // the WKWebView context, which causes the server to create a proper session for
  // this process and return the session cookie in the response.
  useEffect(() => {
    if (!isNativePlatform()) return;
    let listenerHandle: { remove: () => void } | null = null;
    (async () => {
      const { App: CapApp } = await import("@capacitor/app");
      const { Browser } = await import("@capacitor/browser");
      listenerHandle = await CapApp.addListener("appUrlOpen", async (event) => {
        if (event.url.startsWith("herokids://calendar-connected")) {
          Browser.close().catch(() => {});
          queryClient.invalidateQueries({ queryKey: ["/api/google-calendar/status"] });
          queryClient.invalidateQueries({ queryKey: ["/api/google-calendar/calendars"] });
          queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
          queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
          return;
        }
        if (!event.url.startsWith("herokids://auth-done")) return;

        // Always close the in-app browser first.
        Browser.close().catch(() => {});

        // Extract the exchange token and swap it for a real WKWebView session.
        try {
          const urlObj = new URL(event.url.replace("herokids://", "https://placeholder/"));
          const token = urlObj.searchParams.get("token");
          if (token) {
            await fetch("/api/auth/native-exchange", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token }),
            });
          }
        } catch (e) {
          console.warn("native-exchange failed:", e);
        }

        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      });
    })();
    return () => { listenerHandle?.remove(); };
  }, []);

  // iOS WKWebView architectural fix:
  // WKWebView's UIScrollView.contentOffset can be silently displaced by any
  // system event (keyboard, photo-picker, app-switch). Crucially, WKWebView
  // sometimes LIES and reports window.scrollY = 0 even when the UIScrollView
  // is visually offset by 50-100 px. The old guard `if (scrollY !== 0)` meant
  // the fix never ran when WKWebView was lying. Fix: call scrollTo(0,0)
  // unconditionally every frame so UIScrollView is always snapped to the top.
  // Guard: only run on native iOS — this rAF loop causes visible flicker in
  // desktop browsers and the Replit preview iframe.
  useEffect(() => {
    if (!isNativePlatform() || isNativeAndroid()) return;
    let rafId: number;
    const snapWindowScroll = () => {
      // Always call scrollTo — WKWebView may report scrollY=0 while the
      // UIScrollView is actually displaced. The save/restore below ensures
      // this never clobbers the user's real scroll position inside #root.
      const root = document.getElementById('root');
      const savedTop = root ? root.scrollTop : 0;
      window.scrollTo(0, 0);
      if (root && root.scrollTop !== savedTop) {
        root.scrollTop = savedTop;
      }
      rafId = requestAnimationFrame(snapWindowScroll);
    };
    rafId = requestAnimationFrame(snapWindowScroll);

    // Extra "kick" when keyboard dismisses: do a 1→0 scroll to force
    // WKWebView to process the UIScrollView reset even if it thinks it's
    // already at 0. Only fires when viewport grows (= keyboard closed).
    const vv = window.visualViewport;
    let prevVVHeight = vv?.height ?? window.innerHeight;
    let kickTimer: ReturnType<typeof setTimeout> | null = null;
    const onViewportResize = () => {
      const h = vv?.height ?? window.innerHeight;
      if (h > prevVVHeight + 50) {
        // Keyboard just closed — debounce until resize settles
        if (kickTimer) clearTimeout(kickTimer);
        kickTimer = setTimeout(() => {
          const root = document.getElementById('root');
          const savedTop = root ? root.scrollTop : 0;
          window.scrollTo(0, 1);
          if (root) root.scrollTop = savedTop;
          requestAnimationFrame(() => {
            window.scrollTo(0, 0);
            if (root) root.scrollTop = savedTop;
          });
        }, 100);
      }
      prevVVHeight = h;
    };
    vv?.addEventListener('resize', onViewportResize);

    // Snap on visibility-restore (app-switch / wake / close+reopen).
    // WKWebView can lie about BOTH scrollX and scrollY after resume — it reports
    // 0 while the UIScrollView contentOffset is actually non-zero, so a plain
    // scrollTo(0,0) is silently ignored. The 1→0 "kick" forces WKWebView to
    // process the reset even when it thinks it is already at the origin.
    // We kick both axes (X first, then Y) and repeat after 150 ms because
    // WKWebView's rendering pipeline may not have settled by the first kick.
    let resumeTimer1: ReturnType<typeof setTimeout> | null = null;
    let resumeTimer2: ReturnType<typeof setTimeout> | null = null;
    let resumeTimer3: ReturnType<typeof setTimeout> | null = null;
    let resumeTimer4: ReturnType<typeof setTimeout> | null = null;
    const refreshSat = () => {
      const div = document.createElement('div');
      div.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:0;visibility:hidden;pointer-events:none';
      document.documentElement.appendChild(div);
      const px = parseFloat(getComputedStyle(div).height) || 0;
      document.documentElement.removeChild(div);
      // Allow 0 here (resume/orientation): landscape legitimately has 0 inset.
      // Spike guard < 100 prevents UIScrollView offset leaking in.
      if (px < 100) document.documentElement.style.setProperty('--sat', `${px}px`);
    };
    const doResumeKick = () => {
      const root = document.getElementById('root');
      const savedTop = root ? root.scrollTop : 0;

      // 0. Re-read safe-area-inset-top after resume/orientation and freeze as --sat.
      refreshSat();

      // 1. Horizontal kick — WKWebView may report scrollX=0 while the
      //    UIScrollView contentOffset.x is non-zero; the 1→0 forces a real reset.
      window.scrollTo(1, 0);
      window.scrollTo(0, 0);

      // 2. Restore the user's vertical scroll position inside #root.
      if (root && root.scrollTop !== savedTop) root.scrollTop = savedTop;

      // 3. Dispatch a synthetic resize event so every hook/component that reads
      //    window.innerWidth / window.innerHeight (mobile detection, sticky
      //    panels, etc.) recalculates with the current, post-resume values.
      //    This also triggers safe-area env() recalculation in WKWebView.
      window.dispatchEvent(new Event('resize'));

      // 4. Force a synchronous reflow so WKWebView flushes stale cached
      //    viewport dimensions and re-evaluates position:fixed coordinates.
      void document.documentElement.getBoundingClientRect();

      // 5. Force sticky/fixed headers to repaint by briefly toggling a style.
      //    After the camera dismisses, WKWebView may not re-composite the header
      //    layer until a visual change is detected.
      const header = document.querySelector('header');
      if (header) {
        const h = header as HTMLElement;
        h.style.opacity = '0.9999';
        requestAnimationFrame(() => { h.style.opacity = ''; });
      }
    };
    const onVisible = () => {
      doResumeKick();
      // Second kick at 150 ms
      if (resumeTimer1) clearTimeout(resumeTimer1);
      resumeTimer1 = setTimeout(() => { doResumeKick(); resumeTimer1 = null; }, 150);
      // Third kick at 400 ms
      if (resumeTimer2) clearTimeout(resumeTimer2);
      resumeTimer2 = setTimeout(() => { doResumeKick(); resumeTimer2 = null; }, 400);
      // Fourth kick at 700 ms — camera dismiss animation can take this long
      if (resumeTimer3) clearTimeout(resumeTimer3);
      resumeTimer3 = setTimeout(() => { doResumeKick(); resumeTimer3 = null; }, 700);
      // Fifth kick at 1200 ms — final catch for slow WKWebView compositor updates
      if (resumeTimer4) clearTimeout(resumeTimer4);
      resumeTimer4 = setTimeout(() => { doResumeKick(); resumeTimer4 = null; }, 1200);
    };
    // visibilitychange fires on every background→foreground transition
    document.addEventListener('visibilitychange', onVisible);
    // focus fires as a backup (e.g. split-screen switches)
    window.addEventListener('focus', onVisible);
    // pageshow fires when iOS restores from bfcache after close+reopen
    window.addEventListener('pageshow', onVisible);
    // Capacitor native resume event — most reliable signal in a WKWebView shell
    document.addEventListener('resume', onVisible);

    return () => {
      cancelAnimationFrame(rafId);
      vv?.removeEventListener('resize', onViewportResize);
      if (kickTimer) clearTimeout(kickTimer);
      if (resumeTimer1) clearTimeout(resumeTimer1);
      if (resumeTimer2) clearTimeout(resumeTimer2);
      if (resumeTimer3) clearTimeout(resumeTimer3);
      if (resumeTimer4) clearTimeout(resumeTimer4);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('pageshow', onVisible);
      document.removeEventListener('resume', onVisible);
    };
  }, []);


  // Show nothing while loading to prevent 404 flash.
  // authTimedOut is the safety valve for slow/hanging networks.
  if (isLoading && !authTimedOut) {
    return <AppLoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <BackgroundWrapper>
        <Switch>
          <Route path="/">{isNativePlatform() ? <NativeLoginScreen /> : <Landing />}</Route>
          <Route path="/landing-v2" component={LandingV2} />
          <Route path="/setup">
            <RedirectToLanding />
          </Route>
          <Route path="/link-device" component={LinkDevice} />
          <Route path="/kid-dashboard">
            <RedirectToLanding />
          </Route>
          <Route path="/pricing" component={Pricing} />
          <Route path="/auth/close" component={AuthClose} />
          <Route path="/privacy" component={Privacy} />
          <Route path="/impressum" component={Impressum} />
          <Route path="/terms" component={Terms} />
          <Route path="/contact" component={Contact} />
          <Route path="/admin" component={Admin} />
          <Route path="/dashboard">
            <RedirectToLanding />
          </Route>
          <Route component={NotFound} />
        </Switch>
      </BackgroundWrapper>
    );
  }

  return (
    <LegacyFinaleProvider>
    <BackgroundWrapper>
      <Switch>
        <Route path="/" component={AutoRedirect} />
        <Route path="/landing-v2" component={LandingV2} />
        <Route path="/setup" component={AutoRedirect} />
        <Route path="/dashboard">
          <DashboardRoute routeKey={dashboardKey} />
        </Route>
        <Route path="/kid-dashboard">
          <FokusRoute><KidDashboard key={dashboardKey} /></FokusRoute>
        </Route>
        <Route path="/kid-dashboard-old">
          <FokusRoute><KidDashboardOld /></FokusRoute>
        </Route>
        <Route path="/my-rewards"><FokusRoute><MyRewards /></FokusRoute></Route>
        <Route path="/active-rewards"><FokusRoute><ActiveRewards /></FokusRoute></Route>
        <Route path="/my-achievements"><FokusRoute><MyAchievements /></FokusRoute></Route>
        <Route path="/tasks">
          <TasksRoute routeKey={dashboardKey} />
        </Route>
        <Route path="/polls">
          <ProtectedRoute requiredRole="parent" redirectTo="/dashboard">
            <FokusRoute><FokusPollsPage /></FokusRoute>
          </ProtectedRoute>
        </Route>
        <Route path="/rewards">
          <FokusRoute><Dashboard key={dashboardKey} /></FokusRoute>
        </Route>
        <Route path="/leaderboard">
          <FokusRoute fokus={<FokusRankingPage />}><Dashboard key={dashboardKey} /></FokusRoute>
        </Route>
        <Route path="/skins">
          <FokusCollectionGuard><SkinsGallery /></FokusCollectionGuard>
        </Route>
        <Route path="/minigames">
          <FokusCollectionGuard><MinigamesPage /></FokusCollectionGuard>
        </Route>
        <Route path="/pricing"><FokusRoute><Pricing /></FokusRoute></Route>
        <Route path="/analytics">
          <FokusRoute fokus={<Analytics />}>
            <div className="lc-settings-background min-h-screen">
              <Analytics />
            </div>
          </FokusRoute>
        </Route>
        <Route path="/chat"><FokusRoute><Chat /></FokusRoute></Route>
        <Route path="/approvals"><FokusRoute><Approvals /></FokusRoute></Route>
        <Route path="/rewards-board"><FokusRoute><RewardsBoard /></FokusRoute></Route>
        <Route path="/skins-gallery">
          <FokusCollectionGuard><SkinsGallery /></FokusCollectionGuard>
        </Route>
        <Route path="/settings">
          <ProtectedRoute requiredRole="parent" redirectTo="/dashboard">
            <FokusRoute><Settings /></FokusRoute>
          </ProtectedRoute>
        </Route>
        <Route path="/achievements">
          <ProtectedRoute requiredRole="parent" redirectTo="/dashboard">
            <FokusRoute><Achievements /></FokusRoute>
          </ProtectedRoute>
        </Route>
        <Route path="/account"><FokusRoute><AccountPage /></FokusRoute></Route>
        <Route path="/family-goals"><FokusRoute><FamilyGoals /></FokusRoute></Route>
        <Route path="/calendar"><FokusRoute><CalendarPage /></FokusRoute></Route>
        <Route path="/link-device"><FokusRoute><LinkDevice /></FokusRoute></Route>
        <Route path="/privacy"><FokusRoute><Privacy /></FokusRoute></Route>
        <Route path="/impressum"><FokusRoute><Impressum /></FokusRoute></Route>
        <Route path="/terms"><FokusRoute><Terms /></FokusRoute></Route>
        <Route path="/contact"><FokusRoute><Contact /></FokusRoute></Route>
        <Route path="/admin"><FokusRoute><Admin /></FokusRoute></Route>
        <Route path="/ios-test">
          <FokusRoute><IosTest variant="a" /></FokusRoute>
        </Route>
        <Route path="/ios-test/:variant">
          {(params) => <FokusRoute><IosTest variant={params.variant} /></FokusRoute>}
        </Route>
        <Route><FokusRoute><NotFound /></FokusRoute></Route>
      </Switch>
      {/* Collection finale / starter wizard overlays are not shown in Fokus or before family setup. */}
      {fokusReady && !fokusActive && hasMember && <LegacyFinaleHost />}
    </BackgroundWrapper>
    </LegacyFinaleProvider>
  );
}

function ServerStatusGuard({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [serverDown, setServerDown] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const check = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/user", { credentials: "include" });
      if (res.status >= 500) {
        setServerDown(true);
      } else {
        setServerDown(false);
      }
    } catch {
      setServerDown(true);
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  // While server is down: retry every 8 seconds
  useEffect(() => {
    if (!serverDown) return;
    const id = setInterval(check, 8000);
    return () => clearInterval(id);
  }, [serverDown, check]);

  // Always: re-check every 45 seconds (catches deploys mid-session)
  useEffect(() => {
    const id = setInterval(check, 45000);
    return () => clearInterval(id);
  }, [check]);

  // Re-check when user switches back to the tab
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [check]);

  const handleRetry = async () => {
    setRetrying(true);
    await check();
    setRetrying(false);
  };

  if (serverDown) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgb(16, 20, 34)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          fontFamily: "Nunito, sans-serif",
          padding: "2rem",
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <img
          src={logoUrl}
          alt="Little Champs"
          style={{ width: 160, height: 160, objectFit: "contain" }}
        />
        <div style={{ textAlign: "center", color: "white" }}>
          <p style={{ fontSize: 22, fontWeight: 800, margin: "0 0 8px" }}>
            {t("maintenance.title")}
          </p>
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", margin: 0, maxWidth: 260 }}>
            {t("maintenance.desc")}
          </p>
        </div>
        <button
          onClick={handleRetry}
          disabled={retrying}
          style={{
            background: "#5BC4C0",
            color: "white",
            border: "none",
            borderRadius: 12,
            padding: "10px 28px",
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
            opacity: retrying ? 0.6 : 1,
          }}
        >
          {retrying ? t("maintenance.checking") : t("maintenance.retry")}
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <LanguageProvider>
            <ServerStatusGuard>
              <IosUpdateGate />
              <Toaster />
              <Suspense fallback={<AppLoadingScreen />}>
                <FokusProvider>
                  <AdaptiveGlassProvider>
                    <Router />
                  </AdaptiveGlassProvider>
                </FokusProvider>
              </Suspense>
            </ServerStatusGuard>
          </LanguageProvider>
        </TooltipProvider>
      </ThemeProvider>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
