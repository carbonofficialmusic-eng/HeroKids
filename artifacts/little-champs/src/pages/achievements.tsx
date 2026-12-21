import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowLeft, ChevronLeft, Trophy, Star, Award, TrendingUp, Flame, History, Sparkles, Gift, Coins, Shield, Lock } from "lucide-react";
import { useLocation, Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { FamilyMember } from "@shared/schema";
import { hasFeature, type SubscriptionTier } from "@shared/tier-config";
import { isNativePlatform } from "@/lib/platform";
import { ACHIEVEMENT_BADGES } from "@/lib/achievement-badges";
import { LegacyChrome } from "@/components/fokus/fokus-embed";

// Debounced input component for text fields
function DebouncedInput({ 
  value, 
  onChange, 
  delay = 800,
  ...props 
}: { 
  value: string; 
  onChange: (value: string) => void; 
  delay?: number;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>) {
  const [localValue, setLocalValue] = useState(value);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      onChange(newValue);
    }, delay);
  }, [onChange, delay]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return <Input value={localValue} onChange={handleChange} {...props} />;
}

// Debounced number input component
function DebouncedNumberInput({ 
  value, 
  onChange, 
  delay = 800,
  ...props 
}: { 
  value: number; 
  onChange: (value: number) => void; 
  delay?: number;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const [localValue, setLocalValue] = useState(String(value));
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(String(value));
  }, [value]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      const numValue = parseInt(newValue) || 0;
      onChange(numValue);
    }, delay);
  }, [onChange, delay]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return <Input type="number" value={localValue} onChange={handleChange} {...props} />;
}

interface AchievementDefinition {
  id: string;
  familyName: string;
  type: "first_weekly_finisher" | "weekly_leaderboard" | "monthly_leaderboard" | "perfect_week" | "lifetime_milestone" | "task_streak" | "star_collector" | "legacy_collector";
  slug: string;
  title: string;
  description: string;
  bonusPoints: number;
  rewardType: "points" | "custom";
  customReward: string | null;
  isActive: boolean;
  config: Record<string, any>;
}

interface AchievementAward {
  id: string;
  achievementDefinitionId: string;
  memberId: string;
  bonusPoints: number;
  rewardType: "points" | "custom";
  customReward: string | null;
  awardedAt: Date;
  achievementDefinition: AchievementDefinition;
  member: {
    displayName: string;
    color: string;
  };
}

