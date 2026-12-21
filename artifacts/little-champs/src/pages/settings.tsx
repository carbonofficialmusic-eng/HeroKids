import { useState, useEffect } from "react";
import { isNativePlatform } from "@/lib/platform";
import { scrollFieldIntoView } from "@/lib/keyboard-scroll";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { AddMemberDialog } from "@/components/add-member-dialog";
import { MemberOnboardingModal } from "@/components/member-onboarding-modal";
import { EditMemberDialog } from "@/components/edit-member-dialog";
import { MemberPauseDialog } from "@/components/member-pause-dialog";
import { DeviceLinkDialog } from "@/components/device-link-dialog";
import { TvApproveDialog } from "@/components/tv-approve-dialog";
import { ArrowLeft, ChevronLeft, ChevronRight, Trophy, UserPlus, Trash2, RotateCcw, Pencil, Key, Copy, Check, Languages, Smartphone, Tv, BarChart3, Users, Sparkles, CreditCard, ExternalLink, AlertTriangle, UserX, Tag, MapPin, Infinity, HelpCircle, Bell, BellOff, Mail, Globe2, Instagram, Lock, Link2, Gamepad2 } from "lucide-react";
import { useFeatureFlags } from "@/hooks/useMinigamesFeature";
import { useLocation, Link } from "wouter";
import { apiRequest, queryClient, ApiError, clearDevToken } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getMaxMembers, getMaxMembersForFamily } from "@shared/tier-config";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { WinnerAvatar } from "@/components/legacy-finale/legacy-winner-medal";
import { LegacyFinaleSettings } from "@/components/legacy-finale/legacy-finale-settings";
import { Badge } from "@/components/ui/badge";
import type { FamilyMember, Family } from "@shared/schema";
import { getAvatarUrl } from "@/lib/skins";
import { FEEDBACK_MAILTO } from "@/lib/feedback";
import { isValidFactoryResetConfirmation } from "@shared/factory-reset";
import { SettingsGroup, SettingsRow, SettingsDisclosure } from "@/components/settings/settings-layout";
import { GoogleCalendarSettings } from "@/components/google-calendar-settings";
import { HandbookDownload } from "@/components/settings/handbook-download";
import { FokusSettingsCard } from "@/components/fokus/fokus-settings-card";
import { LegacyChrome } from "@/components/fokus/fokus-embed";

type FamilyMemberWithLimit = FamilyMember & { isOverLimit?: boolean; accountEmail?: string | null; hasActiveDeviceSessions?: boolean };

