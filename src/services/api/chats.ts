import { bffFetch } from "@/lib/api/bffFetch";
import type { Inquiry } from "./takeMatches";

/* The chats between users (backend N298, N302, N306, N311, N321, N351; rules:
   docs/flows/customer-requests.md §1 C1). Ring 6, feature `chats`: the
   backend answers 404 for anyone else, read here as nothing. Every read
   and write answers null on any failure; the caller keeps what it has. */

export type ChatKind = "team" | "customer";
/** A photo or a file comes from the "+" (N351): a file's body is its own
 *  name; a photo's is empty. A Take is one the other person sent you, or
 *  you them, with its tile (N470, N479). */
export type ChatMessageKind = "emoji" | "text" | "voice" | "photo" | "file" | "take";

/** `mine` and `meta` say whose a sent Take is and its number (N470). */
export type ChatLast = { kind: ChatMessageKind; body: string; created_at: string; mine?: boolean; meta?: Record<string, unknown> | null };
export type Chat = {
  id: string;
  kind: ChatKind;
  title: string;
  subtitle: string;
  last: ChatLast | null;
  /** Whose link you joined this chat through, while it has no message yet
   *  (backend N488); null or absent otherwise. */
  joined_through?: string | null;
  /** You have blocked the other person (backend N466). */
  blocked?: boolean;
  /** Whose assistant answers in this chat, "{name}'s assistant" (backend
   *  N578 item 1, N580 items 1 and 3), only for the chat builder's ring
   *  (`chat_builder`, N579 item 2); null or absent otherwise. */
  assistant?: string | null;
  /** An asking chat: a matched Take that reached you, not yet a chat of its
   *  own (backend N485, #1712). Drawn by InquiryThread. */
  inquiry?: Inquiry;
  /** A Take can be recorded here, through the one loop (backend N648 item
   *  8, #1961): the chat builder's ring, in one's chat with the speaking
   *  host, whose chat takes recordings and whose walk ends in an Ideal
   *  Text. Absent everywhere else. */
  takes?: boolean;
};
export type ChatMessage = {
  id: string;
  mine: boolean;
  author: string;
  kind: ChatMessageKind;
  body: string;
  meta: Record<string, unknown> | null;
  created_at: string;
  /** A voice note's words, once ready (backend N324, N331); null or absent
   *  until then, and for a voice note with none. */
  words?: string | null;
  /** An answer's slides (backend N355): when each one starts, in ms, for
   *  the strip that follows its voice. */
  slides?: number[];
};

/** The three emoji, each with one meaning everywhere (N311 item 1). */
export const CHAT_EMOJI = ["👍", "👀", "🙏"] as const;
export type ChatEmoji = (typeof CHAT_EMOJI)[number];

