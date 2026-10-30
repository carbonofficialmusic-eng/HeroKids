import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/** Calendar boundaries, not 24 hours: the family's day can cross a DST change. */
export function tvFamilyDay(timezone: string, now = new Date()) {
  const date = formatInTimeZone(now, timezone, "yyyy-MM-dd");
  const tomorrow = new Date(`${date}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const nextDate = tomorrow.toISOString().slice(0, 10);
  return {
    date,
    start: fromZonedTime(`${date}T00:00:00`, timezone),
    end: fromZonedTime(`${nextDate}T00:00:00`, timezone),
  };
}

interface Completion {
  memberId: string;
  status: string;
  completedAt: Date | string | null;
}
interface Goal {
  id: string;
  title: string;
  currentPoints: number;
  targetPoints: number;
  isActive: boolean;
  completedAt: Date | null;
}

interface MemberStats {
  memberId: string;
  totalPoints: number;
  starsFound: number;
  totalStars: number;
}

/** Only family-wide counts and public goal progress, never task/proof/PIN data. */
export function buildTvFamilyOverview(
  memberIds: string[], completions: Completion[], goals: Goal[],
  timezone: string, now = new Date(), memberStats: MemberStats[] = [],
) {
  const day = tvFamilyDay(timezone, now);
  const counts = new Map(memberIds.map(id => [id, 0]));
  const statsByMember = new Map(memberStats.map(stats => [stats.memberId, stats]));
  for (const completion of completions) {
    if (completion.status !== "approved" || !counts.has(completion.memberId) || !completion.completedAt) continue;
    const timestamp = new Date(completion.completedAt).getTime();
    if (timestamp >= day.start.getTime() && timestamp < day.end.getTime()) {
      counts.set(completion.memberId, counts.get(completion.memberId)! + 1);
    }
  }
  return {
    date: day.date,
    completedToday: Array.from(counts.values()).reduce((sum, count) => sum + count, 0),
    members: Array.from(counts, ([memberId, completedToday]) => {
      const stats = statsByMember.get(memberId);
      return {
        memberId, completedToday,
        ...(stats ? {totalPoints:stats.totalPoints,starsFound:stats.starsFound,totalStars:stats.totalStars} : {}),
      };
    }),
    goals: goals.filter(goal => goal.isActive).map(goal => ({
      id: goal.id, title: goal.title,
      currentPoints: Math.max(0, goal.currentPoints),
      targetPoints: goal.targetPoints,
      completed: !!goal.completedAt || goal.currentPoints >= goal.targetPoints,
    })),
  };
}