async function openExternalUrl(url: string) {
  if (isNativePlatform()) {
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url });
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [memberOnboardingOpen, setMemberOnboardingOpen] = useState(false);
  const [newMemberJoinCode, setNewMemberJoinCode] = useState<string | null>(null);
  const [trialActivatedDialogOpen, setTrialActivatedDialogOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<FamilyMember | null>(null);
  const [memberToEdit, setMemberToEdit] = useState<FamilyMemberWithLimit | null>(null);
  const [editMemberDialogOpen, setEditMemberDialogOpen] = useState(false);
  const [memberPauseDialogOpen, setMemberPauseDialogOpen] = useState(false);
  const [showFactoryResetDialog, setShowFactoryResetDialog] = useState(false);
  const [factoryResetConfirmation, setFactoryResetConfirmation] = useState("");
  const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false);
  const [deleteAccountConfirmed, setDeleteAccountConfirmed] = useState(false);
  const [joinCodeCopied, setJoinCodeCopied] = useState(false);
  const [weeklyPrize, setWeeklyPrize] = useState("");
  const [monthlyPrize, setMonthlyPrize] = useState("");
  const [memberForPinSetting, setMemberForPinSetting] = useState<FamilyMember | null>(null);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [memberForDeviceLink, setMemberForDeviceLink] = useState<FamilyMember | null>(null);
  const [deviceLinkDialogOpen, setDeviceLinkDialogOpen] = useState(false);
  const [tvApproveDialogOpen, setTvApproveDialogOpen] = useState(false);
  const [localSkinCardCost, setLocalSkinCardCost] = useState<number | null>(null);
  const [pushPermission, setPushPermission] = useState<"granted" | "denied" | "prompt" | null>(null);
  const [mobileSectionOpen, setMobileSectionOpen] = useState(() => new URLSearchParams(window.location.search).has("googleCalendar"));
  const [activeSection, setActiveSection] = useState<"family" | "security" | "motivation" | "notifications" | "app" | "help">(
    () => new URLSearchParams(window.location.search).has("googleCalendar") ? "app" : "family",
  );
  const [focusTimezoneRequest, setFocusTimezoneRequest] = useState(0);
  useEffect(() => {
    if (!focusTimezoneRequest || activeSection !== "app") return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("settings-timezone")?.scrollIntoView({ behavior: "smooth", block: "center" });
      (document.querySelector('[data-testid="select-timezone"]') as HTMLElement | null)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusTimezoneRequest, activeSection]);
  useEffect(() => {
    if (!isNativePlatform()) return;
    (async () => {
      try {
        const { PushNotifications } = await import("@capacitor/push-notifications");
        const result = await PushNotifications.checkPermissions();
        setPushPermission(result.receive === "prompt-with-rationale" ? "prompt" : result.receive);
      } catch {
        // not available in this build
      }
    })();
  }, []);
  const [localCategoryNames, setLocalCategoryNames] = useState<{ household: string; school: string; selfCare: string; other: string }>({ household: "", school: "", selfCare: "", other: "" });
  // Fetch current family member (may be acting as someone)
  const { data: member, isLoading: memberLoading } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch real user's member record (to determine permissions)
  const { data: realMember } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/real"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch family data including settings
  const { data: familyData, isLoading: familyLoading } = useQuery<Family>({
    queryKey: ["/api/families/settings"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch all family members
  const { data: familyMembers, isLoading: membersLoading } = useQuery<FamilyMemberWithLimit[]>({
    queryKey: ["/api/family-members"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  // Re-evaluate active slots even if Settings stays open across trial expiry.
  useEffect(() => {
    if (familyData?.subscriptionTier !== "free" || !familyData.trialEndsAt) return;
    const remaining = new Date(familyData.trialEndsAt).getTime() - Date.now();
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/families/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
    }, remaining + 100);
    return () => window.clearTimeout(timer);
  }, [familyData?.subscriptionTier, familyData?.trialEndsAt]);

  const activeMemberLimit = familyData ? getMaxMembersForFamily(familyData) : getMaxMembers("free");
  const activeMemberCount = familyMembers?.filter(m => !m.isPaused).length ?? 0;
  const availableMemberSlots = Math.max(0, activeMemberLimit - activeMemberCount);

  const startTrialMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/families/start-trial");
      const result = await response.json();
      if (!result.trialActivated) throw new Error(t("trial.alreadyUsed"));
      return result;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/families/current"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/families/settings"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/family-members"] }),
      ]);
      setTrialActivatedDialogOpen(true);
    },
    onError: (error: Error) => {
      queryClient.invalidateQueries({ queryKey: ["/api/families/settings"] });
      toast({ title: t("errors.somethingWrong"), description: error.message, variant: "destructive" });
    },
  });

  const { data: featureFlags } = useFeatureFlags();
  const adminMinigamesEnabled = featureFlags?.minigames_enabled === true;

  // Update family settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: { 
      showLeaderboard?: boolean;
      minigamesEnabled?: boolean;
      pushChat?: boolean;
      pushPinboard?: boolean;
      pushTasks?: boolean;
      pushRewards?: boolean;
      childPushQuietEnabled?: boolean;
      childPushQuietStart?: string;
      childPushQuietEnd?: string;
      singleDeviceMode?: boolean;
      language?: "de" | "en" | "fr" | "es" | "ja" | "zh" | "ko" | "sv" | "pt";
      timezone?: string;
      weeklyPrize?: string | null;
      monthlyPrize?: string | null;
      skinCardCost?: number;
      categoryNames?: { household?: string; school?: string; selfCare?: string; other?: string } | null;
    }) => {
      return await apiRequest("PATCH", "/api/families/settings", settings);
    },
    onMutate: async (settings) => {
      await queryClient.cancelQueries({ queryKey: ["/api/families/current"] });
      await queryClient.cancelQueries({ queryKey: ["/api/families/settings"] });
      const previousData = queryClient.getQueryData(["/api/families/current"]);
      const previousSettings = queryClient.getQueryData(["/api/families/settings"]);
      queryClient.setQueryData(["/api/families/current"], (old: any) => {
        if (!old) return old;
        return { ...old, ...settings };
      });
      queryClient.setQueryData(["/api/families/settings"], (old: any) => {
        if (!old) return old;
        return { ...old, ...settings };
      });
      return { previousData, previousSettings };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["/api/families/current"], context.previousData);
      }
      if (context?.previousSettings) {
        queryClient.setQueryData(["/api/families/settings"], context.previousSettings);
      }
      toast({
        title: t('errors.somethingWrong'),
        description: t('settings.errorUpdateSettings'),
        variant: "destructive",
      });
    },
    onSuccess: (_data, settings) => {
      // Language changes are silent; category names have their own confirmation.
      if (!settings.categoryNames && settings.language === undefined) {
        toast({ title: t('settings.settingsUpdated') });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/families/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/families/current"] });
    },
  });

  // Add member mutation
  const addMemberMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/family-members", data);
      return await response.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/families/current"] });
      setAddMemberDialogOpen(false);

      if (data.joinCode) {
        setNewMemberJoinCode(data.joinCode);
      }
    },
    onError: (error: any) => {
      const description = error instanceof ApiError && error.data?.message
        ? error.data.message
        : t('settings.errorAddMember');
      
      toast({
        title: t('errors.somethingWrong'),
        description,
        variant: "destructive",
      });
    },
  });

  // Edit member mutation
  const editMemberMutation = useMutation({
    mutationFn: async ({ memberId, data }: { memberId: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/family-members/${memberId}`, data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/real"] });
      queryClient.invalidateQueries({ queryKey: ["/api/families/current"] });
      setEditMemberDialogOpen(false);
      setMemberToEdit(null);
    },
    onError: (error: any) => {
      const description = error instanceof ApiError && error.data?.message
        ? error.data.message
        : t('settings.errorUpdateMember');
      
      toast({
        title: t('errors.somethingWrong'),
        description,
        variant: "destructive",
      });
    },
  });

  // Delete member mutation
  const deleteMemberMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const response = await apiRequest("DELETE", `/api/family-members/${memberId}`, undefined);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/families/current"] });
      setMemberToDelete(null);
    },
    onError: () => {
      toast({
        title: t('errors.somethingWrong'),
        description: t('settings.errorRemoveMember'),
        variant: "destructive",
      });
    },
  });

  // Toggle leaderboard exclusion mutation with optimistic updates
  const toggleLeaderboardExclusionMutation = useMutation({
    mutationFn: async ({ memberId, excludeFromLeaderboard }: { memberId: string; excludeFromLeaderboard: boolean }) => {
      return await apiRequest("PUT", `/api/family-members/${memberId}`, { excludeFromLeaderboard });
    },
    onMutate: async ({ memberId, excludeFromLeaderboard }) => {
      await queryClient.cancelQueries({ queryKey: ["/api/family-members"] });
      const previousMembers = queryClient.getQueryData(["/api/family-members"]);
      queryClient.setQueryData(["/api/family-members"], (old: any) => {
        if (!old) return old;
        return old.map((m: any) => m.id === memberId ? { ...m, excludeFromLeaderboard } : m);
      });
      return { previousMembers };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousMembers) {
        queryClient.setQueryData(["/api/family-members"], context.previousMembers);
      }
      toast({
        title: t('errors.somethingWrong'),
        description: t('settings.errorUpdateLeaderboard'),
        variant: "destructive",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
    },
  });

  // Factory reset mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", "/api/auth/user/account", {});
    },
    onSuccess: async () => {
      setShowDeleteAccountDialog(false);
      clearDevToken();
      await queryClient.cancelQueries();
      queryClient.clear();
      window.location.href = "/";
    },
    onError: () => {
      toast({
        title: t('errors.somethingWrong'),
        description: t('settings.errorDeleteAccount', 'Konto konnte nicht gelöscht werden.'),
        variant: "destructive",
      });
    },
  });

  const factoryResetMutation = useMutation({
    mutationFn: async (confirmation: string) => {
      return await apiRequest("POST", "/api/family/reset", { confirmation });
    },
    onSuccess: () => {
      setShowFactoryResetDialog(false);
      setFactoryResetConfirmation("");
      // Factory reset replaces all family/game state. Drop every member-scoped
      // cache entry before reloading so no pre-reset stars or skins survive.
      queryClient.clear();
      localStorage.removeItem("herokids_seen_paywall");
      localStorage.removeItem("herokids_seen_member_onboarding");
      // Ensure dark theme persists after reset, then force a full page reload
      // so the inline theme script in index.html runs fresh and avoids a white flash.
      localStorage.setItem("theme", "dark");
      window.location.href = "/";
    },
    onError: () => {
      toast({
        title: t('errors.somethingWrong'),
        description: t('settings.errorResetFamily'),
        variant: "destructive",
      });
    },
  });

  // Set/update PIN code mutation
  const setPinMutation = useMutation({
    mutationFn: async ({ memberId, pinCode }: { memberId: string; pinCode: string }) => {
      return await apiRequest("PATCH", `/api/family-members/${memberId}/pin`, { pinCode });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      setPinDialogOpen(false);
      setMemberForPinSetting(null);
      setNewPin("");
      toast({
        title: t('settings.pinUpdated'),
        description: t('settings.pinUpdatedDesc'),
      });
    },
    onError: () => {
      toast({
        title: t('errors.somethingWrong'),
        description: t('settings.errorSetPin'),
        variant: "destructive",
      });
    },
  });


  // Manage subscription (open Stripe portal)
  const manageSubscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/create-portal-session", {});
      return await response.json();
    },
    onSuccess: (data: { url: string }) => {
      window.location.href = data.url;
    },
    onError: (error: any) => {
      const description = error instanceof ApiError && error.data?.message
        ? error.data.message
        : t('settings.errorManageSubscription');
      
      toast({
        title: t('errors.somethingWrong'),
        description,
        variant: "destructive",
      });
    },
  });

  // Load prize values from familyData (must be before conditional returns to avoid hook order issues)
  useEffect(() => {
    if (familyData) {
      setWeeklyPrize(familyData.weeklyPrize || "");
      setMonthlyPrize(familyData.monthlyPrize || "");
      setLocalCategoryNames({
        household: familyData.categoryNames?.household || "",
        school: familyData.categoryNames?.school || "",
        selfCare: familyData.categoryNames?.selfCare || "",
        other: familyData.categoryNames?.other || "",
      });
    }
  }, [familyData]);

  // Only parents can access settings
  if (!memberLoading && !familyLoading && realMember?.role !== "parent") {
    return (
      <div className="lc-settings-page min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>{t('settings.accessDenied')}</CardTitle>
            <CardDescription>
              {t('settings.onlyParentsAccess')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => setLocation("/")} 
              variant="outline"
              className="bg-background/30 backdrop-blur-sm border-border/40 hover:bg-background/60"
              data-testid="button-back-to-dashboard"
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              {t('settings.backToDashboard')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (memberLoading || familyLoading) {
    return (
      <div className="lc-settings-page min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">{t('settings.loadingSettings')}</p>
        </div>
      </div>
    );
  }

  const handleToggleLeaderboard = (checked: boolean) => {
    updateSettingsMutation.mutate({ showLeaderboard: checked });
  };

  const handleToggleMinigames = (checked: boolean) => {
    updateSettingsMutation.mutate({ minigamesEnabled: checked });
  };

  const handleToggleSingleDeviceMode = (checked: boolean) => {
    updateSettingsMutation.mutate({ singleDeviceMode: checked });
  };

  const handleCopyJoinCode = () => {
    if (familyData?.joinCode) {
      navigator.clipboard.writeText(familyData.joinCode);
      setJoinCodeCopied(true);
      setTimeout(() => setJoinCodeCopied(false), 2000);
      toast({
        title: t('settings.joinCodeCopied'),
        description: t('settings.shareJoinCode'),
      });
    }
  };

  const handleLanguageChange = (language: string) => {
    // Persist as an explicit user choice so it survives page reloads.
    localStorage.setItem('herokids_lang_user', language);
    // Apply immediately so the UI doesn't flicker back on cache-refetch
    i18n.changeLanguage(language);
    updateSettingsMutation.mutate({ language: language as "de" | "en" | "fr" | "es" | "ja" | "zh" | "ko" | "sv" | "pt" });
  };

  const handleTimezoneChange = (timezone: string) => {
    updateSettingsMutation.mutate({ timezone });
  };

  const handleSavePrizes = () => {
    updateSettingsMutation.mutate({
      weeklyPrize: weeklyPrize.trim() || null,
      monthlyPrize: monthlyPrize.trim() || null,
    });
  };

  const handleSaveCategoryNames = () => {
    const names: { household?: string; school?: string; selfCare?: string; other?: string } = {};
    if (localCategoryNames.household.trim()) names.household = localCategoryNames.household.trim();
    if (localCategoryNames.school.trim()) names.school = localCategoryNames.school.trim();
    if (localCategoryNames.selfCare.trim()) names.selfCare = localCategoryNames.selfCare.trim();
    if (localCategoryNames.other.trim()) names.other = localCategoryNames.other.trim();
    updateSettingsMutation.mutate({ categoryNames: Object.keys(names).length > 0 ? names : null });
  };

  const languageOptions = [
    { value: "de", label: "Deutsch" },
    { value: "en", label: "English" },
    { value: "fr", label: "Français" },
    { value: "es", label: "Español" },
    { value: "ja", label: `Japanese · 日本語` },
    { value: "zh", label: `Chinese · 中文` },
    { value: "ko", label: `Korean · 한국어` },
    { value: "sv", label: "Svenska" },
    { value: "pt", label: "Português" },
  ];

  // Common timezones grouped by region
  const timezoneOptions = [
    { value: "Europe/Berlin", label: "🇩🇪 Berlin (MEZ/MESZ)" },
    { value: "Europe/Stockholm", label: "🇸🇪 Stockholm (MEZ/MESZ)" },
    { value: "Europe/London", label: "🇬🇧 London (GMT/BST)" },
    { value: "Europe/Paris", label: "🇫🇷 Paris (MEZ/MESZ)" },
    { value: "Europe/Madrid", label: "🇪🇸 Madrid (MEZ/MESZ)" },
    { value: "Europe/Rome", label: "🇮🇹 Rom (MEZ/MESZ)" },
    { value: "Europe/Vienna", label: "🇦🇹 Wien (MEZ/MESZ)" },
    { value: "Europe/Zurich", label: "🇨🇭 Zürich (MEZ/MESZ)" },
    { value: "America/New_York", label: "🇺🇸 New York (EST/EDT)" },
    { value: "America/Chicago", label: "🇺🇸 Chicago (CST/CDT)" },
    { value: "America/Denver", label: "🇺🇸 Denver (MST/MDT)" },
    { value: "America/Los_Angeles", label: "🇺🇸 Los Angeles (PST/PDT)" },
    { value: "America/Toronto", label: "🇨🇦 Toronto (EST/EDT)" },
    { value: "America/Mexico_City", label: "🇲🇽 Mexico City (CST/CDT)" },
    { value: "America/Sao_Paulo", label: "🇧🇷 São Paulo (BRT)" },
    { value: "Asia/Tokyo", label: "🇯🇵 Tokyo (JST)" },
    { value: "Asia/Shanghai", label: "🇨🇳 Shanghai (CST)" },
    { value: "Asia/Seoul", label: "🇰🇷 Seoul (KST)" },
    { value: "Asia/Dubai", label: "🇦🇪 Dubai (GST)" },
    { value: "Asia/Singapore", label: "🇸🇬 Singapore (SGT)" },
    { value: "Australia/Sydney", label: "🇦🇺 Sydney (AEDT/AEST)" },
    { value: "Pacific/Auckland", label: "🇳🇿 Auckland (NZDT/NZST)" },
  ];

  // Auto-detect browser timezone
  const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const settingsGroups = [
    ["family", Users, "Family & members", "Members, join code and family reset"],
    ["motivation", Trophy, "Tasks & motivation", "Collectible cards, leaderboard and statistics"],
    ["notifications", Bell, "Notifications", "Push messages and quiet hours for children"],
    ["app", Smartphone, "App & connections", "Language, time zone, categories, calendar and family TV"],
    ["security", Lock, "Account & security", "Plan, login details and parent PIN"],
    ["help", HelpCircle, "Help & info", "Tour, feedback, contact and legal"],
  ] as const;
  const activeGroup = settingsGroups.find(([id]) => id === activeSection) ?? settingsGroups[0];
  const ActiveIcon = activeGroup[1];

  const tierLabel = (tier: string | undefined) =>
    tier === "family" ? "Family" : tier === "family_plus" ? "Family+" : tier === "family_hero" ? "FamilyPro" : "Free";
  const trialActive = !!(familyData?.trialEndsAt && new Date(familyData.trialEndsAt) > new Date());
  const leaderboardParticipants = familyMembers?.filter((m) => !m.excludeFromLeaderboard).length ?? 0;
  const prizeSummary = [familyData?.weeklyPrize, familyData?.monthlyPrize].filter(Boolean).length > 0
    ? [familyData?.weeklyPrize && `${t('settings.weeklyPrize')}: ${familyData.weeklyPrize}`, familyData?.monthlyPrize && `${t('settings.monthlyPrize')}: ${familyData.monthlyPrize}`].filter(Boolean).join(" · ")
    : t('settings.v2.noPrizes');
  const quietEnabled = familyData?.childPushQuietEnabled ?? true;
  const familyTimezone = familyData?.timezone || "Europe/Berlin";
  const familyTimezoneLabel = timezoneOptions.find((tz) => tz.value === familyTimezone)?.label ?? familyTimezone;

  const goToTimezone = () => {
    setActiveSection("app");
    setMobileSectionOpen(true);
    setFocusTimezoneRequest((n) => n + 1);
  };

  const pushRows = [
    ["pushTasks", "pushNotificationsTasks", "pushNotificationsTasksDesc"],
    ["pushRewards", "pushNotificationsRewards", "pushNotificationsRewardsDesc"],
    ["pushChat", "pushNotificationsChat", "pushNotificationsChatDesc"],
    ["pushPinboard", "pushNotificationsPinboard", "pushNotificationsPinboardDesc"],
  ] as const;

  return (
    <div className="lc-settings-page min-h-screen">
      <div className="lc-settings-shell container max-w-5xl mx-auto p-4 sm:p-6 lg:p-8" style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))', paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
        {/* Header */}
        <LegacyChrome>
        <div className="lc-settings-header flex flex-wrap items-center gap-3 mb-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation("/dashboard")}
            data-testid="button-back"
            className="lc-back-pill"
            aria-label={t('common.back', 'Zurück')}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {t('common.back', 'Zurück')}
          </Button>
          <div className="min-w-0">
            <h1 className="text-3xl font-bold" data-testid="text-settings-title">{t('settings.v2.pageTitle')}</h1>
            <p className="text-muted-foreground">{t('settings.manageExperience')}</p>
          </div>
        </div>
        </LegacyChrome>

        <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:items-start md:gap-8">
          {/* Mobile overview: six category rows. */}
          <div className={`${mobileSectionOpen ? "hidden" : "block"} md:hidden`}>
            <div className="overflow-hidden rounded-2xl border bg-card shadow-sm divide-y">
              {settingsGroups.map(([id, Icon, label, description]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setActiveSection(id); setMobileSectionOpen(true); }}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/50 active:bg-muted/70"
                  data-testid={`button-settings-section-${id}`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t(`settings.group.${id}`, label)}</span>
                    <span className="block text-sm text-muted-foreground">{t(`settings.group.${id}Desc`, description)}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>

          {/* Desktop sticky navigation rail. */}
          <nav className="hidden md:block md:sticky md:top-6" aria-label={t("settings.v2.pageTitle")}>
            <div className="rounded-2xl border bg-card/80 p-2 shadow-sm backdrop-blur-sm">
              <div className="space-y-1">
                {settingsGroups.map(([id, Icon, label]) => {
                  const isActive = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setActiveSection(id)}
                      data-testid={`nav-settings-${id}`}
                      className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                        isActive
                          ? "bg-primary/15 text-foreground font-bold ring-1 ring-primary/40"
                          : "text-muted-foreground font-semibold hover:bg-muted/50 hover:text-foreground"
                      }`}
                    >
                      {isActive && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-primary" aria-hidden />}
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-primary" : ""}`} />
                      <span className="truncate text-sm">{t(`settings.group.${id}`, label)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>

          <main className={`${mobileSectionOpen ? "block" : "hidden"} md:block min-w-0`}>
            <div className="mb-3 md:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="lc-settings-mobile-back lc-back-pill"
                onClick={() => setMobileSectionOpen(false)}
                data-testid="button-settings-overview"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                {t("common.back", "Zurück")}
              </Button>
            </div>
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <ActiveIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-2xl font-bold leading-tight" data-testid="text-active-section">{t(`settings.group.${activeGroup[0]}`, activeGroup[2])}</h2>
                <p className="text-sm text-muted-foreground">{t(`settings.group.${activeGroup[0]}Desc`, activeGroup[3])}</p>
              </div>
            </div>

        <div className="lc-settings-sections space-y-6">
          {activeSection === "family" && (
            <>
              <SettingsGroup title={t('settings.v2.familyTitle')} icon={Users} testId="group-family">
                {member?.familyName && (
                  <SettingsRow
                    testId="family-name-display"
                    label={<span data-testid="text-family-name">{member.familyName}</span>}
                    description={t('settings.familyName')}
                  />
                )}
                <div className="px-4 py-3.5 space-y-3">
                  <div>
                    <p className="text-base font-semibold">{t('settings.v2.membersTitle')}</p>
                    <p className="text-sm text-muted-foreground">{t('settings.manageMembersDesc')}</p>
                  </div>
              {/* Over-limit warning banner */}
              {familyMembers && familyMembers.some(m => m.isOverLimit) && (
                <div className="flex items-start gap-3 p-3 rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30">
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <p className="font-semibold text-amber-800 dark:text-amber-300">{t('settings.overLimitTitle')}</p>
                    <p className="text-amber-700 dark:text-amber-400 mt-0.5">
                      {t('settings.overLimitDesc', { count: familyMembers.filter(m => m.isOverLimit).length, slots: availableMemberSlots })}
                    </p>
                    {realMember?.role === "parent" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-3"
                        onClick={() => setMemberPauseDialogOpen(true)}
                        data-testid="button-manage-paused-members"
                      >
                        {t('settings.managePausedMembers')}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Members List */}
              {membersLoading ? (
                <div className="text-center py-4 text-muted-foreground">
                  {t('settings.loadingMembers')}
                </div>
              ) : familyMembers && familyMembers.length > 0 ? (
                <div className="space-y-2">
                  {[...familyMembers].sort((a, b) => {
                    if (a.role === b.role) {
                      return new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime();
                    }
                    return a.role === "parent" ? -1 : 1;
                  }).map((familyMember) => {
                    const isCurrentUser = familyMember.id === member?.id;
                    const isOverLimit = familyMember.isOverLimit === true;
                    const hasActiveDeviceSessions = familyMember.hasActiveDeviceSessions === true;
                    const accountStatusTitle = hasActiveDeviceSessions
                      ? t('settings.deviceLinked')
                      : familyMember.userId
                        ? (familyMember.accountEmail
                          ? `${t('settings.accountLinked')}: ${familyMember.accountEmail}`
                          : t('settings.accountLinked'))
                        : t('settings.noAccountLinked');
                    const accountStatusColor = hasActiveDeviceSessions
                      ? 'text-yellow-500'
                      : familyMember.userId
                        ? 'text-green-500'
                        : 'text-red-500';
                    return (
                      <div
                        key={familyMember.id}
                        className={`flex items-center justify-between p-3 rounded-lg border bg-card ${isOverLimit ? 'opacity-50 border-amber-500/40 bg-amber-50/30 dark:bg-amber-950/10' : 'hover-elevate'}`}
                        data-testid={`member-item-${familyMember.id}`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <WinnerAvatar memberId={familyMember.id}>
                            <Avatar className={`h-10 w-10 flex-shrink-0 ${isOverLimit ? 'grayscale' : ''}`}>
                              <AvatarImage src={getAvatarUrl(familyMember.activeSkinId, familyMember.avatarUrl, familyMember.useCustomAvatar, familyMember.updatedAt)} alt={familyMember.displayName} />
                              <AvatarFallback style={{ backgroundColor: familyMember.color }}>
                                {familyMember.displayName.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                          </WinnerAvatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium truncate" data-testid={`member-name-${familyMember.id}`}>
                                {familyMember.displayName}
                              </span>
                              {isCurrentUser && (
                                <Badge variant="secondary" className="text-xs">{t('settings.you')}</Badge>
                              )}
                              {isOverLimit && (
                                <Badge variant="outline" className="text-xs border-amber-500 text-amber-700 dark:text-amber-400 gap-1">
                                  <UserX className="h-3 w-3" />
                                  {t('settings.deactivated')}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground flex-wrap">
                              <span className="whitespace-nowrap">{familyMember.role === "parent" ? t('settings.parent') : t('settings.child')}</span>
                              <span>•</span>
                              <span className="whitespace-nowrap">{familyMember.totalPoints} {t('dashboard.pointsLabel')}</span>
                            </div>
                            {familyMember.accountEmail && (
                              <div className="text-xs text-muted-foreground truncate" data-testid={`text-account-email-${familyMember.id}`}>
                                {familyMember.accountEmail}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {!isOverLimit && (
                            familyMember.role === "child" ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setMemberForDeviceLink(familyMember);
                                  setDeviceLinkDialogOpen(true);
                                }}
                                data-testid={`button-link-device-${familyMember.id}`}
                                title={accountStatusTitle}
                              >
                                <Smartphone className={`h-4 w-4 ${accountStatusColor}`} />
                              </Button>
                            ) : (
                              <span
                                className="flex items-center justify-center h-9 w-9"
                                title={accountStatusTitle}
                                data-testid={`icon-account-status-${familyMember.id}`}
                              >
                                <Smartphone className={`h-4 w-4 ${accountStatusColor}`} />
                              </span>
                            )
                          )}
                          {!isOverLimit && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setMemberToEdit(familyMember);
                                setEditMemberDialogOpen(true);
                              }}
                              disabled={editMemberMutation.isPending}
                              data-testid={`button-edit-member-${familyMember.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                          {!isCurrentUser && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setMemberToDelete(familyMember)}
                              disabled={deleteMemberMutation.isPending}
                              data-testid={`button-delete-member-${familyMember.id}`}
                              title={isOverLimit ? t('settings.removeMemberButton') : undefined}
                            >
                              <Trash2 className={`h-4 w-4 ${isOverLimit ? 'text-amber-600' : 'text-destructive'}`} />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  {t('settings.noMembersYet')}
                </div>
              )}
                </div>
                <div className="px-4 py-3.5 space-y-2">
                  <Button
                    onClick={() => setAddMemberDialogOpen(true)}
                    data-testid="button-add-member"
                    className="w-full"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    {t('settings.addMember')}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setMemberOnboardingOpen(true)}
                    className="flex items-center gap-1.5 text-sm text-primary hover:underline underline-offset-2 w-full justify-center"
                    data-testid="button-help-add-members"
                  >
                    <HelpCircle className="h-3.5 w-3.5 flex-shrink-0" />
                    {t("memberOnboarding.helpButtonLabel")}
                  </button>
                </div>
                <SettingsRow
                  testId="row-family-join-code"
                  label={t('settings.familyJoinCodeTitle')}
                  description={t('settings.joinCodeInstructions')}
                  control={
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black tracking-widest text-primary font-mono" data-testid="text-family-join-code">
                        {familyData?.joinCode}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleCopyJoinCode}
                        data-testid="button-copy-join-code"
                        aria-label={t('settings.v2.copyJoinCode')}
                      >
                        {joinCodeCopied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  }
                />
              </SettingsGroup>

              <SettingsGroup title={t('settings.v2.resetTitle')} icon={RotateCcw} tone="danger" testId="group-family-reset">
                <SettingsRow
                  label={t('settings.v2.resetLabel')}
                  description={t('settings.factoryResetWarning')}
                  control={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFactoryResetConfirmation("");
                        setShowFactoryResetDialog(true);
                      }}
                      disabled={factoryResetMutation.isPending}
                      data-testid="button-factory-reset"
                      className="border-destructive/50 text-destructive"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      {t('settings.v2.resetButton')}
                    </Button>
                  }
                />
              </SettingsGroup>
            </>
          )}

          {activeSection === "motivation" && (
            <>
              <LegacyFinaleSettings />

              <SettingsGroup title={t('settings.v2.avatarsTitle')} icon={Sparkles} testId="group-avatars">
                <div className="px-4 py-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <Label className="text-base font-semibold">{t('settings.v2.pointsPerCard')}</Label>
                    <span className="text-lg font-semibold text-primary" data-testid="text-skin-card-cost">
                      {localSkinCardCost ?? familyData?.skinCardCost ?? 60} {t('settings.points')}
                    </span>
                  </div>
                  <Slider
                    value={[localSkinCardCost ?? familyData?.skinCardCost ?? 60]}
                    min={40}
                    max={80}
                    step={5}
                    onValueChange={(value) => {
                      setLocalSkinCardCost(value[0]);
                    }}
                    onValueCommit={(value) => {
                      const newValue = value[0];
                      setLocalSkinCardCost(newValue);
                      updateSettingsMutation.mutate({ skinCardCost: newValue }, {
                        onSuccess: () => {
                          setLocalSkinCardCost(null);
                        }
                      });
                    }}
                    disabled={updateSettingsMutation.isPending}
                    className="w-full"
                    data-testid="slider-skin-card-cost"
                    aria-label={t('settings.v2.pointsPerCard')}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{t('settings.moreFun')}</span>
                    <span>{t('settings.longerLasting')}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{t('settings.v2.pointsPerCardDesc')}</p>
                </div>
              </SettingsGroup>

              {adminMinigamesEnabled && familyData?.fokusEnabled !== true && (
                <SettingsGroup title={t('minigames.settingsTitle', 'Minispiele')} icon={Gamepad2} testId="group-minigames">
                  <SettingsRow
                    htmlFor="minigames-enabled"
                    label={t('minigames.settingsLabel', 'Minispiele anzeigen')}
                    description={
                      familyData?.minigamesEnabled === false
                        ? t('minigames.settingsHiddenDesc', 'Minispiele sind für die Familie aktuell ausgeblendet.')
                        : t('minigames.settingsVisibleDesc', 'Familienmitglieder schalten mit gesammelten Sternen kleine Lern- und Denkspiele frei – ohne Aufgabenpunkte.')
                    }
                    control={
                      <Switch
                        id="minigames-enabled"
                        checked={familyData?.minigamesEnabled ?? true}
                        onCheckedChange={handleToggleMinigames}
                        disabled={updateSettingsMutation.isPending}
                        data-testid="switch-minigames-enabled"
                      />
                    }
                  />
                </SettingsGroup>
              )}

              <SettingsGroup title={t('settings.leaderboardSettings')} icon={Trophy} testId="group-leaderboard">
                <SettingsRow
                  htmlFor="show-leaderboard"
                  label={t('settings.showToChildren')}
                  description={familyData?.showLeaderboard === false ? t('settings.leaderboardHidden') : t('settings.v2.leaderboardVisibleDesc')}
                  control={
                    <Switch
                      id="show-leaderboard"
                      checked={familyData?.showLeaderboard ?? true}
                      onCheckedChange={handleToggleLeaderboard}
                      disabled={updateSettingsMutation.isPending}
                      data-testid="switch-show-leaderboard"
                    />
                  }
                />
                <SettingsDisclosure
                  testId="leaderboard-participants"
                  label={t('settings.v2.participants')}
                  summary={t('settings.v2.participantsSummary', { count: leaderboardParticipants, total: familyMembers?.length ?? 0 })}
                >
                  <p className="mb-3 text-sm text-muted-foreground">{t('settings.leaderboardCompetitionDesc')}</p>
                  {membersLoading ? (
                    <div className="text-center py-4 text-muted-foreground">
                      {t('settings.loadingMembers')}
                    </div>
                  ) : familyMembers && familyMembers.length > 0 ? (
                    <div className="space-y-2">
                      {familyMembers.map((familyMember) => (
                        <div
                          key={familyMember.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-background/40"
                          data-testid={`leaderboard-exclusion-${familyMember.id}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <WinnerAvatar memberId={familyMember.id}>
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={getAvatarUrl(familyMember.activeSkinId, familyMember.avatarUrl, familyMember.useCustomAvatar, familyMember.updatedAt)} alt={familyMember.displayName} />
                                <AvatarFallback style={{ backgroundColor: familyMember.color }}>
                                  {familyMember.displayName.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                            </WinnerAvatar>
                            <div className="min-w-0">
                              <div className="font-medium text-sm truncate" data-testid={`leaderboard-member-name-${familyMember.id}`}>
                                {familyMember.displayName}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {familyMember.excludeFromLeaderboard
                                  ? t('settings.notCompeting')
                                  : t('settings.competing')}
                              </div>
                            </div>
                          </div>
                          <Switch
                            id={`exclude-${familyMember.id}`}
                            aria-label={`${t('settings.includeInLeaderboard')}: ${familyMember.displayName}`}
                            checked={!familyMember.excludeFromLeaderboard}
                            onCheckedChange={(checked) => {
                              toggleLeaderboardExclusionMutation.mutate({
                                memberId: familyMember.id,
                                excludeFromLeaderboard: !checked,
                              });
                            }}
                            disabled={toggleLeaderboardExclusionMutation.isPending}
                            data-testid={`switch-leaderboard-inclusion-${familyMember.id}`}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      {t('settings.noMembersYet')}
                    </div>
                  )}
                </SettingsDisclosure>
                <SettingsDisclosure
                  testId="leaderboard-prizes"
                  label={t('settings.leaderboardPrizes')}
                  summary={prizeSummary}
                >
                  <p className="mb-3 text-sm text-muted-foreground">{t('settings.leaderboardPrizesDesc')}</p>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="weekly-prize">{t('settings.weeklyPrize')}</Label>
                      <Input
                        id="weekly-prize"
                        placeholder={t('settings.weeklyPrizePlaceholder')}
                        value={weeklyPrize}
                        onChange={(e) => setWeeklyPrize(e.target.value)}
                        data-testid="input-weekly-prize"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="monthly-prize">{t('settings.monthlyPrize')}</Label>
                      <Input
                        id="monthly-prize"
                        placeholder={t('settings.monthlyPrizePlaceholder')}
                        value={monthlyPrize}
                        onChange={(e) => setMonthlyPrize(e.target.value)}
                        data-testid="input-monthly-prize"
                      />
                    </div>
                    <Button
                      onClick={handleSavePrizes}
                      disabled={updateSettingsMutation.isPending}
                      data-testid="button-save-prizes"
                    >
                      {t('settings.savePrizes')}
                    </Button>
                  </div>
                </SettingsDisclosure>
              </SettingsGroup>

              <button
                type="button"
                onClick={() => setLocation("/analytics")}
                data-testid="button-open-analytics"
                className="flex w-full items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 text-left shadow-sm transition-colors hover:bg-muted/40"
              >
                <BarChart3 className="h-5 w-5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t('settings.openAnalytics')}</span>
                  <span className="block text-sm text-muted-foreground">{t('settings.analyticsDesc')}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            </>
          )}

          {activeSection === "notifications" && (
            <>
              <SettingsGroup
                title={t('settings.v2.pushTitle')}
                description={t('settings.pushNotificationsPreferencesDesc')}
                icon={isNativePlatform() && pushPermission === "denied" ? BellOff : Bell}
                testId="group-push"
              >
                {pushRows.map(([field, labelKey, descriptionKey]) => (
                  <SettingsRow
                    key={field}
                    htmlFor={`switch-${field}`}
                    label={t(`settings.${labelKey}`)}
                    description={t(`settings.${descriptionKey}`)}
                    control={
                      <Switch
                        id={`switch-${field}`}
                        checked={familyData?.[field] ?? true}
                        onCheckedChange={(checked) => updateSettingsMutation.mutate({ [field]: checked })}
                        disabled={updateSettingsMutation.isPending}
                        data-testid={`switch-${field}`}
                      />
                    }
                  />
                ))}
                {isNativePlatform() && pushPermission !== null && (
                  <div className={`px-4 py-3.5 text-sm ${pushPermission === "granted" ? "bg-green-500/5" : "bg-amber-500/5"}`}>
                    <p>
                      {pushPermission === "granted"
                        ? t('settings.pushNotificationsGranted')
                        : t('settings.pushNotificationsDenied')}
                    </p>
                    {pushPermission !== "granted" && (
                      <Button
                        variant="outline"
                        className="mt-3 w-full border-amber-500/50 text-amber-700 dark:text-amber-400"
                        onClick={async () => {
                          try {
                            window.location.href = "app-settings:";
                          } catch {}
                        }}
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        {t('settings.pushNotificationsOpenSettings')}
                      </Button>
                    )}
                  </div>
                )}
              </SettingsGroup>

              <SettingsGroup title={t('settings.v2.quietTitle')} icon={BellOff} testId="group-quiet-hours">
                <SettingsRow
                  htmlFor="switch-childPushQuietEnabled"
                  label={t('settings.pushNotificationsQuietHours')}
                  description={t('settings.pushNotificationsQuietHoursDesc')}
                  control={
                    <Switch
                      id="switch-childPushQuietEnabled"
                      checked={quietEnabled}
                      onCheckedChange={(checked) => updateSettingsMutation.mutate({ childPushQuietEnabled: checked })}
                      disabled={updateSettingsMutation.isPending}
                      data-testid="switch-childPushQuietEnabled"
                    />
                  }
                />
                {quietEnabled && (
                  <div className="px-4 py-3.5 space-y-3" data-testid="panel-quiet-hours">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="child-push-quiet-start">{t('settings.pushNotificationsQuietStart')}</Label>
                        <Input
                          id="child-push-quiet-start"
                          type="time"
                          value={familyData?.childPushQuietStart ?? "20:00"}
                          onChange={(event) => updateSettingsMutation.mutate({ childPushQuietStart: event.target.value })}
                          disabled={updateSettingsMutation.isPending}
                          data-testid="input-child-push-quiet-start"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="child-push-quiet-end">{t('settings.pushNotificationsQuietEnd')}</Label>
                        <Input
                          id="child-push-quiet-end"
                          type="time"
                          value={familyData?.childPushQuietEnd ?? "07:00"}
                          onChange={(event) => updateSettingsMutation.mutate({ childPushQuietEnd: event.target.value })}
                          disabled={updateSettingsMutation.isPending}
                          data-testid="input-child-push-quiet-end"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">
                        {t('settings.v2.familyTimezone')}: <span className="font-semibold text-foreground" data-testid="text-quiet-timezone">{familyTimezoneLabel.replace(/^\S+\s/, "")}</span>
                      </span>
                      <button
                        type="button"
                        onClick={goToTimezone}
                        className="font-semibold text-primary hover:underline underline-offset-2"
                        data-testid="link-change-timezone"
                      >
                        {t('settings.v2.changeTimezone')}
                      </button>
                    </div>
                  </div>
                )}
              </SettingsGroup>
            </>
          )}

          {activeSection === "app" && (
            <>
              <FokusSettingsCard
                enabled={familyData?.fokusEnabled === true}
                subscriptionTier={familyData?.subscriptionTier}
                canManage={realMember?.role === "parent"}
              />
              <SettingsGroup title={t('settings.v2.languageTimeTitle')} icon={Languages} testId="group-language-time">
                <SettingsRow
                  label={t('settings.interfaceLanguage')}
                  description={t('settings.v2.languageScope')}
                  control={
                    <Select
                      value={familyData?.language || "en"}
                      onValueChange={handleLanguageChange}
                      disabled={updateSettingsMutation.isPending}
                    >
                      <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-language" aria-label={t('settings.interfaceLanguage')}>
                        <SelectValue placeholder={t('settings.selectLanguage')} />
                      </SelectTrigger>
                      <SelectContent>
                        {languageOptions.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value} data-testid={`select-language-${lang.value}`}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  }
                />
                <div id="settings-timezone">
                  <SettingsRow
                    label={t('settings.v2.familyTimezone')}
                    description={<>{t('settings.v2.timezoneScope')} {t('settings.currentlyDetected')} <span className="font-mono text-xs">{browserTimezone}</span></>}
                    control={
                      <Select
                        value={familyTimezone}
                        onValueChange={handleTimezoneChange}
                        disabled={updateSettingsMutation.isPending}
                      >
                        <SelectTrigger className="w-full sm:w-[240px]" data-testid="select-timezone" aria-label={t('settings.v2.familyTimezone')}>
                          <SelectValue placeholder={t('settings.selectTimezone')} />
                        </SelectTrigger>
                        <SelectContent>
                          {timezoneOptions.map((tz) => (
                            <SelectItem key={tz.value} value={tz.value} data-testid={`select-timezone-${tz.value}`}>
                              {tz.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    }
                  >
                    {familyData?.timezone !== browserTimezone && (
                      <p className="rounded-lg bg-muted/50 border p-3 text-sm text-muted-foreground">
                        <strong>{t('settings.timezoneNote')}</strong> {t('settings.timezoneMismatch', { set: familyData?.timezone, browser: browserTimezone })}
                      </p>
                    )}
                  </SettingsRow>
                </div>
              </SettingsGroup>

              <SettingsGroup title={t('settings.categoryNamesTitle')} description={t('settings.categoryNamesDesc')} icon={Tag} testId="group-categories">
                <div className="px-4 py-3.5 space-y-3">
                  {(
                    [
                      { key: "household", label: t("dashboard.categoryHousehold") },
                      { key: "school", label: t("dashboard.categorySchool") },
                      { key: "selfCare", label: t("dashboard.categorySelfCare") },
                      { key: "other", label: t("dashboard.categoryOther") },
                    ] as const
                  ).map(({ key, label }) => (
                    <div key={key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                      <Label htmlFor={`category-name-${key}`} className="sm:w-40 shrink-0 text-sm text-muted-foreground">{label}</Label>
                      <Input
                        id={`category-name-${key}`}
                        value={localCategoryNames[key]}
                        onChange={(e) =>
                          setLocalCategoryNames((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder={label}
                        maxLength={40}
                        data-testid={`input-category-name-${key}`}
                      />
                    </div>
                  ))}
                  <Button
                    onClick={handleSaveCategoryNames}
                    disabled={updateSettingsMutation.isPending}
                    data-testid="button-save-category-names"
                  >
                    {t('common.save')}
                  </Button>
                </div>
              </SettingsGroup>

              <HandbookDownload />

              <SettingsGroup title={t('settings.v2.connectionsTitle')} icon={Link2} testId="group-connections">
                <SettingsDisclosure
                  testId="google-calendar"
                  label={t('googleCalendar.title')}
                  summary={familyData?.subscriptionTier === "free" && !trialActive
                    ? t('googleCalendar.familyFeature')
                    : t('googleCalendar.compactDescription')}
                  defaultOpen={new URLSearchParams(window.location.search).has("googleCalendar")}
                >
                  <GoogleCalendarSettings
                    members={familyMembers ?? []}
                    subscriptionTier={(familyData?.subscriptionTier ?? "free") as any}
                    onTrial={trialActive}
                  />
                </SettingsDisclosure>
                {realMember?.role === "parent" && (
                  <SettingsRow
                    testId="row-family-tv"
                    label={<span className="flex items-center gap-2"><Tv className="h-4 w-4 text-primary" />{t("familyTv.title")}</span>}
                    description={t("familyTv.intro")}
                    control={
                      <Button variant="outline" onClick={() => setTvApproveDialogOpen(true)} data-testid="button-connect-family-tv">
                        <Tv className="h-4 w-4 mr-2" />
                        {t("familyTv.open")}
                      </Button>
                    }
                  />
                )}
              </SettingsGroup>
            </>
          )}

          {activeSection === "security" && (
            <>
              <SettingsGroup title={t('settings.v2.planTitle')} icon={CreditCard} testId="group-plan">
                <SettingsRow
                  label={t('settings.currentPlan')}
                  description={
                    trialActive && familyData?.trialEndsAt
                      ? t('settings.v2.trialUntil', { date: new Date(familyData.trialEndsAt).toLocaleDateString(i18n.language) })
                      : familyData?.isLifetimePurchase
                        ? t('settings.subscriptionDescLifetime')
                        : familyData?.subscriptionTier !== 'free'
                          ? t('settings.subscriptionDesc')
                          : t('settings.v2.freePlanDesc')
                  }
                  control={
                    <div className="flex items-center gap-2" data-testid="status-current-plan">
                      {familyData?.isLifetimePurchase && (
                        <Badge variant="default" className="gap-1" data-testid="badge-lifetime">
                          <Infinity className="h-3 w-3" />
                          {t('settings.lifetimeBadge')}
                        </Badge>
                      )}
                      <Badge variant="secondary">{tierLabel(familyData?.subscriptionTier)}</Badge>
                    </div>
                  }
                />
                {member?.role === "parent" && realMember?.role === "parent" &&
                  familyData?.subscriptionTier === "free" && !familyData.trialStartedAt && (
                  <SettingsRow
                    testId="card-start-family-trial"
                    label={t("settings.v2.tryFamily")}
                    description={t("trial.settingsDescription")}
                    control={
                      <Button
                        onClick={() => startTrialMutation.mutate()}
                        disabled={startTrialMutation.isPending}
                        data-testid="button-settings-start-trial"
                      >
                        <Sparkles className="h-4 w-4 mr-2" />
                        {startTrialMutation.isPending ? t("common.loading") : t("settings.v2.tryFamily")}
                      </Button>
                    }
                  />
                )}
                {familyData?.subscriptionTier !== 'free' && familyData?.subscriptionStatus === 'active' && !isNativePlatform() && !familyData?.isLifetimePurchase && (
                  <SettingsRow
                    label={t('settings.manageSubscription')}
                    description={t('settings.subscriptionPortalNote')}
                    control={
                      <Button
                        onClick={() => manageSubscriptionMutation.mutate()}
                        disabled={manageSubscriptionMutation.isPending}
                        data-testid="button-manage-subscription"
                        variant="outline"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        {manageSubscriptionMutation.isPending
                          ? t('common.loading')
                          : t('settings.manageSubscription')}
                      </Button>
                    }
                  />
                )}
                <Link
                  href="/pricing"
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
                  data-testid="link-view-packages"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t('settings.v2.viewPackages')}</span>
                    <span className="block text-sm text-muted-foreground">{t('settings.v2.viewPackagesDesc')}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </SettingsGroup>

              {user?.email && (
                <SettingsGroup id="account" title={t('settings.v2.credentialsTitle')} icon={Key} testId="group-credentials">
                  <Link
                    href="/account"
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
                    data-testid="button-go-to-account"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t('settings.changePassword')} &amp; {t('settings.changeEmail')}</span>
                      <span className="block text-sm text-muted-foreground">{t('settings.v2.credentialsDesc')}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                </SettingsGroup>
              )}

              <SettingsGroup title={t('settings.v2.parentPinTitle')} description={t('settings.v2.parentPinDesc')} icon={Lock} testId="group-parent-pin">
                <SettingsRow
                  htmlFor="single-device-mode"
                  label={t('settings.singleDeviceMode')}
                  description={familyData?.singleDeviceMode
                    ? t('settings.singleDeviceModeEnabled')
                    : t('settings.singleDeviceModeDisabled')}
                  control={
                    <Switch
                      id="single-device-mode"
                      checked={familyData?.singleDeviceMode ?? false}
                      onCheckedChange={handleToggleSingleDeviceMode}
                      disabled={updateSettingsMutation.isPending}
                      data-testid="switch-single-device-mode"
                    />
                  }
                />
                {familyData?.singleDeviceMode && (
                  <div className="px-4 py-3.5 space-y-3">
                    <p className="text-sm text-muted-foreground">{t('settings.parentPinCodesDesc')}</p>
                    {membersLoading ? (
                      <div className="text-center py-4 text-muted-foreground">
                        {t('settings.loadingMembers')}
                      </div>
                    ) : familyMembers && familyMembers.length > 0 ? (
                      <div className="space-y-2">
                        {familyMembers
                          .filter((m) => m.role === "parent")
                          .map((parent) => (
                            <div
                              key={parent.id}
                              className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-background/40"
                              data-testid={`pin-management-${parent.id}`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <WinnerAvatar memberId={parent.id}>
                                  <Avatar className="h-10 w-10">
                                    <AvatarImage src={getAvatarUrl(parent.activeSkinId, parent.avatarUrl, parent.useCustomAvatar)} alt={parent.displayName} />
                                    <AvatarFallback style={{ backgroundColor: parent.color }}>
                                      {parent.displayName.slice(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                </WinnerAvatar>
                                <div className="min-w-0">
                                  <div className="font-medium truncate">{parent.displayName}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {parent.pinCode ? t('settings.pinSet') : t('settings.noPin')}
                                  </div>
                                </div>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setMemberForPinSetting(parent);
                                  setPinDialogOpen(true);
                                }}
                                data-testid={`button-set-pin-${parent.id}`}
                              >
                                <Key className="h-4 w-4 mr-2" />
                                {parent.pinCode ? t('settings.changePin') : t('settings.setPin')}
                              </Button>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-muted-foreground">
                        {t('settings.noMembersYet')}
                      </div>
                    )}
                  </div>
                )}
              </SettingsGroup>

              {user?.email && (
                <SettingsGroup title={t('settings.deleteAccount', 'Login-Konto löschen')} icon={UserX} tone="danger" testId="group-delete-account">
                  <SettingsRow
                    label={t('settings.v2.deleteAccountLabel')}
                    description={t('settings.deleteAccountDesc', 'Dein Login-Konto dauerhaft löschen. Deine Familienmitglieder und deren Daten bleiben erhalten.')}
                    control={
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => { setDeleteAccountConfirmed(false); setShowDeleteAccountDialog(true); }}
                        disabled={deleteAccountMutation.isPending}
                        data-testid="button-delete-account"
                        className="border-destructive/50 text-destructive"
                      >
                        <UserX className="h-4 w-4 mr-2" />
                        {t('settings.deleteAccount', 'Login-Konto löschen')}
                      </Button>
                    }
                  />
                </SettingsGroup>
              )}
            </>
          )}

          {activeSection === "help" && (
            <>
              <SettingsGroup title={t('settings.onboardingTourTitle', 'Einführungstour')} icon={MapPin} testId="group-tour">
                <SettingsRow
                  label={t('settings.restartTour', 'Tour neu starten')}
                  description={t('settings.onboardingTourDesc', 'Zeigt dir Schritt für Schritt alle wichtigen Funktionen von Little Champs.')}
                  control={
                    <Button
                      variant="outline"
                      data-testid="button-restart-tour"
                      onClick={async () => {
                        try {
                          await apiRequest("DELETE", "/api/auth/user/onboarding-complete");
                          queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
                          setLocation("/");
                        } catch (e) {
                          toast({ title: t('common.error', 'Fehler'), variant: "destructive" });
                        }
                      }}
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      {t('settings.restartTour', 'Tour neu starten')}
                    </Button>
                  }
                />
              </SettingsGroup>

              <SettingsGroup title={t('feedback.title')} icon={Mail} testId="group-feedback">
                <SettingsRow
                  label={t('feedback.description')}
                  description="info@littlechamps.net"
                  control={
                    <Button asChild data-testid="button-send-feedback">
                      <a href={FEEDBACK_MAILTO}>
                        <Mail className="h-4 w-4 mr-2" />
                        {t('feedback.button')}
                      </a>
                    </Button>
                  }
                />
              </SettingsGroup>

              <SettingsGroup title={t('settings.aboutLittleChamps')} icon={Globe2} testId="group-about">
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
                  onClick={() => void openExternalUrl("https://littlechamps.net")}
                  data-testid="link-settings-website"
                >
                  <Globe2 className="h-4 w-4 shrink-0 text-primary" />
                  <span className="flex-1 font-semibold">{t('settings.visitWebsite')}</span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
                  onClick={() => void openExternalUrl("https://www.instagram.com/littlechampsapp/")}
                  data-testid="link-settings-instagram"
                >
                  <Instagram className="h-4 w-4 shrink-0 text-primary" />
                  <span className="flex-1 font-semibold">{t('settings.visitInstagram')}</span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              </SettingsGroup>

              <div className="flex justify-center gap-6 pt-1 pb-4">
                <a
                  href="/privacy"
                  data-testid="link-settings-privacy"
                  className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                >
                  {t('landing.footer.privacy')}
                </a>
                <a
                  href="/impressum"
                  data-testid="link-settings-impressum"
                  className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                >
                  {t('landing.footer.imprint')}
                </a>
              </div>
            </>
          )}
        </div>
          </main>
        </div>
      </div>

      {/* Add Member Dialog */}
      {member && (
        <AddMemberDialog
          open={addMemberDialogOpen}
          onOpenChange={setAddMemberDialogOpen}
          onSubmit={(data) => addMemberMutation.mutate(data)}
          isSubmitting={addMemberMutation.isPending}
          familyName={member.familyName}
        />
      )}

      {/* Edit Member Dialog */}
      {memberToEdit && (
        <EditMemberDialog
          open={editMemberDialogOpen}
          onOpenChange={setEditMemberDialogOpen}
          member={familyMembers?.find(m => m.id === memberToEdit.id) ?? memberToEdit}
          onSubmit={(memberId, data) => editMemberMutation.mutate({ memberId, data })}
          isSubmitting={editMemberMutation.isPending}
          allowRoleEdit={realMember?.role === "parent"}
          deviceLinkRestricted={(familyMembers?.find(m => m.id === memberToEdit.id) ?? memberToEdit).hasActiveDeviceSessions === true}
        />
      )}

      {realMember?.role === "parent" && (
        <MemberPauseDialog
          open={memberPauseDialogOpen}
          onOpenChange={setMemberPauseDialogOpen}
          members={familyMembers ?? []}
          overLimitCount={Math.max(0, activeMemberCount - activeMemberLimit)}
          maxMembersForTier={activeMemberLimit}
          currentMemberId={realMember.id}
          family={familyData}
        />
      )}

      {/* Trial Activated Dialog */}
      <AlertDialog open={trialActivatedDialogOpen} onOpenChange={setTrialActivatedDialogOpen}>
        <AlertDialogContent data-testid="dialog-trial-activated">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('trial.modalTitle')}</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>{t('trial.modalDesc')}</p>
              <p className="text-sm font-medium text-foreground">{t('trial.modalNoCreditCard')}</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setTrialActivatedDialogOpen(false)} data-testid="button-close-trial">
              {t('trial.modalCta')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Join Code Alert Dialog */}
      <AlertDialog open={!!newMemberJoinCode} onOpenChange={() => setNewMemberJoinCode(null)}>
        <AlertDialogContent data-testid="dialog-join-code">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('settings.memberAddedTitle')}</AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <p>
                {t('settings.memberAddedInstructions')}
              </p>
              <div className="bg-primary/10 p-4 rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">{t('settings.joinCodeLabel')}</p>
                <p className="text-3xl font-bold tracking-wider text-primary" data-testid="text-join-code">
                  {newMemberJoinCode}
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                {t('settings.joinCodeOnce')}
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setNewMemberJoinCode(null)} data-testid="button-close-join-code">
              {t('common.gotIt')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!memberToDelete} onOpenChange={() => setMemberToDelete(null)}>
        <AlertDialogContent data-testid="dialog-delete-member">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('settings.removeMemberTitle', { name: memberToDelete?.displayName })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('settings.removeMemberConfirm', { name: memberToDelete?.displayName })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              onClick={() => setMemberToDelete(null)}
              data-testid="button-cancel-delete"
            >
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => memberToDelete && deleteMemberMutation.mutate(memberToDelete.id)}
              disabled={deleteMemberMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteMemberMutation.isPending ? t('settings.removing') : t('settings.removeMemberButton')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* PIN Code Dialog */}
      <AlertDialog open={pinDialogOpen} onOpenChange={setPinDialogOpen}>
        <AlertDialogContent data-testid="dialog-set-pin">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {memberForPinSetting?.pinCode ? t('settings.changePin') : t('settings.setPinTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('settings.setPinDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="pin-input">{t('settings.enterPin')}</Label>
              <Input
                id="pin-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                value={newPin}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^0-9]/g, '');
                  setNewPin(value);
                }}
                placeholder={t('settings.pinPlaceholder')}
                className="text-center text-2xl tracking-widest font-mono"
                data-testid="input-pin-code"
              />
            </div>
          </div>
          <AlertDialogFooter>
            {memberForPinSetting?.pinCode && (
              <Button
                variant="destructive"
                onClick={() => {
                  if (memberForPinSetting) {
                    setPinMutation.mutate({ memberId: memberForPinSetting.id, pinCode: "" });
                  }
                }}
                disabled={setPinMutation.isPending}
                data-testid="button-clear-pin"
              >
                {t('settings.removePin')}
              </Button>
            )}
            <AlertDialogCancel
              onClick={() => {
                setPinDialogOpen(false);
                setNewPin("");
                setMemberForPinSetting(null);
              }}
              disabled={setPinMutation.isPending}
              data-testid="button-cancel-pin"
            >
              {t('settings.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (memberForPinSetting && newPin.length === 4) {
                  setPinMutation.mutate({ memberId: memberForPinSetting.id, pinCode: newPin });
                }
              }}
              disabled={setPinMutation.isPending || newPin.length !== 4}
              data-testid="button-save-pin"
            >
              {setPinMutation.isPending ? t('settings.saving') : t('settings.savePin')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Factory Reset Confirmation Dialog */}
      <AlertDialog
        open={showFactoryResetDialog}
        onOpenChange={(open) => {
          setShowFactoryResetDialog(open);
          if (!open) setFactoryResetConfirmation("");
        }}
      >
        <AlertDialogContent
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
          data-testid="dialog-factory-reset"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">{t('settings.resetConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-muted-foreground">
                <p className="font-semibold text-foreground">
                  {t('settings.resetConfirmMessage')}
                </p>
                <p>
                  <strong>{t('settings.whatDeleted')}</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>{t('settings.allTasks')}</li>
                  <li>{t('settings.allRewardsRequests')}</li>
                  <li>{t('settings.allPoints')}</li>
                  <li>{t('settings.allSkins')}</li>
                  <li>{t('settings.allMedals')}</li>
                  <li>{t('settings.allHistory')}</li>
                  <li>{t('settings.googleCalendarReset')}</li>
                </ul>
                <p>
                  <strong>{t('settings.whatCreated')}</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>{t('settings.defaultTask1')}</li>
                  <li>{t('settings.defaultTask2')}</li>
                  <li>{t('settings.defaultTask3')}</li>
                </ul>
                <p>
                  <strong>{t('settings.whatKept')}</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>{t('settings.familyNameKept', { name: member?.familyName })}</li>
                  <li>{t('settings.membersKept')}</li>
                </ul>
                <p className="font-semibold text-destructive">
                  {t('settings.resetAbsoluteSure')}
                </p>
                <div className="space-y-2 text-left">
                  <Label htmlFor="factory-reset-confirmation" className="text-foreground">
                    {t('settings.confirmReset', { name: member?.familyName })}
                  </Label>
                  <Input
                    id="factory-reset-confirmation"
                    value={factoryResetConfirmation}
                    onChange={(event) => setFactoryResetConfirmation(event.target.value)}
                    onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
                    placeholder={member?.familyName || ""}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={factoryResetMutation.isPending}
                    data-testid="input-factory-reset-confirmation"
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              onClick={() => setShowFactoryResetDialog(false)}
              data-testid="button-cancel-reset"
              disabled={factoryResetMutation.isPending}
            >
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                if (!member?.familyName || !isValidFactoryResetConfirmation(factoryResetConfirmation, member.familyName)) {
                  event.preventDefault();
                  return;
                }
                factoryResetMutation.mutate(factoryResetConfirmation);
              }}
              disabled={
                factoryResetMutation.isPending ||
                !member?.familyName ||
                !isValidFactoryResetConfirmation(factoryResetConfirmation, member.familyName)
              }
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-reset"
            >
              {factoryResetMutation.isPending ? t('settings.resetting') : t('settings.yesResetEverything')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Account Deletion Confirmation Dialog */}
      <AlertDialog open={showDeleteAccountDialog} onOpenChange={(open) => { setShowDeleteAccountDialog(open); if (!open) setDeleteAccountConfirmed(false); }}>
        <AlertDialogContent data-testid="dialog-delete-account" onOpenAutoFocus={(e) => e.preventDefault()}>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">
              {t('settings.deleteAccount', 'Login-Konto löschen')}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
              <p>{t('settings.deleteAccountConfirmDesc', 'Dein Login-Konto wird dauerhaft gelöscht. Du kannst dich danach nicht mehr mit dieser E-Mail-Adresse anmelden.')}</p>
              <p className="text-sm">{t('settings.deleteAccountDataKept', 'Deine Familienmitglieder, Aufgaben und Punkte bleiben erhalten — nur der Zugang über dieses Konto wird entfernt.')}</p>
              <label className="flex items-start gap-3 pt-1 cursor-pointer" data-testid="checkbox-delete-account-confirm">
                <input
                  type="checkbox"
                  checked={deleteAccountConfirmed}
                  onChange={(e) => setDeleteAccountConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-destructive cursor-pointer"
                />
                <span className="text-sm font-semibold text-foreground">
                  {t('settings.deleteAccountCheckbox', 'Ich verstehe, dass mein Login-Konto dauerhaft gelöscht wird.')}
                </span>
              </label>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => { setShowDeleteAccountDialog(false); setDeleteAccountConfirmed(false); }}
              disabled={deleteAccountMutation.isPending}
              data-testid="button-cancel-delete-account"
            >
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAccountMutation.mutate()}
              disabled={deleteAccountMutation.isPending || !deleteAccountConfirmed}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-account"
            >
              {deleteAccountMutation.isPending ? t('common.loading') : t('settings.deleteAccount', 'Konto löschen')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Member Onboarding Help Modal */}
      <MemberOnboardingModal
        open={memberOnboardingOpen}
        onClose={() => setMemberOnboardingOpen(false)}
        joinCode={familyData?.joinCode ?? undefined}
        fromSettings
      />

      {/* Device Link Dialog */}
      <DeviceLinkDialog
        member={memberForDeviceLink}
        open={deviceLinkDialogOpen}
        onOpenChange={setDeviceLinkDialogOpen}
      />
      <TvApproveDialog open={tvApproveDialogOpen} onOpenChange={setTvApproveDialogOpen} />
    </div>
  );
}