async function call(path: string, init: Parameters<typeof bffFetch>[1]): Promise<Record<string, unknown> | null> {
  try {
    const result = await bffFetch(path, { cache: "no-store", ...init });
    const body = result.kind === "response" && result.ok ? result.body : null;
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** The message a send answers, or null. */
function messageOf(body: Record<string, unknown> | null): ChatMessage | null {
  const message = body?.message;
  return message && typeof message === "object" ? (message as ChatMessage) : null;
}

function chatsOf(body: Record<string, unknown> | null): Chat[] | null {
  return body && Array.isArray(body.chats) ? (body.chats as Chat[]) : null;
}

export async function getChats(): Promise<Chat[] | null> {
  return chatsOf(await call("/api/v2/chats", { method: "GET" }));
}


/** A Take recorded in this chat, through the one loop (backend N648 item 8):
 *  the person's own Take, tagged with the chat it was made in, once. True
 *  once the backend kept the tag; never throws. */
export async function tagTakeMadeIn(chatId: string, take: string): Promise<boolean> {
  return (await call(`/api/v2/chats/${encodeURIComponent(chatId)}/take`, { method: "POST", json: { take } })) !== null;
}

export async function peekChatMessages(chatId: string): Promise<ChatMessage[] | null> {
  const data = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/messages/search`, { method: "GET" });
  return Array.isArray(data?.messages) ? data.messages as ChatMessage[] : null;
}

export async function getChatMessages(chatId: string): Promise<ChatMessage[] | null> {
  return (await getChatThread(chatId))?.messages ?? null;
}

/** A chat's messages, oldest first, and, for the one who joined it through
 *  someone's link, that person's first name (backend N308, N335 item 2) and
 *  whether a few of their questions come first (`joinedAsks`, N496); for
 *  the link's owner, the first name of who joined (`joinedBy`, N502 item 5);
 *  `blocked`, whether you have blocked the other person (N466). */
export async function getChatThread(chatId: string, around?: string): Promise<{
  messages: ChatMessage[];
  joinedThrough: string | null;
  joinedAsks: boolean;
  joinedBy: string | null;
  blocked: boolean;
} | null> {
  const suffix = around ? "?around=" + encodeURIComponent(around) : "";
  const body = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/messages${suffix}`, { method: "GET" });
  if (!body || !Array.isArray(body.messages)) return null;
  const name = (value: unknown) => (typeof value === "string" && value ? value : null);
  return {
    messages: body.messages as ChatMessage[],
    joinedThrough: name(body.joined_through),
    joinedAsks: body.joined_asks === true,
    joinedBy: name(body.joined_by),
    blocked: body.blocked === true,
  };
}

/** One of the link owner's questions, as its message carries it (backend
 *  N487): the answers to tap, and whether it takes more than one. */
export type SetupQuestion = { i: number; kind: string; answers: string[]; multi: boolean };

export function setupOf(message: ChatMessage): SetupQuestion | null {
  const setup = message.meta?.setup as Partial<SetupQuestion> | undefined;
  if (!setup || !Array.isArray(setup.answers) || setup.answers.length === 0 || setup.kind === "say") return null;
  return { i: Number(setup.i ?? 0), kind: String(setup.kind ?? "tap"), answers: setup.answers.map(String), multi: setup.multi === true };
}

/** The joiner's tap (N487 item 4): the answers picked, and for "Yes" to
 *  "Are you in a hurry?" the day from the date picker. What the joiner now
 *  sees comes back: their answer, then what follows; null on a refusal. */
export async function answerChatSetup(chatId: string, messageId: string, picked: string[], date?: string): Promise<ChatMessage[] | null> {
  const body = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/setup/${encodeURIComponent(messageId)}`, {
    method: "POST",
    json: date ? { picked, date } : { picked },
  });
  return body && Array.isArray(body.messages) ? (body.messages as ChatMessage[]) : null;
}

/** Whether the "+" opens the link (backend N534): the questions for people
 *  who join are set, none included. A failed read opens the link, as before. */
export async function joinQuestionsSet(): Promise<boolean> {
  const body = await call("/api/v2/chats/join-questions", { method: "GET" });
  return body?.set !== false;
}

/** "Set them" on the "+"'s note (backend N503, N534): Will asks the setup
 *  in his chat. True when he does (open his chat); false opens the link at
 *  once, as before. */
export async function beginJoinSetup(): Promise<boolean> {
  const body = await call("/api/v2/chats/join-questions/setup", { method: "POST", json: {} });
  return body?.started === true;
}

/** "Your questions for people who join ›": the summary again, in Will's chat. */
export async function joinSetupAgain(): Promise<boolean> {
  const body = await call("/api/v2/chats/join-questions/setup/again", { method: "POST", json: {} });
  return body?.started === true;
}

/** A tap, or one's own words, under Will's setup question (`to`, its
 *  client id). True once Will's next lines are written. */
export async function answerJoinSetup(to: string, answer: { picked: string } | { said: string }): Promise<boolean> {
  const body = await call("/api/v2/chats/join-questions/setup/answer", { method: "POST", json: { to, ...answer } });
  return Array.isArray(body?.messages);
}

/** Block (`true`) or unblock (`false`) the other person in a chat (backend
 *  N466): they can't send you messages or answers, and aren't told. True
 *  once the backend says the chat is so; false on any refusal. */
export async function setChatBlocked(chatId: string, blocked: boolean): Promise<boolean> {
  const path = `/api/v2/chats/${encodeURIComponent(chatId)}/block`;
  const body = await call(path, blocked ? { method: "POST", json: {} } : { method: "DELETE" });
  return body?.blocked === blocked;
}

/** "Not now" under what someone asked me (backend N483 item 3, N493 item 3):
 *  nobody is told; the system keeps it once as behavioural data (N504 item
 *  2). Best effort: the bar gives the emoji back whatever it answers. */
export async function declineInChat(chatId: string, messageId: string): Promise<boolean> {
  const body = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/not-now`, {
    method: "POST",
    json: {},
  });
  return body?.kept === true;
}

