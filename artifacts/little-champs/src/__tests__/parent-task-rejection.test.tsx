import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getParentTaskRejection } from "@/lib/parent-task-rejection";
import { ParentTaskRejectionNotice } from "@/components/parent-task-rejection-notice";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => ({
    "tasks.memberStatusRejected": "Abgelehnt",
    "kidDashboard.tryAgain": "Nochmal versuchen",
  }[key] ?? key) }),
}));

const liv = { memberId: "liv", displayName: "Liv", status: "rejected" as const };
const parent = { memberId: "parent", displayName: "Elternprofil", status: null };
const base = {
  currentMemberId: "parent",
  currentMemberStatus: null,
  hasPendingApproval: false,
  isVisuallyApproved: false,
  canComplete: true,
};

describe("parent task rejection presentation", () => {
  it("keeps a mixed open card neutral and names only rejected members", () => {
    const state = getParentTaskRejection({ ...base, members: [liv, parent] });
    expect(state.taskVisualState).toBe("open");
    expect(state.rejectedMembers).toEqual([liv]);
    expect(state.showNotice).toBe(true);
    expect(state.canRetry).toBe(false);
  });

  it("preserves pending approval and approved peers beside a rejection", () => {
    const state = getParentTaskRejection({
      ...base,
      members: [liv, { ...parent, status: "pending" }, {
        memberId: "miko", displayName: "Miko", status: "approved",
      }],
      hasPendingApproval: true,
    });
    expect(state.taskVisualState).toBe("submitted");
    expect(state.rejectedMembers).toEqual([liv]);
    expect(state.canRetry).toBe(false);
  });

  it("uses a whole-card rejection only for uniformly rejected assignments", () => {
    const state = getParentTaskRejection({
      ...base, members: [liv, { ...parent, status: "rejected" }],
    });
    expect(state.taskVisualState).toBe("rejected");
    expect(state.canRetry).toBe(true);
  });

  it("allows an eligible parent's own retry without recoloring mixed peers", () => {
    const state = getParentTaskRejection({
      ...base, members: [{ ...parent, status: "rejected" }, { ...liv, status: "approved" }],
    });
    expect(state.taskVisualState).toBe("open");
    expect(state.canRetry).toBe(true);
    expect(state.rejectedMembers.map(member => member.memberId)).toEqual(["parent"]);
  });

  it.each(["not assigned", "unavailable", "no submission handler", "shopping list"])(
    "does not introduce a retry when the existing action is blocked: %s",
    () => {
      const state = getParentTaskRejection({
        ...base, currentMemberStatus: "rejected", canComplete: false,
      });
      expect(state.showNotice).toBe(true);
      expect(state.canRetry).toBe(false);
    },
  );

  it("does not mistake another assignee's aggregate rejection for the parent's own", () => {
    const state = getParentTaskRejection({
      ...base, currentMemberStatus: "rejected", members: [liv, parent],
    });
    expect(state.canRetry).toBe(false);
    expect(state.taskVisualState).toBe("open");
  });

  it("supports current family-wide rejection without an assignment list", () => {
    const state = getParentTaskRejection({ ...base, currentMemberStatus: "rejected" });
    expect(state.taskVisualState).toBe("rejected");
    expect(state.canRetry).toBe(true);
  });

  it("does not carry a previous rejection into an open or approved round", () => {
    expect(getParentTaskRejection(base).showNotice).toBe(false);
    const approved = getParentTaskRejection({
      ...base, members: [liv], isVisuallyApproved: true,
    });
    expect(approved.taskVisualState).toBe("approved");
    expect(approved.showNotice).toBe(false);
    expect(approved.canRetry).toBe(false);
  });

  it.each([true, false])("renders named rejection without a foreign retry (compact=%s)", compact => {
    const html = renderToStaticMarkup(
      <ParentTaskRejectionNotice taskId="task" names={["Liv"]} compact={compact} />,
    );
    expect(html).toContain("Abgelehnt");
    expect(html).toContain("Liv");
    expect(html).not.toContain("button-retry-task");
    expect(html).not.toContain("Elternprofil");
  });

  it("renders the parent's own retry as a disabled button during submission", () => {
    const html = renderToStaticMarkup(
      <ParentTaskRejectionNotice taskId="task" names={["Elternprofil"]}
        onRetry={() => {}} isCompleting />,
    );
    expect(html).toContain("Nochmal versuchen");
    expect(html).toContain('disabled=""');
  });

  it("wires both actual layouts while preserving existing completion gates", () => {
    const source = readFileSync(resolve(__dirname, "../components/task-card.tsx"), "utf8");
    expect(source.match(/\{rejectionNotice\}/g)).toHaveLength(2);
    expect(source).toContain('!(task as any).isShoppingList');
    expect(source).toContain("!isGrayedOut && !isTaskNotAssigned");
    expect(source).toContain("onRetry={rejection.canRetry ?");
    expect(source).not.toContain("task.completions?.some(c => c.status === \"rejected\")");
  });
});
