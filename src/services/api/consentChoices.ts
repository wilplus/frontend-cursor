/* -------------------------------------------------------------------------- */
/*  The choices a person can change after accepting (founder 2026-09-25).    */
/*                                                                            */
/*  personalised_practice — the one optional tick. Turning it off stops       */
/*  exercises being chosen from their recordings and deletes their practice   */
/*  recordings.                                                                */
/*  sensitive_information — the consent the required tick gives. Withdrawing  */
/*  it stops new recording only; reading and exporting are untouched, and    */
/*  agreeing again resumes it.                                                 */
/*                                                                            */
/*  Backend: GET/POST /v2/processing-authorization/choices, the one boundary  */
/*  that decides. Nothing here decides anything; it reads and sends.          */
/* -------------------------------------------------------------------------- */
import { getAuthToken } from "@/lib/api/auth-client";
import { GUEST_OWNER_HEADER, readGuestOwnerToken } from "./guestOwner";

export type ConsentChoice = "personalised_practice" | "sensitive_information";

export interface ConsentChoices {
  /** False when there is no accepted agreement to change yet. */
  hasReceipt: boolean;
  personalisedPractice: boolean;
  sensitiveInformation: boolean;
  /** Present only after turning practice off: false while deletion is still
   *  finishing in the background. */
  practiceErasureComplete: boolean | null;
  /** Whether the policy in force offers practice as a choice at all. False
   *  under Privacy 3.4 (N55, N66.2), where practice is part of the service:
   *  then neither the acceptance tick nor the Settings card is shown, and
   *  the server refuses a tick for it. True when the server does not say. */
  practiceOffered: boolean;
}

/** The guest owner token as always, and, signed in, the session's Bearer,
 *  so the BFF need not ask Supabase Auth who this is before it forwards
 *  (getAccessToken in api/_lib/backend.ts). */
async function headers(): Promise<Record<string, string>> {
  const guest = readGuestOwnerToken();
  const session = await getAuthToken();
  return {
    ...(guest ? { [GUEST_OWNER_HEADER]: guest } : {}),
    ...(session ? { Authorization: `Bearer ${session}` } : {}),
  };
}

export function mapConsentChoices(raw: unknown): ConsentChoices | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.has_receipt !== "boolean") return null;
  const erasure = r.practice_erasure && typeof r.practice_erasure === "object"
    ? (r.practice_erasure as Record<string, unknown>).complete
    : null;
  return {
    hasReceipt: r.has_receipt,
    personalisedPractice: r.personalised_practice === true,
    sensitiveInformation: r.sensitive_information === true,
    practiceErasureComplete: typeof erasure === "boolean" ? erasure : null,
    practiceOffered: Array.isArray(r.optional_purposes) ? r.optional_purposes.length > 0 : true,
  };
}

/** The choices in force, or null when they could not be read. */
export async function fetchConsentChoices(): Promise<ConsentChoices | null> {
  try {
    const res = await fetch("/api/v2/processing-authorization/choices", {
      method: "GET",
      headers: await headers(),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return mapConsentChoices(await res.json().catch(() => null));
  } catch {
    return null;
  }
}

function idempotencyKey(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `choice-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

/** Change one choice. Returns the choices now in force, or null on failure. */
export async function setConsentChoice(
  choice: ConsentChoice,
  enabled: boolean,
): Promise<ConsentChoices | null> {
  try {
    const res = await fetch("/api/v2/processing-authorization/choices", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await headers()) },
      body: JSON.stringify({
        choice,
        enabled,
        idempotency_key: idempotencyKey(),
        client_version: "web",
      }),
    });
    if (!res.ok) return null;
    // The sheets' Practise follows the choice now in force.
    forgetPractiseOffered();
    return mapConsentChoices(await res.json().catch(() => null));
  } catch {
    return null;
  }
}

/* Whether Practise may be offered on the speaker's sheets (F1 Repair Plan
 * Phase 4). False when Personalised practice is explicitly off, and also when
 * sensitive information is withdrawn (B6-3): withdrawing it stops NEW
 * recording, a practice attempt is new recording, and the attempt route
 * requires both choices. Unknown (no agreement yet, a failed read) leaves the
 * server to decide, as before. Read once per page and dropped whenever a
 * choice changes. */
let practiseKnown: boolean | null = null;
let practiseInFlight: Promise<boolean> | null = null;

export function practiseOfferedNow(): boolean | null {
  return practiseKnown;
}

export function readPractiseOffered(): Promise<boolean> {
  practiseInFlight ??= fetchConsentChoices()
    .then((choices) => {
      practiseKnown = !(
        choices?.hasReceipt === true &&
        (choices.personalisedPractice === false ||
          choices.sensitiveInformation === false)
      );
      return practiseKnown;
    })
    .finally(() => {
      practiseInFlight = null;
    });
  return practiseInFlight;
}

export function forgetPractiseOffered(): void {
  practiseKnown = null;
}