export default function Achievements() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Fetch current family member
  const { data: member } = useQuery<FamilyMember>({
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

  // Fetch family data for tier check
  const { data: familyData } = useQuery<{ subscriptionTier?: string; trialEndsAt?: string | null }>({
    queryKey: ["/api/families/current"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch achievement definitions — always fresh on mount so new entries are never missed
  const { data: achievements = [], isLoading } = useQuery<AchievementDefinition[]>({
    queryKey: ["/api/achievements"],
    enabled: !!member,
    staleTime: 0,
    refetchOnMount: "always",
  });

  // Fetch achievement awards
  const { data: awards = [], isLoading: awardsLoading } = useQuery<AchievementAward[]>({
    queryKey: ["/api/achievements/awards"],
    enabled: !!member,
    staleTime: 0,
    refetchOnMount: "always",
  });

  // Seed default achievements mutation
  const seedAchievementsMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/achievements/seed", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/achievements"] });
      toast({
        title: t("achievements.seeded"),
        description: t("achievements.seededSuccessfully"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("error"),
        description: error?.message || t("achievements.failedToSeed"),
        variant: "destructive",
      });
    },
  });

  // Update achievement mutation with optimistic updates for instant UI response
  const updateAchievementMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<AchievementDefinition> }) => {
      return await apiRequest("PATCH", `/api/achievements/${id}`, data);
    },
    onMutate: async ({ id, data }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["/api/achievements"] });
      
      // Snapshot previous value
      const previousAchievements = queryClient.getQueryData<AchievementDefinition[]>(["/api/achievements"]);
      
      // Optimistically update the cache immediately
      queryClient.setQueryData<AchievementDefinition[]>(["/api/achievements"], (old) => {
        if (!old) return old;
        return old.map((achievement) =>
          achievement.id === id ? { ...achievement, ...data } : achievement
        );
      });
      
      return { previousAchievements };
    },
    onError: (_error, _variables, context) => {
      // Rollback on error
      if (context?.previousAchievements) {
        queryClient.setQueryData(["/api/achievements"], context.previousAchievements);
      }
      toast({
        title: t("error"),
        description: t("achievements.failedToUpdate"),
        variant: "destructive",
      });
    },
    onSettled: () => {
      // Refetch after mutation settles to ensure sync
      queryClient.invalidateQueries({ queryKey: ["/api/achievements"] });
    },
  });

  const isParent = realMember?.role === "parent";
  const isOnTrial = !!(familyData?.trialEndsAt && new Date(familyData.trialEndsAt) > new Date());
  const hasAchievementsFeature = hasFeature(familyData?.subscriptionTier as SubscriptionTier || "free", "achievements") || isOnTrial;

  if (!isParent) {
    return (
      <div className="lc-bonus-settings-page min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>{t("achievements.accessDenied")}</CardTitle>
            <CardDescription>
              {t("achievements.onlyParents")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/dashboard")} className="w-full" data-testid="button-back">
              {t("goBack")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasAchievementsFeature && !!familyData) {
    return (
      <div className="lc-bonus-settings-page min-h-screen flex items-center justify-center p-4" style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}>
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-3">
              <div className="p-4 bg-muted rounded-full">
                <Lock className="h-8 w-8 text-muted-foreground" />
              </div>
            </div>
            <CardTitle className="flex items-center justify-center gap-2">
              <Trophy className="h-5 w-5" />
              {t("achievements.title")}
            </CardTitle>
            <CardDescription>
              Bonus-Belohnungen und Achievements sind ab dem <strong>Family-Abo</strong> verfügbar. Belohne deine Kinder für besondere Leistungen.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/pricing">
              <Button className="w-full" data-testid="button-achievements-upgrade">
                <Lock className="h-4 w-4 mr-2" />
                Jetzt upgraden
              </Button>
            </Link>
            <Button variant="outline" className="w-full" onClick={() => setLocation("/dashboard")} data-testid="button-back">
              {t("goBack")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getAchievementIcon = (type: string) => {
    switch (type) {
      case "first_weekly_finisher":
        return <Star className="h-5 w-5" />;
      case "weekly_leaderboard":
        return <Trophy className="h-5 w-5" />;
      case "perfect_week":
        return <Award className="h-5 w-5" />;
      case "lifetime_milestone":
        return <TrendingUp className="h-5 w-5" />;
      case "task_streak":
        return <Flame className="h-5 w-5" />;
      case "star_collector":
        return <Sparkles className="h-5 w-5" />;
      case "monthly_leaderboard":
        return <Trophy className="h-5 w-5" />;
      case "legacy_collector":
        return <Shield className="h-5 w-5" />;
      default:
        return <Trophy className="h-5 w-5" />;
    }
  };

  return (
    <div className="lc-bonus-settings-page lc-achievements-page min-h-screen p-4 md:p-6 pb-20" style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))', paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
      <div className="lc-bonus-settings-shell max-w-4xl mx-auto space-y-6">
        {/* Header — matches my-achievements.tsx */}
        <LegacyChrome>
          <div className="relative flex min-h-16 items-center justify-center" data-testid="bonus-settings-header">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation("/")}
              data-testid="button-back"
              className="lc-back-pill absolute left-0"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              {t("common.back", "Zurück")}
            </Button>
            <div className="h-16 w-16 flex items-center justify-center flex-shrink-0">
              <img src="/nav-icons/bonus.png" alt={t("achievements.title")} className="w-full h-full object-contain drop-shadow-lg" />
            </div>
            <h1 className="sr-only">{t("achievements.title")}</h1>
          </div>
        </LegacyChrome>

        <div className="max-w-xl mx-auto space-y-6">
        {/* Tabs for Configuration and History */}
        <Tabs defaultValue="configure" className="lc-bonus-settings-tabs w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="configure" data-testid="tab-configure">
              <Trophy className="h-4 w-4 mr-2" />
              {t("achievements.configure")}
            </TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">
              <History className="h-4 w-4 mr-2" />
              {t("achievements.awardHistory")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="configure" className="space-y-4 mt-6">
            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              </div>
            ) : (
              <div className="space-y-4">
            {[...achievements].sort((a, b) => {
              const typeOrder: Record<string, number> = {
                "perfect_week": 0,
                "weekly_leaderboard": 1,
                "monthly_leaderboard": 2,
                "task_streak": 3,
                "lifetime_milestone": 4,
                "star_collector": 5,
                "legacy_collector": 6,
                "first_weekly_finisher": 7,
              };
              const typeDiff = (typeOrder[a.type] ?? 99) - (typeOrder[b.type] ?? 99);
              if (typeDiff !== 0) return typeDiff;
              // For lifetime_milestone: sort by threshold ascending (500, 1000, 2000)
              if (a.type === "lifetime_milestone" && b.type === "lifetime_milestone") {
                const aThreshold = (a.config as any)?.threshold ?? 0;
                const bThreshold = (b.config as any)?.threshold ?? 0;
                return aThreshold - bThreshold;
              }
              // For task_streak: sort by days ascending (7, 14, 30)
              if (a.type === "task_streak" && b.type === "task_streak") {
                const aDays = (a.config as any)?.days ?? 0;
                const bDays = (b.config as any)?.days ?? 0;
                return aDays - bDays;
              }
              return a.slug.localeCompare(b.slug);
            }).map((achievement) => (
              <div
                key={achievement.id}
                data-testid={`achievement-card-${achievement.slug}`}
                className={`lc-achievement-page-card relative rounded-2xl border bg-gradient-to-br from-indigo-900/80 via-purple-900/80 to-violet-900/80 border-violet-500/40 shadow-xl shadow-violet-500/10 overflow-hidden transition-opacity ${!achievement.isActive ? "opacity-75" : ""}`}
              >
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                <div className="lc-achievement-page-inner p-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {ACHIEVEMENT_BADGES[achievement.slug] ? (
                        <img
                          src={ACHIEVEMENT_BADGES[achievement.slug]}
                          alt=""
                          className="h-14 w-14 flex-shrink-0 object-contain drop-shadow-md"
                        />
                      ) : (
                        <div className="relative flex-shrink-0 w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 border border-violet-400/20 flex items-center justify-center shadow-inner overflow-hidden text-violet-300">
                          {getAchievementIcon(achievement.type)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-base text-white truncate" style={{ fontFamily: "Fredoka, sans-serif" }}>
                            {t(`achievements.title_${achievement.slug}`)}
                          </h3>
                          {!achievement.isActive && (
                            <Badge variant="secondary" className="text-xs">
                              {t("achievements.inactive")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                          {t(`achievements.desc_${achievement.slug}`)}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={achievement.isActive}
                      onCheckedChange={(checked) => {
                        updateAchievementMutation.mutate({
                          id: achievement.id,
                          data: { isActive: checked },
                        });
                      }}
                      className="shrink-0 mt-1"
                      data-testid={`switch-${achievement.slug}-active`}
                    />
                  </div>

                  <div className="space-y-3.5 border-t border-violet-500/20 pt-3.5">
                    {/* Reward Type Selection */}
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2 block">
                        {t("achievements.rewardType")}
                      </Label>
                      <RadioGroup
                        value={achievement.rewardType || "points"}
                        onValueChange={(value: "points" | "custom") => {
                          updateAchievementMutation.mutate({
                            id: achievement.id,
                            data: { rewardType: value },
                          });
                        }}
                        disabled={!achievement.isActive}
                        className="flex flex-wrap gap-4"
                        data-testid={`radio-${achievement.slug}-reward-type`}
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="points" id={`points-${achievement.id}`} />
                          <Label htmlFor={`points-${achievement.id}`} className="flex items-center gap-1 cursor-pointer text-sm">
                            <Coins className="h-4 w-4 text-primary" />
                            {t("achievements.rewardTypePoints")}
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="custom" id={`custom-${achievement.id}`} />
                          <Label htmlFor={`custom-${achievement.id}`} className="flex items-center gap-1 cursor-pointer text-sm">
                            <Gift className="h-4 w-4 text-primary" />
                            {t("achievements.rewardTypeCustom")}
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>

                    {/* Points Input (shown when reward type is points) */}
                    {(achievement.rewardType === "points" || !achievement.rewardType) && (
                      <div className="flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <Label htmlFor={`bonus-${achievement.id}`} className="text-xs font-semibold text-muted-foreground">
                            {t("achievements.bonusPoints")}
                          </Label>
                          <div className="flex items-center gap-2 mt-1.5">
                            <DebouncedNumberInput
                              id={`bonus-${achievement.id}`}
                              min={0}
                              step={10}
                              value={achievement.bonusPoints}
                              onChange={(value) => {
                                updateAchievementMutation.mutate({
                                  id: achievement.id,
                                  data: { bonusPoints: value },
                                });
                              }}
                              disabled={!achievement.isActive}
                              className="w-28"
                              data-testid={`input-${achievement.slug}-bonus`}
                            />
                            <span className="text-sm text-muted-foreground">{t("points")}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-2xl font-bold text-violet-300" style={{ fontFamily: "Fredoka, sans-serif" }}>
                            +{achievement.bonusPoints}
                          </div>
                          <div className="text-[11px] text-muted-foreground uppercase tracking-wide">
                            {t("achievements.reward")}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Custom Reward Input (shown when reward type is custom) */}
                    {achievement.rewardType === "custom" && (
                      <div className="flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <Label htmlFor={`custom-reward-${achievement.id}`} className="text-xs font-semibold text-muted-foreground">
                            {t("achievements.customRewardLabel")}
                          </Label>
                          <DebouncedInput
                            id={`custom-reward-${achievement.id}`}
                            type="text"
                            placeholder={t("achievements.customRewardPlaceholder")}
                            value={achievement.customReward || ""}
                            delay={2000}
                            onChange={(value) => {
                              updateAchievementMutation.mutate({
                                id: achievement.id,
                                data: { customReward: value },
                              });
                            }}
                            disabled={!achievement.isActive}
                            className="mt-1.5"
                            data-testid={`input-${achievement.slug}-custom-reward`}
                          />
                        </div>
                        <div className="text-right shrink-0">
                          <div className="flex items-center justify-end gap-1.5">
                            <Gift className="h-5 w-5 text-violet-300" />
                          </div>
                          <div className="text-[11px] text-muted-foreground uppercase tracking-wide mt-0.5">
                            {t("achievements.customReward")}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

                {achievements.length === 0 && (
                  <Card className="lc-empty-state">
                    <CardContent className="py-12 text-center space-y-6">
                      <div className="flex justify-center">
                        <div className="rounded-full bg-primary/10 p-6">
                          <Sparkles className="lc-empty-state-icon h-12 w-12 text-primary" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h3 className="lc-empty-state-title text-xl font-semibold">{t("achievements.noAchievements")}</h3>
                        <p className="lc-empty-state-description text-muted-foreground max-w-md mx-auto">
                          {t("achievements.startWithDefaults")}
                        </p>
                      </div>
                      <Button 
                        onClick={() => seedAchievementsMutation.mutate()}
                        disabled={seedAchievementsMutation.isPending}
                        size="lg"
                        data-testid="button-seed-achievements"
                        className="mx-auto"
                      >
                        {seedAchievementsMutation.isPending ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-background mr-2"></div>
                            {t("achievements.creating")}
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            {t("achievements.createDefaults")}
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4 mt-6">
            {awardsLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              </div>
            ) : awards.length > 0 ? (
              <div className="space-y-3">
                {awards.map((award) => (
                  <div
                    key={award.id}
                    data-testid={`award-${award.id}`}
                    className="lc-achievement-page-card relative rounded-2xl border bg-gradient-to-br from-indigo-900/80 via-purple-900/80 to-violet-900/80 border-violet-500/40 shadow-xl shadow-violet-500/10 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                    <div className="lc-achievement-page-inner p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {ACHIEVEMENT_BADGES[award.achievementDefinition.slug] ? (
                          <img
                            src={ACHIEVEMENT_BADGES[award.achievementDefinition.slug]}
                            alt=""
                            className="h-12 w-12 flex-shrink-0 object-contain drop-shadow-md"
                          />
                        ) : (
                          <div className="p-2 rounded-xl bg-violet-500/20 text-violet-300 shrink-0">
                            {award.rewardType === "custom" ? <Gift className="h-5 w-5" /> : <Trophy className="h-5 w-5" />}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-bold text-base text-white truncate" style={{ fontFamily: "Fredoka, sans-serif" }}>
                            {award.achievementDefinition.title}
                          </h3>
                          <div className="text-sm text-muted-foreground">
                            {t("achievements.earnedBy")} <span className="font-medium" style={{ color: award.member.color }}>{award.member.displayName}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {award.rewardType === "custom" && award.customReward ? (
                          <div className="text-sm font-semibold text-violet-300 flex items-center gap-1 justify-end">
                            <Gift className="h-4 w-4" />
                            {award.customReward}
                          </div>
                        ) : (
                          <div className="text-lg font-bold text-violet-300" style={{ fontFamily: "Fredoka, sans-serif" }}>
                            +{award.bonusPoints}
                          </div>
                        )}
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(award.awardedAt), "MMM d, yyyy")}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Card className="lc-empty-state">
                <CardContent className="py-12 text-center">
                  <History className="lc-empty-state-icon h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="lc-empty-state-description text-muted-foreground">{t("achievements.noAwards")}</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Info Card */}
        <div className="lc-achievement-page-card relative rounded-2xl border bg-gradient-to-br from-indigo-900/80 via-purple-900/80 to-violet-900/80 border-violet-500/40 shadow-xl shadow-violet-500/10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
          <div className="lc-achievement-page-inner p-4 space-y-2">
            <h3 className="text-base font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif" }}>
              {t("achievements.howItWorks")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("achievements.howItWorksDesc")}
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground pt-1">
              <li>{t("achievements.weeklyLeaderboard")}</li>
              <li>{t("achievements.perfectWeek")}</li>
              <li>{t("achievements.lifetimeMilestones")}</li>
              <li>{t("achievements.taskStreaks")}</li>
            </ul>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
