# What is in the app today

This page describes this branch. The backend page is `docs/DEV.md` in `wilplus/backend-cursor`.

## See the panel locally

1. `npm install`
2. `PANEL_PREVIEW=1 npm run dev`
3. Open http://localhost:3000/admin

No sign-in. The flag does nothing when `NODE_ENV` or `VERCEL_ENV` is production.

## The MVP

A signed-in person lands in the chat. The chat frame stays. Inside it, the person only records, then sees how trembling the voice was. The number comes only from the model. Connecting that model is a separate step. Until the model returns a number, no number is shown.

The menu keeps the name, the email, Settings, Privacy in the iPhone app, and Sign out. Settings keeps sign-in, delete account, and recording consent. Privacy and terms are unchanged. The tutor panel stays. The founder keeps Rings and Project deletions.

Transcript, Ideal Text, written feedback, Practise, tokens, About and Blog are gone.

## Locked screens

These stay as they are. A visible change needs the founder's OK, and the commit names that OK. The files are in `scripts/flow-pages.txt` and `scripts/design-locked-files.txt`.

- The chat frame: the composer and the microphone.
- The consent screens and Settings.
- The invitation page and the demo landing.
- The tutor panel.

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
- `src/components/admin/tutorPanel/`
