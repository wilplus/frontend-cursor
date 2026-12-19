import {
  GUEST_OWNER_HEADER,
  ensureGuestOwnerToken,
  forgetRefusedGuestOwnerToken,
  markGuestOwnerUsed,
} from "./guestOwner";
import { mapPendingDeletion, type PendingDeletion } from "./accountDeletion";
import { bffFetch } from "@/lib/api/bffFetch";
import { countFirstVisitIfGuest } from "@/lib/funnel/firstVisit";

/* -------------------------------------------------------------------------- */
/*  Phase-1 processing authorization — the client half (Task 3).               */
/*                                                                            */
/*  THE ONE RULE THIS FILE EXISTS TO HOLD: the copy and its hash are DATA that */
/*  arrive together from the policy record, travel together, and go back       */
/*  together unchanged. This module never stores policy text, never derives a  */
/*  hash, and offers no way for a caller to do either.                         */
/*                                                                            */
/*  Why that is not merely tidy: `accept_phase1_processing_authorization_v1`   */
/*  compares the four hashes the client sends against the four the policy      */
/*  stores and raises PROCESSING_POLICY_STALE on any disagreement. That check  */
/*  is the entire protection against a user's receipt proving agreement to     */
/*  words they never saw. A client that recomputed sha256 from the text it     */
/*  happened to be holding would pass that check every single time, including  */
/*  the time it mattered — it would be verifying its own copy against itself.  */
/* -------------------------------------------------------------------------- */

/** One version + copy + hash triple, exactly as the policy record stores it. */
export interface PolicyDocument {
  version: string;
  copy: string;
  sha256: string;
}

export interface ProcessingPolicy {
  policyId: string;
  policyVersion: string;
  terms: PolicyDocument;
  privacy: PolicyDocument;
  aiNotice: PolicyDocument;
  /** The acceptance screen's own words. It has a hash but no version of its
   *  own — the policy version is its version. */
  agreementCopy: string;
  agreementCopySha256: string;
  /** Lowercase, exact-match. The RPC compares what we send against this array
   *  character for character and raises COUNTRY_NOT_ALLOWED otherwise. */
  allowedCountries: string[];
  minimumAge: number;
  /** Whether an ai_transparency_exposures row already exists for this exact
   *  notice version and principal. */
  aiNoticeRendered: boolean;
}

export type AuthorizationStatus =
  /** A policy is active and this principal has a usable receipt for it. */
  | { kind: "authorized"; policy: ProcessingPolicy }
  /** A policy is active and acceptance is what is missing. Render the screen.
   *  `acceptedEarlierVersion`: this person agreed to an earlier version that a
   *  newer policy replaced — the server's `reacceptance_required` (0358). The
   *  Data page then offers "Accept the update" (founder 2026-09-28, 21). */
  | {
      kind: "acceptance_required";
      policy: ProcessingPolicy;
      code: string;
      acceptedEarlierVersion?: boolean;
      /** The country this person gave when they last accepted, lowercase,
       *  when the server says so (a re-acceptance). Asked once, prefilled
       *  after (founder 2026-10-05, N48.4 Q21 A); still theirs to change. */
      priorCountry?: string | null;
    }
  /** Processing is blocked for this principal: an account deletion, or any
   *  other service block (PROCESSING_SERVICE_BLOCKED). Accepting again cannot
   *  lift it, so this is NOT acceptance_required (PLF-T1: the gate used to
   *  show the acceptance flow, which the person could never get past).
   *  `pendingDeletion` is the open deletion the status names, if it names
   *  one; `policy` is kept for a gate whose ended state is still off. */
  | {
      kind: "blocked";
      code: string;
      policy: ProcessingPolicy | null;
      pendingDeletion: PendingDeletion | null;
    }
  /** No active policy, or the gate could not be read. NOT the same as
   *  "acceptance required": there is nothing to accept, and presenting an
   *  empty screen would be inventing a policy. */
  | { kind: "unavailable"; code: string }
  /** The request itself failed. Distinct from `unavailable` so a caller can
   *  retry rather than conclude anything about the policy. */
  | { kind: "error"; message: string }
  /** The backend refused the reader's identity (INVALID_GUEST_OWNER /
   *  OWNER_REQUIRED) even after the guest token was forgotten and minted
   *  again. Nothing this person records would be accepted, so the gate
   *  BLOCKS (founder 2026-10-18). */
  | { kind: "identity_failed"; message: string };

