import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useWebSocket } from "@/hooks/useWebSocket";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  Plus, 
  TrendingUp, 
  Users, 
  Calendar,
  Check,
  CheckCircle2,
  Coins,
  Info,
  Trophy,
  Trash2,
  Pencil,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  BarChart3,
  Lock,
  Vote,
} from "lucide-react";
import { isNativePlatform } from "@/lib/platform";
import { Link, useSearch } from "wouter";
import { useFamilyPolls, useFamilyPollMutations } from "@/hooks/use-family-polls";
import { FamilyPollsSection } from "@/components/family-polls-section";
import { FamilyPollCard, usePollOptionLabel } from "@/components/family-poll-card";
import { pollOutcome } from "@/lib/family-polls";
import { FamilyOverviewSection } from "@/components/family-overview-section";
import { FamilyPollDialog } from "@/components/family-poll-dialog";
import type { FamilyPollView } from "@shared/family-polls";
import familyGoalsIcon from "@assets/family-goals-icon.png";
import type { FamilyGoal, GoalContribution, FamilyMember, Family } from "@shared/schema";
import { FamilyGoalDialog } from "@/components/family-goal-dialog";
import { hasFeature, type SubscriptionTier } from "@shared/tier-config";
import "./family-goals-overview.css";
import { LegacyChrome } from "@/components/fokus/fokus-embed";

type FamilyGoalWithContributions = FamilyGoal & {
  contributions: GoalContribution[];
  currentPeriod: string;
};

