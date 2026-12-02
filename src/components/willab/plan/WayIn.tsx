"use client";

import type { ReactNode } from "react";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import { WAY_IN_WORDS, linkLabel, profileOf, rowLinks, wayInBeat, type WayInProfile } from "@/lib/willab/wayIn";
import { ChatLink, ChatLinks } from "@/components/willab/WillQuestion";
import { CopyLinkLine } from "@/components/willab/chats/JoinSetup";

// Read-only rendering for old conversation rows (N739).

/** What a way in row needs from the Lounge. */
export type WayInRowCtx = {
  /** "Open your feedback ›": Take 1's walk. */
  onOpenFeedback?: () => void;
  /** "Your questions for people who join ›": the summary again. */
  onJoinQuestions?: () => void;
  /** "Set up my chat ›" after the walk, for sharers: the setup of their own
   *  chat in Will's chat, begun (or its open question asked again). Absent
   *  without the chat builder's ring: the link is then not drawn. */
  onSetUpChat?: () => void;
  /** False in the ring's speaking chat: "Copy my link ›" and "Your questions
   *  for people who join ›" are about one's own chat, so Will's chat shows
   *  them instead (N636 item 3). */
  ownChatLinks?: boolean;
};

/** The way in's links about one's own chat (N636 item 3). */
export const OWN_CHAT_LINKS: readonly string[] = [WAY_IN_WORDS.copyLink, WAY_IN_WORDS.joinQuestions];

/** "Here's how others will see you:": the card from slide 1, the name from
 *  sign-up, the role, one line of About, up to three "Ask about {topic}"
 *  (N453 item 2). Others see it only after "That's right". */
export function WayInProfileCard({ profile }: { profile: WayInProfile }) {
  return (
    <div
      data-row="app"
      data-way-in-profile=""
      className="mr-auto flex w-[85%] flex-col gap-1.5 rounded-[18px] border border-[#E6E6E6] dark:border-border bg-white dark:bg-card p-4 shadow-[0_6px_20px_-14px_rgba(0,0,0,0.25)]"
    >
      {profile.name ? <div className="text-[17px] font-semibold leading-snug">{profile.name}</div> : null}
      {profile.role ? <div className="text-[14.5px] leading-[1.4] text-[#4A4A4A] dark:text-foreground/80">{profile.role}</div> : null}
      {profile.about ? <div className="text-[14.5px] leading-[1.4] text-[#4A4A4A] dark:text-foreground/80">{profile.about}</div> : null}
      {profile.topics.length ? (
        <div className="mt-1 flex flex-col items-start gap-1.5">
          {profile.topics.map((topic) => (
            <span key={topic} className="rounded-full bg-muted px-3 py-1 text-[13.5px] text-foreground">
              {topic}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function WayLink({ label, ctx }: { label: string; ctx: WayInRowCtx }) {
  if (label === WAY_IN_WORDS.copyLink) return <CopyLinkLine />;
  const onClick =
    label === WAY_IN_WORDS.joinQuestions
      ? ctx.onJoinQuestions
      : label === WAY_IN_WORDS.setUpMyChat
        ? ctx.onSetUpChat
        : ctx.onOpenFeedback;
  return <ChatLink label={linkLabel(label)} onClick={onClick} />;
}

/** A row of the way in drawn its own way: the profile card, or Will's
 *  bubble with its ways to go ("You're set." for sharers, "Your feedback is
 *  ready."). Null for one drawn as any other bubble. */
export function wayInRowFor(message: LoungeMessage, ctx: WayInRowCtx): ReactNode | null {
  if (wayInBeat(message) === null || message.role === "user") return null;
  const profile = profileOf(message);
  if (profile) return <WayInProfileCard profile={profile} />;
  // "Set up my chat ›" only where the setup can begin (the builder's ring).
  const links = rowLinks(message).filter(
    (label) => (label !== WAY_IN_WORDS.setUpMyChat || ctx.onSetUpChat) && (ctx.ownChatLinks !== false || !OWN_CHAT_LINKS.includes(label)),
  );
  if (links.length === 0) return null;
  return (
    <>
      <div data-row="app" data-bubble className="mr-auto max-w-[85%] whitespace-pre-wrap rounded-2xl bg-muted px-3 py-2 text-[15px] text-foreground">
        {message.body}
      </div>
      <ChatLinks>
        {links.map((label) => (
          <WayLink key={label} label={label} ctx={ctx} />
        ))}
      </ChatLinks>
    </>
  );
}