/** The one sentence for a status that could not be read. */
export const AGREEMENT_UNREADABLE = "The agreement could not be loaded.";

/** The principal resolver's refusals (routes/v2/processing_authorization.py
 *  `_principal_error`): the identity sent, not the policy, is the problem. */
const IDENTITY_REFUSED = new Set(["INVALID_GUEST_OWNER", "OWNER_REQUIRED"]);

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function document(
  row: Record<string, unknown>,
  prefix: string,
  copyRequired: boolean,
): PolicyDocument | null {
  const doc = {
    version: str(row[`${prefix}_version`]),
    copy: str(row[`${prefix}_copy`]),
    sha256: str(row[`${prefix}_copy_sha256`]),
  };
  // ALL THREE OR NONE, whenever the text is to be shown. A document missing
  // its hash cannot be accepted (the RPC would reject it) and one missing its
  // copy must not be shown as an empty page the user then agrees to. Partial
  // is not a lesser version of complete here; it is unusable.
  //
  // The one case the copy may be missing: a person who has ALREADY accepted
  // (founder 2026-10-20, backend 0478). Their status carries the versions and
  // the hashes but not the 52 KB of text they are never shown; nothing opens
  // an acceptance screen from an authorized status, so no empty page can
  // follow from it.
  return doc.version && doc.sha256 && (doc.copy || !copyRequired) ? doc : null;
}

function policyComplete(
  terms: unknown, privacy: unknown, aiNotice: unknown,
  agreementCopy: string, agreementCopySha256: string, copyRequired: boolean,
  countries: string[], minimumAge: number,
): boolean {
  if (!terms || !privacy || !aiNotice || !agreementCopySha256) return false;
  if (!agreementCopy && copyRequired) return false;
  return countries.length > 0 && minimumAge > 0;
}

function policyOf(row: Record<string, unknown>): ProcessingPolicy | null {
  if (row.policy_available !== true) return null;
  const copyRequired = row.authorized !== true;
  const terms = document(row, "terms", copyRequired);
  const privacy = document(row, "privacy", copyRequired);
  const aiNotice = document(row, "ai_notice", copyRequired);
  const agreementCopy = str(row.agreement_copy);
  const agreementCopySha256 = str(row.agreement_copy_sha256);
  const countries = Array.isArray(row.allowed_countries)
    ? row.allowed_countries.filter((c): c is string => typeof c === "string")
    : [];
  const minimumAge = typeof row.minimum_age === "number" ? row.minimum_age : 0;
  if (!terms || !privacy || !aiNotice) return null;
  if (!policyComplete(terms, privacy, aiNotice, agreementCopy, agreementCopySha256, copyRequired, countries, minimumAge)) {
    return null;
  }
  return {
    policyId: str(row.policy_id),
    policyVersion: str(row.policy_version),
    terms,
    privacy,
    aiNotice,
    agreementCopy,
    agreementCopySha256,
    allowedCountries: countries,
    minimumAge,
    aiNoticeRendered: row.ai_notice_rendered === true,
  };
}

/** Shared by isolated authenticated previews; policy bytes and hashes stay
 *  paired by the same parser as the normal acceptance flow. */
export { policyOf as processingPolicyOf };

/** The guest identity every call here carries, minted first for a visitor who
 *  has none and no account (see ensureGuestOwnerToken). */
async function headers(): Promise<Record<string, string>> {
  const token = await ensureGuestOwnerToken();
  return token ? { [GUEST_OWNER_HEADER]: token } : {};
}

