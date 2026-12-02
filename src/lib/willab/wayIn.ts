import type { LoungeMessage } from "@/services/api/loungeMessages";

// Read metadata from saved rows written by the former first-Take flow.

/** The backend's words this side matches or draws (signed: N453, N564,
 *  N572, N573; N592 approved). Every other line comes in the rows. */
export const WAY_IN_WORDS = {
  copyLink: "Copy my link ›",
  joinQuestions: "Your questions for people who join ›",
  /** The chat setup's own first tap (backend `chat_setup.SET_UP_MY_CHAT`). */
  setUpMyChat: "Set up my chat ›",
} as const;

type Meta = Record<string, unknown>;

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

/** The beat a row of the way in belongs to, or null for any other row. */
export function wayInBeat(message: Pick<LoungeMessage, "metadata">): string | null {
  const beat = (message.metadata as Meta | null | undefined)?.way_in;
  return typeof beat === "string" ? beat : null;
}

/** A way to go is drawn with its ›, by `ChatLink`: the backend's label
 *  without its trailing " ›". */
export function linkLabel(label: string): string {
  return label.replace(/\s*›$/, "");
}

/** The profile card in a row (slide 1 only, N453 item 2). */
export type WayInProfile = { name: string | null; role: string | null; about: string | null; topics: string[] };

export function profileOf(message: Pick<LoungeMessage, "metadata">): WayInProfile | null {
  const raw = (message.metadata as Meta | null | undefined)?.way_in_profile;
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Meta;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  return { name: text(p.name), role: text(p.role), about: text(p.about), topics: strings(p.topics) };
}

/** The ways to go under a row: "You're set."'s links for sharers, or "Open
 *  your feedback ›" once the feedback is ready. */
export function rowLinks(message: Pick<LoungeMessage, "metadata">): string[] {
  const meta = (message.metadata ?? {}) as Meta;
  const links = strings(meta.links);
  if (meta.opens === "feedback") return [...links, ...strings(meta.chips)];
  // After the walk, for sharers: the setup of their own chat in Will's chat
  // (backend `way_in._after_walk_row`, N578 item 4), in the setup's own words.
  if (meta.opens === "setup_chat") return [...links, WAY_IN_WORDS.setUpMyChat];
  return links;
}