/** Report the other person (backend N466): the chat's last five messages
 *  go to WillpowerLab; `block` blocks them too. Whether they are now
 *  blocked, or null when the report was refused. */
export async function reportChat(chatId: string, block: boolean): Promise<{ blocked: boolean } | null> {
  const body = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/report`, { method: "POST", json: { block } });
  return body?.reported === true ? { blocked: body.blocked === true } : null;
}

/** A report as the founder reads it in the CEO panel (backend N466): who
 *  reported whom, when, whether they blocked too, and the five messages. */
export type ChatReportMessage = { author: string; kind: ChatMessageKind; body: string; words: string | null; created_at: string };
export type ChatReport = {
  id: string;
  created_at: string;
  reporter: string;
  reported: string;
  blocked: boolean;
  handled_at: string | null;
  messages: ChatReportMessage[];
};

/** The reports, for the founder only; null when refused. */
export async function getChatReports(): Promise<ChatReport[] | null> {
  const body = await call("/api/v2/admin/ceo/chat-reports", { method: "GET" });
  return body && Array.isArray(body.reports) ? (body.reports as ChatReport[]) : null;
}

/** "Mark as read": when it was, or null when refused. */
export async function markChatReportHandled(reportId: string): Promise<string | null> {
  const body = await call(`/api/v2/admin/ceo/chat-reports/${encodeURIComponent(reportId)}/handled`, { method: "POST", json: {} });
  return typeof body?.handled_at === "string" ? body.handled_at : null;
}

/** The caller's own join link (backend N308): its path, "/c/<token>". */
export async function getMyChatLink(): Promise<string | null> {
  const body = await call("/api/v2/chats/link", { method: "GET" });
  return typeof body?.path === "string" ? body.path : null;
}

/** Whether a join link opens anything, before anyone signs in (backend
 *  N308): the first page's link field asks before it goes to the join page
 *  (N471). A wrong or replaced link is 404. */
export async function joinLinkOpens(token: string): Promise<boolean> {
  try {
    const result = await bffFetch(`/api/v2/chats/join/${encodeURIComponent(token)}`, {
      method: "GET",
      auth: "optional",
      cache: "no-store",
    });
    return result.kind === "response" && result.ok;
  } catch {
    return false;
  }
}

/** Joining through someone's link (backend N308, N328): the chat made, or
 *  found, for the two; "signin" when there is no session; "refused" for
 *  anything else (your own link, a link that no longer works, no ring). */
export type JoinResult = { kind: "joined"; chatId: string } | { kind: "signin" } | { kind: "refused" };

export async function joinChatLink(token: string): Promise<JoinResult> {
  try {
    const result = await bffFetch(`/api/v2/chats/join/${encodeURIComponent(token)}`, {
      method: "POST",
      json: {},
      cache: "no-store",
    });
    if (result.kind === "unauthenticated") return { kind: "signin" };
    if (result.kind !== "response") return { kind: "refused" };
    if (result.status === 401) return { kind: "signin" };
    const chat = result.ok && result.body && typeof result.body === "object" ? (result.body as { chat?: { id?: unknown } }).chat : null;
    return chat && typeof chat.id === "string" ? { kind: "joined", chatId: chat.id } : { kind: "refused" };
  } catch {
    return { kind: "refused" };
  }
}

export async function sendChatEmoji(chatId: string, emoji: ChatEmoji): Promise<ChatMessage | null> {
  const body = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/messages`, {
    method: "POST",
    json: { kind: "emoji", body: emoji },
  });
  return messageOf(body);
}