async function readAuthorizationRow(): Promise<Record<string, unknown> | null> {
  const sent = await headers();
  // bffFetch adds the session's Bearer, so the BFF need not ask Supabase.
  const result = await bffFetch("/api/v2/processing-authorization", {
    auth: "optional",
    headers: sent,
    cache: "no-store",
    timeoutMs: 10_000,
  });
  if (result.kind !== "response") throw new Error("network");
  return asRecord(result.body);
}

/* The last status this tab read. The Lab opens on it at once when it said
   authorized, so a later Take's first screen draws on the tap, while its own
   fresh read runs (LabEntryGate); anything else is read before it shows. */
let lastRead: AuthorizationStatus | null = null;

/** The last status read in this tab, if it was "authorized"; else null. */
export function lastAuthorized(): AuthorizationStatus | null {
  return lastRead?.kind === "authorized" ? lastRead : null;
}

export async function fetchAuthorization(): Promise<AuthorizationStatus> {
  const status = await readAuthorization();
  lastRead = status;
  return status;
}

async function readAuthorization(): Promise<AuthorizationStatus> {
  let row: Record<string, unknown> | null;
  try {
    row = await readAuthorizationRow();
    // A refused guest identity is forgotten and minted again, ONCE: a token
    // that no longer verifies (claimed, reset) must not follow the visitor
    // into the recording. A refusal after that is the reader's own.
    if (IDENTITY_REFUSED.has(str(row?.code)) && forgetRefusedGuestOwnerToken()) {
      row = await readAuthorizationRow();
    }
  } catch {
    return { kind: "error", message: AGREEMENT_UNREADABLE };
  }
  if (!row) return { kind: "error", message: AGREEMENT_UNREADABLE };
  if (IDENTITY_REFUSED.has(str(row.code))) {
    return { kind: "identity_failed", message: AGREEMENT_UNREADABLE };
  }

  const code = str(row.code) || "PROCESSING_POLICY_INACTIVE";
  const policy = policyOf(row);
  // A block is not a missing receipt: re-accepting leaves the person exactly
  // as blocked as before (PLF-T1). Checked before the policy, so a block is
  // never mistaken for "nothing to accept" either.
  const blocked = blockedStatus(row, code, policy);
  if (blocked) return blocked;
  if (!policy) return { kind: "unavailable", code };
  // The guest's acceptance is on record even when its own response was lost:
  // the identity now holds something and must be claimed, never dropped.
  if (row.authorized === true) await markGuestOwnerUsed();
  return authorizationOutcome(row, policy, code);
}

function blockedStatus(row: Record<string, unknown>, code: string, policy: ProcessingPolicy | null): AuthorizationStatus | null {
  if (row.authorized === true || code !== "PROCESSING_SERVICE_BLOCKED") return null;
  return {
    kind: "blocked",
    code,
    policy,
    pendingDeletion: mapPendingDeletion(row.pending_deletion),
  };
}

function authorizationOutcome(row: Record<string, unknown>, policy: ProcessingPolicy, code: string): AuthorizationStatus {
  if (row.authorized === true) return { kind: "authorized", policy };
  return {
    kind: "acceptance_required",
    policy,
    code,
    acceptedEarlierVersion: row.reacceptance_required === true,
    priorCountry: str(row.country_of_residence).trim().toLowerCase() || null,
  };
}

/** The account deletion a blocked status names, or null. */
export function pendingAccountDeletion(status: AuthorizationStatus): PendingDeletion | null {
  if (status.kind !== "blocked") return null;
  return status.pendingDeletion?.kind === "account" ? status.pendingDeletion : null;
}

