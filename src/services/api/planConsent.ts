import { outcomeCall as call, type Outcome } from "@/lib/api/bffCall";

// Saved personal answers can still be deleted from Data & consent (N739).

export type PlanConsentState = "granted" | "declined" | "unanswered";

export interface PlanConsent {
  enabled: boolean;
  state: PlanConsentState;
}

export function mapPlanConsent(data: Record<string, unknown>): PlanConsent {
  const state = data.state === "granted" || data.state === "unanswered" ? data.state : "declined";
  return { enabled: data.enabled === true, state };
}

const PATH = "/api/v2/plan/consent";

export function readPlanConsent(): Promise<Outcome<PlanConsent>> {
  return call(PATH, { method: "GET" }, mapPlanConsent);
}

/** Withdraw consent and delete the saved personal answers. */
export function setPlanConsent(on: boolean): Promise<Outcome<PlanConsent>> {
  return call(PATH, { method: "POST", body: { on } }, mapPlanConsent);
}
