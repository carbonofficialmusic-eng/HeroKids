import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ArrowLeft, TrendingUp, Users, Trophy, CheckCircle2, Lock, ChevronLeft, BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { LegacyChrome } from "@/components/fokus/fokus-embed";

interface AnalyticsData {
  completionRate: number;
  pointsTrend: Array<{ date: string; points: number }>;
  topPerformers: Array<{
    id: string;
    name: string;
    monthlyPoints: number;
    totalPoints: number;
    color: string;
  }>;
  recentActivity: Array<{
    memberName: string;
    pointsEarned: number;
    completedAt: Date;
  }>;
  stats: {
    totalPoints: number;
    totalMembers: number;
    totalTasksCompleted: number;
    totalTasksAssigned: number;
  };
}

function AnalyticsSettingsLayout({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div
      className="lc-settings-shell container max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6"
      style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))', paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}
      data-testid="page-analytics"
    >
      <div className="lc-settings-header">
        <LegacyChrome>
        <Button asChild variant="outline" size="sm" className="lc-settings-mobile-back lc-back-pill mb-4" data-testid="button-back-settings">
          <Link href="/settings">
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {t("common.back", "Zurück")}
          </Link>
        </Button>
        </LegacyChrome>
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-3xl font-bold" data-testid="heading-analytics">{t("dashboard.analytics")}</h1>
            <p className="text-muted-foreground">{t("analytics.trackProgress")}</p>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

export default function Analytics() {
  const { user } = useAuth();
  const { t } = useTranslation();

  const { data: analytics, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <AnalyticsSettingsLayout>
        <div className="flex items-center justify-center min-h-[60vh]" data-testid="loading-analytics">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </AnalyticsSettingsLayout>
    );
  }

  if (error) {
    const errorMessage = (error as any)?.message || "Unknown error";
    
    // Check if it's a tier restriction error
    if (errorMessage.includes("Family tier")) {
      return (
        <AnalyticsSettingsLayout>
          <Card className="border-2" data-testid="card-upgrade-prompt">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl">{t("analytics.upgradeTitle")}</CardTitle>
              <CardDescription>
                {t("analytics.upgradeDesc")}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-muted-foreground">
                {t("analytics.upgradeMessage")}
              </p>
              <ul className="text-left inline-block space-y-2">
                <li className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span>{t("analytics.featurePointsTrends")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-primary" />
                  <span>{t("analytics.featureTopPerformers")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  <span>{t("analytics.featureCompletionRates")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <span>{t("analytics.featureFamilyInsights")}</span>
                </li>
              </ul>
              <div className="pt-4">
                <p className="text-sm text-muted-foreground mb-2" dangerouslySetInnerHTML={{ __html: t("analytics.upgradeCallout") }} />
              </div>
            </CardContent>
          </Card>
        </AnalyticsSettingsLayout>
      );
    }

    // Other errors - show error state
    return (
      <AnalyticsSettingsLayout>
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle>{t("analytics.errorLoading")}</CardTitle>
            <CardDescription>{errorMessage}</CardDescription>
          </CardHeader>
        </Card>
      </AnalyticsSettingsLayout>
    );
  }

  if (!analytics) {
    return <AnalyticsSettingsLayout />;
  }

  return (
    <AnalyticsSettingsLayout>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card data-testid="card-total-points">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("analytics.totalPointsEarned")}</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-points">
              {analytics.stats.totalPoints.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-completion-rate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("analytics.completionRate")}</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-completion-rate">
              {analytics.completionRate}%
            </div>
            <p className="text-xs text-muted-foreground">
              {t("analytics.ofTasks", { completed: analytics.stats.totalTasksCompleted, total: analytics.stats.totalTasksAssigned })}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-tasks-completed">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("analytics.tasksCompleted")}</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-tasks-completed">
              {analytics.stats.totalTasksCompleted}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-family-members">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("analytics.familyMembers")}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-family-members">
              {analytics.stats.totalMembers}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Points Trend Chart */}
      <Card data-testid="card-points-trend">
        <CardHeader>
          <CardTitle>{t("analytics.pointsOverTime")}</CardTitle>
          <CardDescription>{t("analytics.pointsOverTimeDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          {analytics.pointsTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analytics.pointsTrend}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(date) => format(new Date(date), "MMM d")}
                  className="text-xs"
                />
                <YAxis className="text-xs" />
                <Tooltip 
                  labelFormatter={(date) => format(new Date(date as string), "MMM d, yyyy")}
                  formatter={(value) => [`${value} points`, "Points"]}
                />
                <Line 
                  type="monotone" 
                  dataKey="points" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))" }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              <p>{t("analytics.noActivityData")}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Top Performers */}
        <Card data-testid="card-top-performers">
          <CardHeader>
            <CardTitle>{t("analytics.topPerformersMonth")}</CardTitle>
            <CardDescription>{t("analytics.topPerformersDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.topPerformers.slice(0, 5).map((member, index) => (
                <div 
                  key={member.id} 
                  className="flex items-center gap-4"
                  data-testid={`performer-${index}`}
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-bold">
                    {index + 1}
                  </div>
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: member.color }}
                  >
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium" data-testid={`text-performer-name-${index}`}>
                      {member.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t("analytics.pointsThisMonth", { count: member.monthlyPoints })}
                    </p>
                  </div>
                  {index === 0 && (
                    <Badge variant="default" data-testid="badge-top-performer">
                      <Trophy className="w-3 h-3 mr-1" />
                      {t("analytics.topPerformerBadge")}
                    </Badge>
                  )}
                </div>
              ))}
              {analytics.topPerformers.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  {t("analytics.noActivityMonth")}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card data-testid="card-recent-activity">
          <CardHeader>
            <CardTitle>{t("analytics.recentActivity")}</CardTitle>
            <CardDescription>{t("analytics.recentActivityDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.recentActivity.map((activity, index) => (
                <div 
                  key={index} 
                  className="flex items-center justify-between"
                  data-testid={`activity-${index}`}
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <div>
                      <p className="font-medium text-sm" data-testid={`text-activity-member-${index}`}>
                        {activity.memberName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(activity.completedAt), "MMM d, h:mm a")}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" data-testid={`badge-activity-points-${index}`}>
                    {t("analytics.pointsBadge", { count: activity.pointsEarned })}
                  </Badge>
                </div>
              ))}
              {analytics.recentActivity.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  {t("analytics.noRecentActivity")}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AnalyticsSettingsLayout>
  );
}