export interface AcceptanceInput {
  policy: ProcessingPolicy;
  /** Lowercase code chosen from `policy.allowedCountries`. */
  countryOfResidence: string;
  locale: string;
  clientVersion: string;
  /** The optional purposes the person actually ticked, or [] if they
   *  declined. Sent on every acceptance: an empty array is the recorded "no",
   *  and omitting the field would be a missing answer instead. */
  optionalPurposes: readonly string[];
  /** One key per ACCEPTANCE ATTEMPT, held across retries of that attempt.
   *  The RPC stores it per principal and replays the same receipt for a
   *  repeated key, so a double tap creates one receipt — but a NEW attempt
   *  after a stale-policy refetch must carry a NEW key, because it is
   *  agreement to different bytes. */
  idempotencyKey: string;
}

export type AcceptanceResult =
  | { kind: "accepted"; receiptId: string; policyVersion: string }
  /** The policy moved under us. The caller MUST re-fetch and re-present, and
   *  must not resubmit with the hashes it already holds. */
  | { kind: "stale" }
  | { kind: "rejected"; code: string; message: string };

export function processingAcceptanceBody(input: AcceptanceInput) {
  const { policy } = input;
  return {
    policy_version: policy.policyVersion,
    // Sent back EXACTLY as received. Never recomputed — see the header note.
    terms_copy_sha256: policy.terms.sha256,
    privacy_copy_sha256: policy.privacy.sha256,
    ai_notice_copy_sha256: policy.aiNotice.sha256,
    agreement_copy_sha256: policy.agreementCopySha256,
    explicit_action: "agree_and_continue",
    // Only what was ticked. accept_..._v2 refuses a purpose that is not in the
    // policy, or one that IS required, so this array can only ever record a
    // real separable choice.
    optional_purposes: [...input.optionalPurposes],
    age_18_attested: true,
    country_of_residence: input.countryOfResidence.trim().toLowerCase(),
    locale: input.locale,
    client_version: input.clientVersion,
    idempotency_key: input.idempotencyKey,
  };
}

export async function acceptAuthorization(
  input: AcceptanceInput,
): Promise<AcceptanceResult> {
  const { policy } = input;
  const body = processingAcceptanceBody(input);
  let response: Response;
  let row: Record<string, unknown> | null;
  try {
    response = await fetch("/api/v2/processing-authorization", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await headers()) },
      body: JSON.stringify(body),
    });
    row = asRecord(await response.json().catch(() => null));
  } catch {
    return {
      kind: "rejected",
      code: "NETWORK",
      message: "The agreement could not be sent. Check your connection.",
    };
  }
  const code = str(row?.code);
  if (code === "PROCESSING_POLICY_STALE") return { kind: "stale" };
  if (response.ok && row?.authorized === true) {
    await markGuestOwnerUsed();
    // A first visit's agreement (backend N271); an account's is not counted.
    countFirstVisitIfGuest("agreed");
    return {
      kind: "accepted",
      receiptId: str(row.receipt_id),
      policyVersion: str(row.policy_version) || policy.policyVersion,
    };
  }
  return {
    kind: "rejected",
    code: code || "PROCESSING_AUTHORIZATION_FAILED",
    message: str(row?.error) || "The agreement could not be recorded.",
  };
}

/** Record that this principal was SHOWN the AI notice.
 *
 *  Article 50(1)/50(5) is about exposure, not about agreement, so this is
 *  written on render rather than on submit — a user who reads the notice and
 *  closes the screen was still informed, and `ai_notice_rendered` must say so.
 *  Best effort by design: a failed receipt must never block the screen the
 *  receipt is evidence of.
 */
export async function recordAiNoticeRendered(input: {
  aiNoticeVersion: string;
  surface: string;
  clientRenderId: string;
  clientVersion: string;
}): Promise<boolean> {
  try {
    const response = await fetch("/api/v2/processing-authorization/ai-rendered", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await headers()) },
      body: JSON.stringify({
        ai_notice_version: input.aiNoticeVersion,
        surface: input.surface,
        client_render_id: input.clientRenderId,
        rendered_at: new Date().toISOString(),
        client_version: input.clientVersion,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
