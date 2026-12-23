# What is in the app today

This page describes this branch. The backend page is `docs/DEV.md` in `wilplus/backend-cursor`.

## The coach's practice loop

`/chat` asks the backend who the person is (`GET /api/v2/practice`): a coach goes to `/coach`, a coach's student gets the practice screen, and everyone else gets the voice chat below.

The student: the coach's prompt and the microphone; hear it, then "Send to {coach}"; wait; the one thing to fix with the coach's video, and the microphone again; then before and after, and the next prompt. A recording that did not send stays on the screen. At most 3 minutes, so it fits one request. `src/components/practice/StudentPractice.tsx`, `TakeRecorder.tsx`.

The coach, `/coach`: the first time, a name and what they coach. Then three tabs: Students (who is waiting first, and the invite link), Videos (each thing to fix and its video), Prompts. One student: hear the take, pick one thing or "it sounds good", send; on a second try, before and after, "Better" or "Not yet". A thing with no video opens the camera; the video goes in parts of 4 MB (`src/services/api/practice.ts`) and is reused for every later student. `src/components/practice/coach/`, `src/app/coach/`.

The app sends no mail, so "Tell {name}" opens the phone's share sheet, or copies the line and the link. The consent screen, unchanged, opens the first time someone starts to record or add a video (`src/components/practice/useAgreement.tsx`). Every word is in `src/components/practice/words.ts`, approved by the founder on 22 December 2026.

## The voice chat

A signed-in person without a coach lands in the voice chat once the backend opens it to them (`GET /api/v2/voice/pilot`); until then they keep today's chat. The screen is like a Grok bot on a soft light-grey surface: the person's chats on the left (a menu button opens them on a phone), a + button for a new chat, the ladder on top ("Sentence {n} of {total}" over one short bar per sentence, the done ones dark), the thread in the middle, and one black round microphone at the bottom. There is no typed reply. During enrollment the chat shows the intro, the current line large, and the other 5 lines below, and the person records them one at a time. After that the chat shows one sentence at a time. Each take adds to the thread: the person's own recording on the right, the coach's words on the left (what to work on, and the tip or "sounds right"), and the generated line in the person's voice, which plays once when it arrives. The chat keeps reading the job until it finishes, then shows the next step: the same sentence for the one retry, or the next sentence. A new chat goes on from the person's place on the ladder. Draft words stay hidden except for the allowlist. The microphone follows the voice while they speak. `src/components/voice/VoiceChat.tsx`, `src/components/voice/parts.tsx`, `src/components/voice/types.ts`, `src/components/voice/useRecorder.ts`, `src/app/api/v2/voice/`.

The landing stays as it is on main. `/accent` is the coach demo: the demo words without "What do I get as a tutor?", the Slavic take in the flat wave player, and the orange AI wave player. `/example-drill` stays as it is. The questions on these pages say that the recordings for the AI version of the voice go to our server; they named ElevenLabs until 23 December 2026, when the voice chat stopped using it. After login, the menu keeps the name, the email, Settings, Privacy in the iPhone app, and Sign out. Settings keeps sign-in, delete account, and recording consent. Privacy and terms are unchanged. The tutor panel, Rings and Project deletions are gone.

Transcript, Ideal Text, written feedback, Practise, tokens, About and Blog are gone.

## Locked screens

These stay as they are. A visible change needs the founder's OK, and the commit names that OK. The files are in `scripts/flow-pages.txt` and `scripts/design-locked-files.txt`.

- The chat frame: the composer and the microphone.
- The consent screens and Settings.
- The invitation page and the demo landing.

No new words on these screens without the founder's OK.

## Where it lives

- `src/components/mvp/MvpChat.tsx`
- `src/components/willab/chats/ChatComposer.tsx`
- `src/lib/willab/pace/`
- `src/components/willab/pace/`
- `src/components/willab/chats/ChatWorkspace.tsx`
- `src/components/willab/chats/TakeConversation.tsx`
- `src/components/willab/PageHeader.tsx`
- `src/components/willab/Phase1AcceptanceFlow.tsx`
- `src/app/account/data-consent/page.tsx`
- `src/components/account/`
- `src/components/legal/LegalBackLink.tsx`
- `src/components/legal/PublishedPolicyText.tsx`
- `src/lib/legal/dataConsentCopy.ts`
- `src/lib/legal/deleteAccountCopy.ts`
- `src/lib/legal/acceptanceSteps.ts`
- `src/components/AppMenu.tsx`
- `src/components/invite/`
- `src/app/page.client.tsx`
- `src/app/example-drill/`
- `src/app/accent/`
