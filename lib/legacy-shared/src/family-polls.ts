import { z } from "zod/v4";

export const familyPollInputSchema = z.object({
  question: z.string().trim().min(1).max(300),
  kind: z.enum(["yes_no", "custom"]),
  options: z.array(z.string().trim().min(1).max(120)).min(2).max(10).optional(),
  resultsVisibility: z.enum(["immediate", "after_close"]),
  parentsParticipate: z.boolean(),
}).strict().superRefine((data, ctx) => {
  if (data.kind === "custom" && !data.options) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "At least two answers are required" });
  }
  if (data.options && new Set(data.options.map(label => label.normalize("NFKC").toLowerCase())).size !== data.options.length) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Answers must be distinct" });
  }
  if (data.kind === "yes_no" && data.options) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Yes/no answers are fixed" });
  }
});

export const familyPollVoteSchema = z.object({ optionId: z.string().min(1).max(64) }).strict();
export type FamilyPollInput = z.infer<typeof familyPollInputSchema>;
export interface FamilyPollOption { id: string; label: string }
export interface FamilyPollView {
  id: string;
  question: string;
  kind: "yes_no" | "custom";
  options: FamilyPollOption[];
  resultsVisibility: "immediate" | "after_close";
  parentsParticipate: boolean;
  createdAt: string;
  closedAt: string | null;
  ownOptionId: string | null;
  canVote: boolean;
  eligibleCount: number;
  results: null | { totalVotes: number; counts: Record<string, number> };
}
