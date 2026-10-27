import { ApiError, getDevHeaders } from "@/lib/queryClient";
import type { FamilyPollView } from "@shared/family-polls";

export const FAMILY_POLLS_PATH = "/api/family-polls";
export const POLL_MEMBER_HEADER = "X-Poll-Member-Id";
export const POLL_QUESTION_MAX = 300;
export const POLL_OPTION_MAX = 120;
export const POLL_OPTIONS_MAX = 10;
export const POLL_REFETCH_MS = 30_000;

export function familyPollsKey(memberId: string | null | undefined) {
  return [FAMILY_POLLS_PATH, memberId ?? "none"] as const;
}

/** Fetch bound to an explicitly captured member so profile switches cannot reuse it. */
export async function pollRequest<T>(method: string, url: string, memberId: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...getDevHeaders(),
      [POLL_MEMBER_HEADER]: memberId,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const isJson = res.headers.get("content-type")?.includes("application/json");
  let data: any = null;
  try { data = isJson ? await res.json() : await res.text(); } catch { data = null; }
  if (!res.ok) throw new ApiError(res.status, data && typeof data === "object" ? data : { message: data || res.statusText });
  return data as T;
}

const norm = (s: string) => s.trim().normalize("NFKC").toLowerCase();

export type PollFormError = "question" | "tooFewOptions" | "emptyOption" | "duplicateOption" | null;

export function validatePollForm(question: string, kind: "yes_no" | "custom", options: string[]): PollFormError {
  if (!question.trim()) return "question";
  if (kind === "yes_no") return null;
  if (options.some(o => !o.trim())) return options.filter(o => o.trim()).length < 2 ? "tooFewOptions" : "emptyOption";
  if (options.length < 2) return "tooFewOptions";
  if (new Set(options.map(norm)).size !== options.length) return "duplicateOption";
  return null;
}

export type PollOutcome =
  | { state: "hidden" }
  | { state: "none" }
  | { state: "winner"; optionIds: string[] }
  | { state: "tie"; optionIds: string[] };

export function pollOutcome(poll: Pick<FamilyPollView, "results" | "options">): PollOutcome {
  if (!poll.results) return { state: "hidden" };
  if (poll.results.totalVotes === 0) return { state: "none" };
  const max = Math.max(...poll.options.map(o => poll.results!.counts[o.id] ?? 0));
  if (max === 0) return { state: "none" };
  const top = poll.options.filter(o => (poll.results!.counts[o.id] ?? 0) === max).map(o => o.id);
  return top.length > 1 ? { state: "tie", optionIds: top } : { state: "winner", optionIds: top };
}

/** Open first (newest first), then closed (most recently closed first). */
export function sortPolls(polls: readonly FamilyPollView[]) {
  return [...polls].sort((a, b) => {
    if (!a.closedAt !== !b.closedAt) return a.closedAt ? 1 : -1;
    const ak = a.closedAt ?? a.createdAt, bk = b.closedAt ?? b.createdAt;
    return bk.localeCompare(ak);
  });
}