export default function FamilyGoals() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<FamilyGoal | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<FamilyGoalWithContributions | null>(null);
  const [historyOpenGoals, setHistoryOpenGoals] = useState<Record<string, boolean>>({});

  const { data: member } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  useWebSocket(member?.familyName || null);

  const { data: familyMembers = [] } = useQuery<FamilyMember[]>({
    queryKey: ["/api/family-members"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const { data: familyData } = useQuery<Family>({
    queryKey: ["/api/families/current"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const isOnTrial = !!(familyData?.trialEndsAt && new Date(familyData.trialEndsAt) > new Date());
  const hasGoalsFeature = hasFeature(familyData?.subscriptionTier as SubscriptionTier || "free", "familyGoals") || isOnTrial;

  const { data: goals = [], isLoading } = useQuery<FamilyGoalWithContributions[]>({
    queryKey: ["/api/family-goals"],
    enabled: !!member && hasGoalsFeature,
    staleTime: 5 * 60 * 1000,
  });

  const familyPolls = useFamilyPolls(member);
  const { create: createPollMutation, remove: removePollMutation } = useFamilyPollMutations();
  const formatPollOptionLabel = usePollOptionLabel();
  const [selectedCompletedGoal, setSelectedCompletedGoal] = useState<FamilyGoalWithContributions | null>(null);
  const [selectedClosedPoll, setSelectedClosedPoll] = useState<FamilyPollView | null>(null);
  const [pollDialogOpen, setPollDialogOpen] = useState(false);
  const search = useSearch();
  useEffect(() => {
    if (member?.role !== "parent" || !hasGoalsFeature) return;
    const create = new URLSearchParams(search).get("create");
    if (create === "goal") setCreateDialogOpen(true);
    if (create === "poll") setPollDialogOpen(true);
  }, [search, member?.role, hasGoalsFeature]);

  // Fetch full contribution history for each active goal
  const activeGoalIds = goals.filter(g => g.isActive).map(g => g.id);
  const contributionHistories = useQuery<Record<string, GoalContribution[]>>({
    queryKey: ["/api/family-goals/all-contributions", activeGoalIds.join(",")],
    enabled: !!member && activeGoalIds.length > 0,
    queryFn: async () => {
      const results: Record<string, GoalContribution[]> = {};
      await Promise.all(
        activeGoalIds.map(async (id) => {
          const res = await apiRequest("GET", `/api/family-goals/${id}/contributions`);
          results[id] = await res.json();
        })
      );
      return results;
    },
    staleTime: 5 * 60 * 1000,
  });

  const createGoalMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/family-goals", data);
      return res.json() as Promise<FamilyGoal>;
    },
    onSuccess: (newGoal) => {
      queryClient.setQueryData<FamilyGoalWithContributions[]>(
        ["/api/family-goals"],
        (old = []) => [
          ...old,
          { ...newGoal, contributions: [], currentPeriod: getCurrentPeriod(newGoal.contributionPeriod) },
        ]
      );
      queryClient.invalidateQueries({ queryKey: ["/api/family-goals"] });
      setCreateDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: t("errors.error"),
        description: error.message || t("familyGoals.errorCreateGoal"),
        variant: "destructive",
      });
    },
  });

  const contributeMutation = useMutation({
    mutationFn: async (goalId: string) => {
      return await apiRequest("POST", `/api/family-goals/${goalId}/contribute`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-goals/all-contributions"] });
    },
    onError: (error: any) => {
      toast({
        title: t("errors.error"),
        description: error.message || t("familyGoals.errorContribute"),
        variant: "destructive",
      });
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await apiRequest("PUT", `/api/family-goals/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-goals"] });
      setEditDialogOpen(false);
      setGoalToEdit(null);
    },
    onError: (error: any) => {
      toast({
        title: t("errors.error"),
        description: error.message || "Fehler beim Aktualisieren des Ziels.",
        variant: "destructive",
      });
    },
  });

  const deleteGoalMutation = useMutation({
    mutationFn: async (goalId: string) => {
      return await apiRequest("DELETE", `/api/family-goals/${goalId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] });
      setDeleteDialogOpen(false);
      setGoalToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: t("errors.error"),
        description: error.message || t("familyGoals.errorDeleteGoal"),
        variant: "destructive",
      });
    },
  });

  const getMemberById = (memberId: string) => {
    return familyMembers.find((m) => m.id === memberId);
  };

  const calculateProgress = (goal: FamilyGoal) => {
    return Math.min((goal.currentPoints / goal.targetPoints) * 100, 100);
  };

  const formatPeriod = (period: string, contributionPeriod: "weekly" | "monthly") => {
    if (contributionPeriod === "weekly") {
      const parts = period.split("-W");
      return t("familyGoals.weekFormat", { week: parts[1], year: parts[0] });
    } else {
      const parts = period.split("-");
      const monthIndex = parseInt(parts[1]) - 1;
      return t("familyGoals.monthFormat", { month: t(`common.monthsShort.${monthIndex}`), year: parts[0] });
    }
  };

  const getCurrentPeriod = (contributionPeriod: "weekly" | "monthly") => {
    const now = new Date();
    if (contributionPeriod === "weekly") {
      const weekNumber = Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 604800000);
      return `${now.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
    } else {
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
  };

  const getNextContributionDate = (contributionPeriod: "weekly" | "monthly") => {
    const now = new Date();
    if (contributionPeriod === "weekly") {
      const daysUntilMonday = (8 - now.getDay()) % 7 || 7;
      const nextMonday = new Date(now);
      nextMonday.setDate(now.getDate() + daysUntilMonday);
      return nextMonday.toLocaleDateString();
    } else {
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      return nextMonth.toLocaleDateString();
    }
  };

  const hasContributedThisPeriod = (goal: FamilyGoalWithContributions) => {
    if (!member || !goal.contributions) return false;
    return goal.contributions.some(c => c.memberId === member.id);
  };

  // Group contributions by period for the history view
  const getContributionsByPeriod = (goalId: string) => {
    const history = contributionHistories.data?.[goalId] || [];
    const grouped: Record<string, GoalContribution[]> = {};
    for (const c of history) {
      if (!grouped[c.period]) grouped[c.period] = [];
      grouped[c.period].push(c);
    }
    // Sort periods descending (newest first)
    return Object.entries(grouped).sort(([a], [b]) => b.localeCompare(a));
  };

  const toggleHistoryOpen = (goalId: string) => {
    setHistoryOpenGoals(prev => ({ ...prev, [goalId]: !prev[goalId] }));
  };


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">{t("familyGoals.loading")}</div>
      </div>
    );
  }

  const activeGoals = goals.filter((goal) => goal.isActive);
  const completedGoals = goals.filter((goal) => !goal.isActive && goal.completedAt);
  const RECENT_CLOSED_POLL_WINDOW_MS = 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const isRecentlyClosedPoll = (poll: FamilyPollView) => {
    if (!poll.closedAt) return false;
    const closedMs = Date.parse(poll.closedAt);
    return Number.isFinite(closedMs) && nowMs - closedMs < RECENT_CLOSED_POLL_WINDOW_MS;
  };
  const openPolls = familyPolls.polls.filter((poll) => !poll.closedAt);
  const recentlyClosedPolls = familyPolls.polls.filter(isRecentlyClosedPoll);
  const featuredPolls = [...openPolls, ...recentlyClosedPolls];
  const archivedClosedPolls = familyPolls.polls.filter(
    (poll) => Boolean(poll.closedAt) && !isRecentlyClosedPoll(poll),
  );

  return (
    <div className="lc-family-goals-page min-h-screen p-6" style={{ paddingTop: 'calc(1.5rem + env(safe-area-inset-top))', paddingLeft: 'max(1.5rem, env(safe-area-inset-left))', paddingRight: 'max(1.5rem, env(safe-area-inset-right))' }}>
      <div className="lc-family-goals-container max-w-4xl mx-auto space-y-6">
        <div className="lc-family-goals-overview-header">
          <LegacyChrome>
          <Button variant="outline" size="sm" asChild className="lc-back-pill" data-testid="button-back-family-goals">
            <Link href={member?.role === "parent" ? "/dashboard" : "/kid-dashboard"}>
              <ArrowLeft className="h-4 w-4 shrink-0" />
              {t("common.back", "Zurück")}
            </Link>
          </Button>
          <img src={familyGoalsIcon} alt="" />
          <div aria-hidden="true" />
          <h1 className="sr-only">{t("familyGoals.title")}</h1>
          </LegacyChrome>
        </div>

        <div className="max-w-xl mx-auto space-y-6">
        {member?.role === "parent" && !hasGoalsFeature && !!familyData && (
          <Card className="lc-feature-card p-6 bg-card" data-testid="card-goals-upgrade-prompt">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-muted rounded-lg">
                <Lock className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-1">{t("familyGoals.createNewGoal")}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Familienziele sind ab dem <strong>Family-Abo</strong> verfügbar. Upgrade, um gemeinsame Ziele zu erstellen.
                </p>
                <Link href="/pricing">
                  <Button data-testid="button-goals-upgrade">
                    <Lock className="h-4 w-4 mr-2" />
                    Jetzt upgraden
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        )}

        {member?.role === "parent" && hasGoalsFeature && (
          <Card className="lc-feature-card p-6 bg-card border-2 border-primary/20">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Plus className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-4">{t("familyGoals.createGoalsAndPolls")}</h3>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t("familyPolls.createChoice")}>
                  <Button onClick={() => setCreateDialogOpen(true)} data-testid="button-create-goal">
                    <Plus className="h-4 w-4 mr-2" />
                    {t("familyGoals.createGoal")}
                  </Button>
                  <Button variant="outline" onClick={() => setPollDialogOpen(true)} data-testid="button-create-poll">
                    <Vote className="h-4 w-4 mr-2" />
                    {t("familyPolls.createPoll")}
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {activeGoals.length === 0 && familyPolls.polls.length === 0 && (
          <Card className="lc-empty-state p-12 text-center">
            <img src={familyGoalsIcon} alt="" className="lc-empty-state-icon h-24 w-24 mx-auto object-contain mb-4 drop-shadow-md" />
            <h3 className="lc-empty-state-title text-xl font-semibold mb-2">{t("familyGoals.noGoalsYet")}</h3>
            <p className="lc-empty-state-description text-muted-foreground mb-6">
              {member?.role === "parent" 
                ? t("familyGoals.noGoalsParent")
                : t("familyGoals.noGoalsChild")}
            </p>
          </Card>
        )}

        {member && familyPolls.hasAccess && (featuredPolls.length > 0 || archivedClosedPolls.length === 0) && (
          <div className="mt-10">
            <FamilyOverviewSection key={member.id} title={t("familyPolls.sectionTitle")} testId="family-polls" count={featuredPolls.length}>
            <FamilyPollsSection
              key={member.id}
              member={member}
              polls={featuredPolls}
              variant="overview"
              hideHeading
              isLoading={familyPolls.isLoading}
              isError={familyPolls.isError}
              onRetry={() => familyPolls.refetch()}
            />
            </FamilyOverviewSection>
          </div>
        )}

        {goals.length > 0 && (
        <FamilyOverviewSection title={t("familyPolls.goalsSectionTitle")} testId="family-goals" count={activeGoals.length + completedGoals.length}>
        <div className="lc-family-goals-grid space-y-8" data-testid="family-goals-active-list">
          {activeGoals.map((goal) => {
            const progress = calculateProgress(goal);
            const currentPeriod = goal.currentPeriod || getCurrentPeriod(goal.contributionPeriod);
            const isCompleted = goal.currentPoints >= goal.targetPoints;
            const alreadyContributed = hasContributedThisPeriod(goal);
            const contributors = goal.contributions || [];
            const historyByPeriod = getContributionsByPeriod(goal.id);
            const isHistoryOpen = historyOpenGoals[goal.id] ?? false;
            
            return (
              <div key={goal.id} className="space-y-0">
                {/* Main Goal Card */}
                <Card className="lc-goal-management-card overflow-hidden relative" data-testid={`card-goal-${goal.id}`}>
                  <div className="p-6">
                    {member?.role === "parent" && (
                      <div className="absolute top-4 right-4 z-10 flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setGoalToEdit(goal);
                            setEditDialogOpen(true);
                          }}
                          data-testid={`button-edit-goal-${goal.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setGoalToDelete(goal);
                            setDeleteDialogOpen(true);
                          }}
                          data-testid={`button-delete-goal-${goal.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    
                    <div className="mb-4 pr-12">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="lc-goal-management-icon text-4xl sm:text-5xl flex-shrink-0">{goal.iconEmoji}</div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xl sm:text-2xl font-bold mb-1">{goal.title}</h3>
                          {goal.description && (
                            <p className="text-muted-foreground text-sm">{goal.description}</p>
                          )}
                          {isCompleted && (
                            <Badge variant="default" className="gap-1 mt-2">
                              <CheckCircle2 className="h-3 w-3" />
                              {t("familyGoals.achieved")}
                            </Badge>
                          )}
                          <div className="flex flex-wrap items-center gap-2 mt-3">
                            <Badge variant="secondary" className="lc-goal-info-badge gap-1 text-xs">
                              <Calendar className="h-3 w-3" />
                              {goal.contributionPeriod === "weekly" ? t("familyGoals.weekly") : t("familyGoals.monthly")}
                            </Badge>
                            <Badge variant="secondary" className="lc-goal-info-badge gap-1 text-xs">
                              <Coins className="h-3 w-3" />
                              {t("familyGoals.pointsAmount", { amount: goal.contributionAmount })}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">{t("familyGoals.progress")}</span>
                          <span className="text-sm font-bold">
                            {t("familyGoals.progressPoints", { current: goal.currentPoints, target: goal.targetPoints })}
                          </span>
                        </div>
                        <Progress value={progress} className="h-3" />
                      </div>

                      {contributors.length > 0 && (
                        <div className="flex items-center gap-2 pt-2">
                          <span className="text-sm text-muted-foreground">{t("familyGoals.contributedThisPeriod")}:</span>
                          <div className="flex -space-x-2">
                            {contributors.map((contribution) => {
                              const contributorMember = getMemberById(contribution.memberId);
                              return (
                                <Avatar 
                                  key={contribution.id} 
                                  className="h-7 w-7 border-2 border-background"
                                  title={contributorMember?.displayName}
                                >
                                  <AvatarFallback 
                                    className="text-white text-xs font-bold"
                                    style={{ backgroundColor: contributorMember?.color || "#888" }}
                                  >
                                    {contributorMember?.displayName?.charAt(0).toUpperCase() || "?"}
                                  </AvatarFallback>
                                </Avatar>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            {formatPeriod(currentPeriod, goal.contributionPeriod)}
                          </span>
                        </div>
                        
                        {!isCompleted && member && (
                          alreadyContributed ? (
                            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/50 border border-border/50">
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                              <span className="text-sm text-muted-foreground">
                                {t("familyGoals.nextContribution", { date: getNextContributionDate(goal.contributionPeriod) })}
                              </span>
                            </div>
                          ) : (
                            <Button
                              className="lc-goal-contribute-button"
                              onClick={() => contributeMutation.mutate(goal.id)}
                              disabled={contributeMutation.isPending || member.totalPoints < goal.contributionAmount}
                              data-testid={`button-contribute-${goal.id}`}
                            >
                              <TrendingUp className="h-4 w-4 mr-2" />
                              {t("familyGoals.contributePoints", { amount: goal.contributionAmount })}
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Contribution History - collapsible, shown below the goal card */}
                {historyByPeriod.length > 0 && (
                  <Collapsible open={isHistoryOpen} onOpenChange={() => toggleHistoryOpen(goal.id)}>
                    <CollapsibleTrigger asChild>
                      <Button
                        variant="ghost"
                        className="w-full rounded-t-none border border-t-0 border-border/50 bg-muted/30 hover:bg-muted/50 justify-between px-5 py-3 h-auto"
                        data-testid={`button-toggle-history-${goal.id}`}
                      >
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <BarChart3 className="h-4 w-4" />
                          <span className="font-medium">Einzahlungsübersicht</span>
                          <Badge variant="secondary" className="text-xs">
                            {historyByPeriod.length} {goal.contributionPeriod === "weekly" ? "Wochen" : "Monate"}
                          </Badge>
                        </div>
                        {isHistoryOpen ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="border border-t-0 border-border/50 rounded-b-lg overflow-hidden">
                        {historyByPeriod.map(([period, contributions], idx) => {
                          const isCurrentPeriod = period === currentPeriod;
                          const periodTotal = contributions.reduce((sum, c) => sum + c.points, 0);
                          const contributingMemberIds = contributions.map(c => c.memberId);
                          const missingMembers = familyMembers.filter(m => !contributingMemberIds.includes(m.id));

                          return (
                            <div
                              key={period}
                              className={`px-5 py-4 ${idx < historyByPeriod.length - 1 ? "border-b border-border/40" : ""} ${isCurrentPeriod ? "bg-primary/5" : "bg-background"}`}
                            >
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold">
                                    {formatPeriod(period, goal.contributionPeriod)}
                                  </span>
                                  {isCurrentPeriod && (
                                    <Badge variant="default" className="text-xs px-1.5">
                                      Aktuell
                                    </Badge>
                                  )}
                                </div>
                                <span className="text-sm font-bold text-primary">
                                  +{periodTotal} Pkt.
                                </span>
                              </div>

                              {/* Who paid */}
                              <div className="space-y-1.5">
                                {contributions.map((c) => {
                                  const cm = getMemberById(c.memberId);
                                  return (
                                    <div key={c.id} className="flex items-center gap-2">
                                      <Avatar className="h-6 w-6 flex-shrink-0">
                                        <AvatarFallback
                                          className="text-white text-[10px] font-bold"
                                          style={{ backgroundColor: cm?.color || "#888" }}
                                        >
                                          {cm?.displayName?.charAt(0).toUpperCase() || "?"}
                                        </AvatarFallback>
                                      </Avatar>
                                      <span className="text-sm">{cm?.displayName || "Unbekannt"}</span>
                                      <span className="text-xs text-muted-foreground ml-auto">+{c.points} Pkt.</span>
                                      <CheckCircle2 className="h-3.5 w-3.5 text-green-500 flex-shrink-0" />
                                    </div>
                                  );
                                })}

                                {/* Who hasn't paid yet (only for current period) */}
                                {isCurrentPeriod && missingMembers.length > 0 && (
                                  <>
                                    {missingMembers.map((m) => (
                                      <div key={m.id} className="flex items-center gap-2 opacity-50">
                                        <Avatar className="h-6 w-6 flex-shrink-0">
                                          <AvatarFallback
                                            className="text-white text-[10px] font-bold"
                                            style={{ backgroundColor: m.color || "#888" }}
                                          >
                                            {m.displayName?.charAt(0).toUpperCase() || "?"}
                                          </AvatarFallback>
                                        </Avatar>
                                        <span className="text-sm text-muted-foreground">{m.displayName}</span>
                                        <span className="text-xs text-muted-foreground ml-auto">ausstehend</span>
                                        <div className="h-3.5 w-3.5 rounded-full border-2 border-muted-foreground/40 flex-shrink-0" />
                                      </div>
                                    ))}
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>
            );
          })}
        </div>

        {completedGoals.length > 0 && (
          <div className="mt-8 space-y-3" data-testid="completed-family-goals-section">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
              <h2
                className="text-lg font-bold"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("familyGoals.achievedGoals")}
              </h2>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                {completedGoals.length}
              </span>
            </div>
            <div
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2"
              data-testid="completed-family-goals-grid"
            >
              {completedGoals.map((goal) => (
                <div
                  key={goal.id}
                  data-testid={`card-completed-goal-${goal.id}`}
                  onClick={() => setSelectedCompletedGoal(goal)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedCompletedGoal(goal);
                    }
                  }}
                  className="lc-goal-completed group relative flex flex-col items-center justify-between gap-2 rounded-xl border border-border/40 bg-card/85 dark:bg-[#132238]/88 backdrop-blur-sm p-3 text-center cursor-pointer transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCompletedGoal(goal);
                    }}
                    aria-label={t("common.details", "Details")}
                    data-testid={`button-completed-goal-info-${goal.id}`}
                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-muted/70 text-muted-foreground hover:bg-primary/15 hover:text-primary transition-colors"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>

                  <div className="relative mt-1">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 text-2xl leading-none">
                      {goal.iconEmoji}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  </div>

                  <div className="min-w-0 w-full space-y-0.5">
                    <p className="text-xs sm:text-sm font-bold leading-snug line-clamp-2 text-foreground">
                      {goal.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {t("familyGoals.pointsAmount", { amount: goal.targetPoints })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </FamilyOverviewSection>
        )}

        {member && familyPolls.hasAccess && archivedClosedPolls.length > 0 && (
          <div className="mt-8 space-y-3" data-testid="closed-family-polls-section">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
              <h2
                className="text-lg font-bold"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("familyPolls.closedPollsTitle", "Beendete Abstimmungen")}
              </h2>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                {archivedClosedPolls.length}
              </span>
            </div>
            <div
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2"
              data-testid="closed-family-polls-grid"
            >
              {archivedClosedPolls.map((poll) => {
                const outcome = pollOutcome(poll);
                const winningIds = outcome.state === "winner" || outcome.state === "tie" ? outcome.optionIds : [];
                const winningText = winningIds
                  .map((id) => {
                    const opt = poll.options.find((o) => o.id === id);
                    return opt ? formatPollOptionLabel(poll, opt) : "";
                  })
                  .filter(Boolean)
                  .join(" / ");
                return (
                  <div
                    key={poll.id}
                    data-testid={`card-closed-poll-${poll.id}`}
                    onClick={() => setSelectedClosedPoll(poll)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedClosedPoll(poll);
                      }
                    }}
                    className="group relative flex flex-col items-center justify-between gap-2 rounded-xl border border-border/40 bg-card/85 dark:bg-[#132238]/88 backdrop-blur-sm p-3 text-center cursor-pointer transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedClosedPoll(poll);
                      }}
                      aria-label={t("common.details", "Details")}
                      data-testid={`button-closed-poll-info-${poll.id}`}
                      className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-muted/70 text-muted-foreground hover:bg-primary/15 hover:text-primary transition-colors"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>

                    <div className="relative mt-1">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-500 dark:text-indigo-300">
                        <Vote className="h-5 w-5" />
                      </div>
                      <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    </div>

                    <div className="min-w-0 w-full space-y-1.5">
                      <p className="text-xs sm:text-sm font-bold leading-snug line-clamp-2 text-foreground">
                        {poll.question}
                      </p>
                      {winningText ? (
                        <div className="inline-flex max-w-full items-center gap-1 rounded-full bg-emerald-500/18 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-200">
                          <Trophy className="h-3 w-3 shrink-0 text-amber-500 dark:text-amber-300" />
                          <span className="truncate">{winningText}</span>
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground truncate">
                          {poll.closedAt ? new Date(poll.closedAt).toLocaleDateString() : ""}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </div>
      </div>

      {member && (
        <FamilyGoalDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          onSubmit={(data) => createGoalMutation.mutate(data)}
          isSubmitting={createGoalMutation.isPending}
          familyName={member.familyName}
        />
      )}

      {member?.role === "parent" && (
        <FamilyPollDialog
          key={member.id}
          open={pollDialogOpen}
          onOpenChange={setPollDialogOpen}
          isSubmitting={createPollMutation.isPending}
          onSubmit={(input) => createPollMutation.mutate({ memberId: member.id, input }, { onSuccess: () => setPollDialogOpen(false) })}
        />
      )}

      {/* Details dialog for a completed family goal */}
      <Dialog
        open={!!selectedCompletedGoal}
        onOpenChange={(open) => {
          if (!open) setSelectedCompletedGoal(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2" style={{ fontFamily: "Fredoka, sans-serif" }}>
              <span className="text-2xl">{selectedCompletedGoal?.iconEmoji}</span>
              <span>{selectedCompletedGoal?.title}</span>
            </DialogTitle>
          </DialogHeader>
          {selectedCompletedGoal && (
            <div className="space-y-3 text-sm">
              {selectedCompletedGoal.description && (
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {selectedCompletedGoal.description}
                </p>
              )}
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                <span className="text-muted-foreground">
                  {t("familyGoals.achievedOn", {
                    date: new Date(selectedCompletedGoal.completedAt!).toLocaleDateString(),
                  })}
                </span>
                <Badge variant="outline" className="gap-1">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  {t("familyGoals.pointsAmount", { amount: selectedCompletedGoal.targetPoints })}
                </Badge>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Details dialog for a closed family poll */}
      <Dialog
        open={!!selectedClosedPoll}
        onOpenChange={(open) => {
          if (!open) setSelectedClosedPoll(null);
        }}
      >
        <DialogContent className="max-w-md p-3 sm:p-4">
          <DialogHeader className="sr-only">
            <DialogTitle>{selectedClosedPoll?.question}</DialogTitle>
          </DialogHeader>
          {selectedClosedPoll && member && (
            <FamilyPollCard
              poll={selectedClosedPoll}
              isParent={member.role === "parent"}
              busy={removePollMutation.isPending && removePollMutation.variables?.pollId === selectedClosedPoll.id}
              pendingOptionId={null}
              onVote={() => {}}
              onClose={() => {}}
              onDelete={() => {
                removePollMutation.mutate(
                  { memberId: member.id, pollId: selectedClosedPoll.id },
                  { onSuccess: () => setSelectedClosedPoll(null) },
                );
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {member && goalToEdit && (
        <FamilyGoalDialog
          open={editDialogOpen}
          onOpenChange={(open) => {
            setEditDialogOpen(open);
            if (!open) setGoalToEdit(null);
          }}
          onSubmit={(data) => updateGoalMutation.mutate({ id: goalToEdit.id, data })}
          isSubmitting={updateGoalMutation.isPending}
          familyName={member.familyName}
          editingGoal={goalToEdit}
        />
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent data-testid="dialog-delete-goal">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("familyGoals.deleteGoalTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {goalToDelete && (
                <>
                  {t("familyGoals.deleteGoalConfirm", { title: goalToDelete.title })}
                  <br /><br />
                  {goalToDelete.currentPoints > 0 && (
                    <span className="text-primary font-semibold">
                      {t("familyGoals.deleteGoalRefund", { points: goalToDelete.currentPoints })}
                    </span>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (goalToDelete) {
                  deleteGoalMutation.mutate(goalToDelete.id);
                }
              }}
              data-testid="button-confirm-delete"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
