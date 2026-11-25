import i18n from "i18next";

/**
 * Fokus terminology overlay: a curated, per-locale dictionary of explicit
 * translation keys (primary headings and role labels only). No word replacement
 * on arbitrary sentences; brand and tier names (e.g. "Family Pro") are never touched.
 * Originals are captured per key and restored exactly when Fokus turns off.
 */
export const FOKUS_KEYS = [
  "dashboard.familyGoals",
  "kidDashboard.familyGoals",
  "familyGoals.title",
  "familyGoals.noGoalsYet",
  "familyGoals.createNewGoal",
  "chat.allMembers",
  "settings.parent",
  "settings.child",
  "settings.v2.familyTitle",
  "settings.v2.parentPinTitle",
] as const;
type Key = (typeof FOKUS_KEYS)[number];

export const FOKUS_OVERRIDES: Record<string, Record<Key, string>> = {
  de: {
    "dashboard.familyGoals": "Gruppenziele", "kidDashboard.familyGoals": "Gruppenziele", "familyGoals.title": "Gruppenziele",
    "familyGoals.noGoalsYet": "Noch keine Gruppenziele", "familyGoals.createNewGoal": "Neues Gruppenziel erstellen",
    "chat.allMembers": "Alle Mitglieder", "settings.parent": "Betreuung", "settings.child": "Mitglied",
    "settings.v2.familyTitle": "Gruppe", "settings.v2.parentPinTitle": "Betreuungs-PIN",
  },
  en: {
    "dashboard.familyGoals": "Group Goals", "kidDashboard.familyGoals": "Group Goals", "familyGoals.title": "Group Goals",
    "familyGoals.noGoalsYet": "No group goals yet", "familyGoals.createNewGoal": "Create new group goal",
    "chat.allMembers": "All members", "settings.parent": "Care team", "settings.child": "Member",
    "settings.v2.familyTitle": "Group", "settings.v2.parentPinTitle": "Care team PIN",
  },
  fr: {
    "dashboard.familyGoals": "Objectifs du groupe", "kidDashboard.familyGoals": "Objectifs du groupe", "familyGoals.title": "Objectifs du groupe",
    "familyGoals.noGoalsYet": "Aucun objectif de groupe", "familyGoals.createNewGoal": "Créer un objectif de groupe",
    "chat.allMembers": "Tous les membres", "settings.parent": "Encadrement", "settings.child": "Membre",
    "settings.v2.familyTitle": "Groupe", "settings.v2.parentPinTitle": "PIN encadrement",
  },
  es: {
    "dashboard.familyGoals": "Metas del grupo", "kidDashboard.familyGoals": "Metas del grupo", "familyGoals.title": "Metas del grupo",
    "familyGoals.noGoalsYet": "Aún no hay metas del grupo", "familyGoals.createNewGoal": "Crear meta del grupo",
    "chat.allMembers": "Todos los miembros", "settings.parent": "Equipo educativo", "settings.child": "Miembro",
    "settings.v2.familyTitle": "Grupo", "settings.v2.parentPinTitle": "PIN del equipo",
  },
  pt: {
    "dashboard.familyGoals": "Metas do grupo", "kidDashboard.familyGoals": "Metas do grupo", "familyGoals.title": "Metas do grupo",
    "familyGoals.noGoalsYet": "Ainda sem metas do grupo", "familyGoals.createNewGoal": "Criar meta do grupo",
    "chat.allMembers": "Todos os membros", "settings.parent": "Equipa de cuidado", "settings.child": "Membro",
    "settings.v2.familyTitle": "Grupo", "settings.v2.parentPinTitle": "PIN da equipa",
  },
  sv: {
    "dashboard.familyGoals": "Gruppmål", "kidDashboard.familyGoals": "Gruppmål", "familyGoals.title": "Gruppmål",
    "familyGoals.noGoalsYet": "Inga gruppmål ännu", "familyGoals.createNewGoal": "Skapa nytt gruppmål",
    "chat.allMembers": "Alla medlemmar", "settings.parent": "Personal", "settings.child": "Medlem",
    "settings.v2.familyTitle": "Grupp", "settings.v2.parentPinTitle": "Personal-PIN",
  },
  ja: {
    "dashboard.familyGoals": "グループ目標", "kidDashboard.familyGoals": "グループ目標", "familyGoals.title": "グループ目標",
    "familyGoals.noGoalsYet": "グループ目標はまだありません", "familyGoals.createNewGoal": "グループ目標を作成",
    "chat.allMembers": "全メンバー", "settings.parent": "支援スタッフ", "settings.child": "メンバー",
    "settings.v2.familyTitle": "グループ", "settings.v2.parentPinTitle": "スタッフPIN",
  },
  zh: {
    "dashboard.familyGoals": "团体目标", "kidDashboard.familyGoals": "团体目标", "familyGoals.title": "团体目标",
    "familyGoals.noGoalsYet": "暂无团体目标", "familyGoals.createNewGoal": "创建团体目标",
    "chat.allMembers": "全部成员", "settings.parent": "照护人员", "settings.child": "成员",
    "settings.v2.familyTitle": "团体", "settings.v2.parentPinTitle": "照护人员 PIN",
  },
  ko: {
    "dashboard.familyGoals": "그룹 목표", "kidDashboard.familyGoals": "그룹 목표", "familyGoals.title": "그룹 목표",
    "familyGoals.noGoalsYet": "아직 그룹 목표가 없습니다", "familyGoals.createNewGoal": "새 그룹 목표 만들기",
    "chat.allMembers": "모든 구성원", "settings.parent": "돌봄 담당", "settings.child": "구성원",
    "settings.v2.familyTitle": "그룹", "settings.v2.parentPinTitle": "돌봄 담당 PIN",
  },
};

const NS = "translation";
let backup: Array<{ lng: string; key: string; value: string }> | null = null;
const usable = () => typeof i18n?.getResource === "function" && i18n.isInitialized;

export function applyFokusTerms() {
  if (backup || !usable()) return;
  backup = [];
  for (const [lng, dict] of Object.entries(FOKUS_OVERRIDES)) {
    for (const key of FOKUS_KEYS) {
      const original = i18n.getResource(lng, NS, key);
      if (typeof original !== "string") continue; // never invent keys
      backup.push({ lng, key, value: original });
      i18n.addResource(lng, NS, key, dict[key], { silent: true });
    }
  }
  void i18n.changeLanguage(i18n.language);
}

export function restoreFokusTerms() {
  if (!backup || !usable()) return;
  for (const { lng, key, value } of backup) {
    i18n.addResource(lng, NS, key, value, { silent: true });
  }
  backup = null;
  void i18n.changeLanguage(i18n.language);
}
