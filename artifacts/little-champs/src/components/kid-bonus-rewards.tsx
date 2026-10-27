import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ChevronRight, Gift, Info } from "lucide-react";
import { ACHIEVEMENT_BADGES } from "@/lib/achievement-badges";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** Fixed list layout, independent of the dashboard's grid preference. */
export interface KidBonusReward {
  id: string;
  slug: string;
  bonusPoints: number;
  rewardType: "points" | "custom";
  customReward: string | null;
}

export function KidBonusRewards({ achievements, sidebar = false }: {
  achievements: KidBonusReward[];
  sidebar?: boolean;
}) {
  const { t } = useTranslation();
  if (!achievements.length) return null;
  const sectionId = sidebar ? "section-bonus-rewards-desktop" : "section-bonus-rewards";
  const suffix = sidebar ? "-desktop" : "";
  return (
    <section id={sectionId} className={`space-y-4${sidebar ? "" : " lg:hidden"}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
            <img src="/nav-icons/bonus.png" alt="" className="w-full h-full object-contain drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
            {t("kidDashboard.specialPrizes")}
          </h2>
        </div>
        {achievements.length > 2 && (
          <Button variant="ghost" size="icon" asChild className="bg-card border-2 border-border shadow-sm text-foreground flex-shrink-0 mb-1" data-testid={`button-view-all-achievements${suffix}`}>
            <Link href="/my-achievements" onClick={() => sessionStorage.setItem("dashboardScrollTarget", sectionId)}>
              <ChevronRight className="h-5 w-5" />
            </Link>
          </Button>
        )}
      </div>
      <div className="space-y-3" data-testid={`kid-bonus-list${suffix}`}>
        {achievements.slice(0, 2).map(achievement => (
          <div key={achievement.id} className="lc-kid-achievement-card relative rounded-2xl border bg-gradient-to-br from-indigo-900/80 via-purple-900/80 to-violet-900/80 border-violet-500/40 shadow-xl shadow-violet-500/10 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
            <div className="p-4 flex items-center gap-3">
              {ACHIEVEMENT_BADGES[achievement.slug] ? (
                <img src={ACHIEVEMENT_BADGES[achievement.slug]} alt="" className="h-14 w-14 flex-shrink-0 object-contain drop-shadow-md" />
              ) : (
                <div className="lc-kid-achievement-icon relative flex-shrink-0 w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 border border-violet-400/20 flex items-center justify-center shadow-inner overflow-hidden">
                  <Gift className="h-7 w-7 text-violet-300" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-base text-white truncate" style={{ fontFamily: "Fredoka, sans-serif" }}>{t(`achievements.title_${achievement.slug}`)}</h3>
                <p className="text-sm text-violet-300 font-semibold truncate" style={{ fontFamily: "Fredoka, sans-serif" }}>
                  {achievement.rewardType === "custom" && achievement.customReward
                    ? achievement.customReward
                    : `+${achievement.bonusPoints} ${t("points")}`}
                </p>
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <button className="flex-shrink-0 text-white/30 hover:text-white/60 transition-colors" data-testid={`button-info-${achievement.slug}${suffix}`} aria-label={t(`achievements.title_${achievement.slug}`)}>
                    <Info className="h-4 w-4" />
                  </button>
                </PopoverTrigger>
                <PopoverContent side="left" className="max-w-[250px]">
                  <p className="text-sm">{t(`achievements.desc_${achievement.slug}`)}</p>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
