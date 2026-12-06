import { useRef, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import Logo from "@/components/Logo";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { useChatSurface } from "@/lib/phone/chatSurface";
import { canPullDump, openDumpScreen } from "@/lib/willab/dumpScreen";
import { PHONE_CHAT_COPY } from "./iPhoneChatCopy";

export default function IPhoneNavigation({ onBack, onProfile, profile, title, onTitle, subtitle, right, branded = false, backLabel }: {
  onBack?: () => void; onProfile?: () => void; profile?: ReactNode; title?: string; onTitle?: (() => void) | null;
  subtitle?: string | null; right?: ReactNode; branded?: boolean; backLabel?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const copy = PHONE_CHAT_COPY[useUiLocale()];
  const caption = backLabel ?? copy.chats;
  useChatSurface(ref, "bar", !right && !subtitle, () => {
    const header = ref.current;
    if (!header) return null;
    const style = getComputedStyle(header);
    return {
      branded, back: onBack ? caption : "", title: title ?? "", edits: Boolean(onTitle), profile: onProfile ? copy.profile : "",
      initial: header.querySelector(".iphone-profile")?.textContent ?? "", dump: branded && canPullDump(),
      leading: parseFloat(style.paddingInlineStart), trailing: parseFloat(style.paddingInlineEnd),
    };
  }, e => {
    if (e.action === "back") onBack?.();
    if (e.action === "profile") onProfile?.();
    if (e.action === "title") onTitle?.();
    if (e.action === "dump" && canPullDump()) openDumpScreen();
  });
  const label = <span className="flex min-w-0 flex-col items-center"><span data-chat-name className="max-w-full truncate text-base font-semibold">{title}</span>
    {subtitle && <span className="max-w-full truncate text-xs text-muted-foreground">{subtitle}</span>}</span>;
  return <header ref={ref} data-iphone-thread-header={title ? "" : undefined} data-chat-header={title ? "" : undefined}
    className={branded ? "iphone-toolbar" : "iphone-thread-nav"}>
    {branded && <Logo/>}
    {onBack && <button type="button" className="iphone-back self-center" onClick={onBack}><ChevronLeft size={22}/>{caption}</button>}
    {title && (onTitle ? <button type="button" onClick={onTitle} className="min-w-0 flex-1">{label}</button> :
      <span className="min-w-0 flex-1">{label}</span>)}
    {right}{profile}
  </header>;
}
