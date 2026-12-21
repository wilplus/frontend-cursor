# What is in the app today

This page describes this branch. The backend page is `docs/DEV.md` in `wilplus/backend-cursor`.

## The MVP

A signed-in person lands in the voice chat. The screen is a plain speaking screen on the white WillpowerLab surface, with the account menu and a round microphone. The microphone turns orange only while it is recording. During enrollment it shows all 6 sentences at once, and the person records them one at a time. The microphone follows the voice while they speak. After that they read a sentence and record it. The chat keeps reading the job until it finishes, then opens the next sentence. When the worker returns a clip, the chat plays the person's own recording and the generated line side by side. Draft sentences stay hidden except on the pilot path. `src/components/voice/VoiceChat.tsx`.

The landing stays as it is on main. `/accent` is the coach demo: the demo words without "What do I get as a tutor?", the Slavic take in the flat wave player, and the orange AI wave player. `/example-drill` stays as it is. After login, the menu keeps the name, the email, Settings, Privacy in the iPhone app, and Sign out. Settings keeps sign-in, delete account, and recording consent. Privacy and terms are unchanged. The tutor panel, Rings and Project deletions are gone.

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
