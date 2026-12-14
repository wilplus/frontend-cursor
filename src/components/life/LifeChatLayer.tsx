"use client";

const text = (value: unknown) => typeof value === "string" && value.trim() ? value : "";

function savedCard(raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const card = raw as Record<string, unknown>;
  if (!text(card.view)) return null;

  return {
    title: text(card.title),
    phrase: text(card.phrase),
    proposed: card.awaiting_approval === true,
    lines: Array.isArray(card.lines)
      ? card.lines.filter((line): line is string => typeof line === "string")
      : [],
  };
}

/** Keep earlier responses readable after their panel pages have retired. */
export function LifeChatCard({ raw }: { raw: unknown }) {
  const card = savedCard(raw);
  if (!card) return null;
  const { title, phrase, proposed, lines } = card;
  if (!title && !lines.length && !phrase && !proposed) return null;

  return (
    <div className="mt-2 max-w-[85%] rounded-2xl border border-border bg-background p-3.5">
      {title ? (
        <p className="text-[15px] font-medium text-foreground">{title}</p>
      ) : null}

      {lines.length > 0 ? (
        <ul className="mt-1.5 space-y-1">
          {lines.map((line, i) => (
            <li key={i} className="text-[15px] leading-relaxed text-foreground/90">
              {line}
            </li>
          ))}
        </ul>
      ) : null}

      {proposed ? (
        <p className="mt-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
          Proposed
        </p>
      ) : null}

      {phrase ? (
        <p className="mt-3 border-t border-border pt-3 text-[15px] italic leading-relaxed text-foreground/80">
          {phrase}
        </p>
      ) : null}
    </div>
  );
}