/** Where a photo or a file in the chat opens from (N351). */
export function chatFileSrc(chatId: string, messageId: string): string {
  return `/api/v2/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/file`;
}

/** What a send that answers a question brings back: the answer, then the
 *  host's next lines; or the one message of a send that answers nothing. */
function sentOf(body: Record<string, unknown> | null): ChatMessage[] | null {
  // In a chat set up with the blank setup, what comes back follows at once
  // (backend N616 item 4): {reply: {messages}}; {reply: {waits: true}} adds none.
  const reply = (body?.reply as { messages?: unknown } | undefined)?.messages;
  const after = Array.isArray(reply) ? (reply as ChatMessage[]) : [];
  if (body && Array.isArray(body.messages)) return [...(body.messages as ChatMessage[]), ...after];
  const message = messageOf(body);
  return message ? [message, ...after] : null;
}

/** Typed words sent in a chat (backend N610 item 8, backend #1880): the
 *  emoji's own route with {"kind": "text", "body", "to"?}, 1 to 2000
 *  characters. `to` is the other person's waiting question when the words
 *  answer it: then {"message", "messages": [the answer, the host's next
 *  lines]}; without it the words are a question of my own. Refused (null)
 *  where the chat takes no typing, or the question takes a pick. */
export async function sendChatText(chatId: string, words: string, to: string | null = null): Promise<ChatMessage[] | null> {
  const body = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/messages`, {
    method: "POST",
    json: { kind: "text", body: words, ...(to ? { to } : {}) },
  });
  return sentOf(body);
}

/** The photo a question asks for (backend N610 item 4, backend #1880):
 *  multipart `file` to that question's own route; the photo, then the
 *  host's next lines. */
export async function answerChatPhoto(chatId: string, messageId: string, photo: Blob, name: string): Promise<ChatMessage[] | null> {
  const form = new FormData();
  form.append("file", photo, name);
  const path = `/api/v2/chats/${encodeURIComponent(chatId)}/setup/${encodeURIComponent(messageId)}/photo`;
  const body = await call(path, { method: "POST", timeoutMs: 60_000, body: form });
  return body && Array.isArray(body.messages) ? (body.messages as ChatMessage[]) : null;
}

/** A file sent in a chat: multipart `file` to the chat's file route,
 *  answering {"message"}. The backend route is POST /v2/chats/<id>/file,
 *  the same shape as the photo route. */
export async function sendChatFile(chatId: string, file: Blob, name: string): Promise<ChatMessage | null> {
  const form = new FormData();
  form.append("file", file, name);
  return messageOf(await call(`/api/v2/chats/${encodeURIComponent(chatId)}/file`, { method: "POST", timeoutMs: 60_000, body: form }));
}

/** A photo sent in a chat (backend N351): multipart `file` to the chat's
 *  photo route, answering {"message"}. */
export async function sendChatPhoto(chatId: string, photo: Blob, name: string): Promise<ChatMessage | null> {
  const form = new FormData();
  form.append("file", photo, name);
  return messageOf(await call(`/api/v2/chats/${encodeURIComponent(chatId)}/photo`, { method: "POST", timeoutMs: 60_000, body: form }));
}

/** An answer recorded with "Record an answer" (backend N363), sent as soon
 *  as its Take is uploaded: a voice message that plays the speaker's own
 *  Take, up to five minutes. `holdMs`, what is left of its 5 seconds, holds
 *  it on the server, where Undo can still take it back (N441 item 3). Any
 *  refusal answers null. */
export async function sendChatAnswer(chatId: string, take: string, durationMs: number, holdMs = 0, asks = false): Promise<ChatMessage | null> {
  // A question (N483 item 4) goes the same way to its own route, which marks
  // it for the other person to answer.
  const body = await call(`/api/v2/chats/${encodeURIComponent(chatId)}/${asks ? "question" : "answer"}`, {
    method: "POST",
    json: { take, duration_ms: Math.round(durationMs), hold_ms: Math.max(0, Math.round(holdMs)) },
  });
  return messageOf(body);
}

/** Undo (backend N345 item 2, N441): the answer held on the server
 *  (`message`) is taken back, and Will says so in the speaker's chat with
 *  him; `project`, the answer's own, names it before its message exists.
 *  "sent" when it had already gone (409); "failed" for anything else. */
export async function undoChatAnswer(
  chatId: string,
  answer: { message: string | null; project: string },
): Promise<"undone" | "sent" | "failed"> {
  try {
    const result = await bffFetch(`/api/v2/chats/${encodeURIComponent(chatId)}/answer/undo`, {
      method: "POST",
      json: answer,
      cache: "no-store",
    });
    if (result.kind !== "response") return "failed";
    if (result.status === 409) return "sent";
    return result.ok ? "undone" : "failed";
  } catch {
    return "failed";
  }
}

/** Where a voice message in the chat plays from. */
export function chatVoiceSrc(chatId: string, messageId: string): string {
  return `/api/v2/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/audio`;
}

/** A person's profile (backend N366): your own, or the other person's in a
 *  chat, with the photos and files shared. `chat_id` names the chat a photo
 *  or a file is in. */
export type SharedItem = { id: string; chat_id: string; name: string; created_at: string };
export type Profile = {
  /** Whose profile, once the backend sends it: another person's AI models
   *  are read by it (backend #1869's GET /v2/models/profile/<user_id>). */
  user_id: string | null;
  name: string;
  role: string | null;
  about: string | null;
  about_edited_at: string | null;
  has_photo: boolean;
  photos: SharedItem[];
  files: SharedItem[];
};

function profileOf(body: Record<string, unknown> | null): Profile | null {
  if (!body || typeof body.name !== "string") return null;
  const items = (x: unknown) => (Array.isArray(x) ? (x as SharedItem[]) : []);
  return {
    user_id: typeof body.user_id === "string" ? body.user_id : null,
    name: body.name,
    role: typeof body.role === "string" ? body.role : null,
    about: typeof body.about === "string" ? body.about : null,
    about_edited_at: typeof body.about_edited_at === "string" ? body.about_edited_at : null,
    has_photo: body.has_photo === true,
    photos: items(body.photos),
    files: items(body.files),
  };
}

export async function getMyProfile(): Promise<Profile | null> {
  return profileOf(await call("/api/v2/profile", { method: "GET" }));
}

export async function getTheirProfile(chatId: string): Promise<Profile | null> {
  return profileOf(await call(`/api/v2/chats/${encodeURIComponent(chatId)}/profile`, { method: "GET" }));
}

/** Change your name, who you are or your About; null when refused. */
export async function saveMyProfile(change: { name?: string; role?: string; about?: string }): Promise<Profile | null> {
  return profileOf(await call("/api/v2/profile", { method: "PATCH", json: change }));
}

export async function setMyPhoto(photo: Blob, name: string): Promise<boolean> {
  const form = new FormData();
  form.append("file", photo, name);
  const body = await call("/api/v2/profile/photo", { method: "PUT", timeoutMs: 60_000, body: form });
  return body?.has_photo === true;
}

export async function dropMyPhoto(): Promise<boolean> {
  const body = await call("/api/v2/profile/photo", { method: "DELETE" });
  return body?.has_photo === false;
}

/** Where a profile photo is shown from; `v` changes it once it is replaced. */
export function profilePhotoSrc(chatId: string | null, v = 0): string {
  const base = chatId ? `/api/v2/chats/${encodeURIComponent(chatId)}/profile/photo` : "/api/v2/profile/photo";
  return v ? `${base}?v=${v}` : base;
}
