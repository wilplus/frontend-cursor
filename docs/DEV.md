# What is in the app today

The full page is the backend's [DEV.md](https://github.com/wilplus/backend-cursor/blob/main/docs/DEV.md). This file is the locked-screen section the design-lock check points at.

## See the panel locally

The tutor panel in N830, filled with the sketch's sample. No backend, no keys, no real students.

1. Clone this repo and install: `npm install`
2. Start it: `PANEL_PREVIEW=1 npm run dev`
3. Open http://localhost:3000/admin

The same command does nothing in production and nothing on Vercel. The words on these screens are a draft.

## Locked screens

These stay as they are. A visible change needs the founder's OK, and the commit names that OK. The files are in `scripts/flow-pages.txt` and `scripts/design-locked-files.txt`.

- Ideal Text and the feedback walk.
- The coach panel.
- The recording screens.
- The consent screens.
- The plan, where it is already built.
- AI voice in practice.

No new words on these screens without the founder's OK.

## Where it lives

- `src/components/willab/PageHeader.tsx`
- `src/components/willab/ProjectChat.tsx`
- `src/components/willab/chats/ChatComposer.tsx`
- `src/components/willab/chats/TopBar.tsx`
- `src/components/willab/walk/`
- `src/components/willab/WalkEnd.tsx`
- `src/components/willab/useDeckFeedbackWalk.tsx`
- `src/lib/willab/walkPlan.ts`
- `src/lib/willab/tempoStep.ts`
- `src/lib/willab/pace/`
- `src/components/willab/pace/`
- `src/services/api/reviewTempo.ts`
- `src/services/api/reviewLastFix.ts`
- `src/lib/willab/feedbackWalkModel.ts`
- `src/lib/willab/walkThread.ts`
- `src/lib/willab/lensScreen.ts`
- `src/lib/willab/walkMotion.ts`
- `src/lib/willab/walkLines.ts`
- `src/lib/willab/praiseLevels.ts`
- `src/lib/willab/walkPractise.ts`
- `src/lib/willab/walkTries.ts`
- `src/components/willab/useWaitScreen.ts`
- `src/lib/willab/waitHandover.ts`
- `src/components/willab/NextTakeShareScreen.tsx`
- `src/lib/willab/coachLink.ts`
- `src/components/willab/OtherAccountLink.tsx`
- `src/lib/willab/enrichmentSettle.ts`
- `src/components/willab/TypingDots.tsx`
- `src/components/willab/coachpanel/`
- `src/components/willab/coachwalk/`
- `src/lib/willab/coachPanelCopy.ts`
- `src/lib/willab/coachWalk.ts`
- `src/services/api/coachSpeakers.ts`
- `src/services/api/coachPlans.ts`
- `src/lib/willab/coachWalkCopy.ts`
- `src/lib/willab/coachPanel.ts`
- `src/components/willab/LabOverlay.tsx`
- `src/components/willab/RecordingRoadmap.tsx`
- `src/components/willab/recordingCopy.ts`
- `src/components/willab/useRecordingGestures.ts`
- `src/lib/willab/recordingGesture.ts`
- `src/components/willab/DiscardTakeDialog.tsx`
- `src/components/willab/RecordingAnalysisPresentation.tsx`
- `src/components/willab/ProcessingWait.tsx`
- `src/components/willab/SlideStage.tsx`
- `src/components/willab/labFade.tsx`
- `src/components/willab/Phase1AcceptanceFlow.tsx`
- `src/components/willab/WelcomeConsent.tsx`
- `src/components/willab/WelcomeExample.tsx`
- `src/components/willab/PolicyUpdate.tsx`
- `src/app/account/data-consent/page.tsx`
- `src/components/account/`
- `src/components/legal/LegalBackLink.tsx`
- `src/components/AppMenu.tsx`
- `src/lib/appMenuLinks.ts`
- `src/lib/legal/dataConsentCopy.ts`
- `src/lib/legal/deleteAccountCopy.ts`
- `src/lib/legal/acceptanceSteps.ts`
- `src/components/willab/Phase1AcceptanceGate.tsx`
- `src/components/willab/Mlc2FounderConsentGate.tsx`
- `src/components/willab/ConsentAsk.tsx`
- `src/components/legal/PublishedPolicyText.tsx`
- `src/components/invite/`
- `src/app/page.client.tsx`
- `src/app/example-drill/`
- `src/components/willab/PageHeader.tsx`
- `src/components/willab/IdealTextOverlay.tsx`
- `src/components/willab/IdealTextPastVersion.tsx`
- `src/lib/willab/pastIdealText.ts`
- `src/components/willab/IdealTextMenu.tsx`
- `src/components/willab/IdealTextEditor.tsx`
- `src/components/willab/IdealTextDocument.tsx`
- `src/components/willab/IdealTextSlide.tsx`
- `src/components/willab/TranscriptReviewDeck.tsx`
- `src/components/willab/DeckSlidePreview.tsx`
- `src/components/willab/DeckChunkModal.tsx`
- `src/components/willab/ParagraphSheet.tsx`
- `src/components/willab/HelperWordsSheet.tsx`
- `src/components/willab/ExportFormatDialog.tsx`
- `src/components/willab/idealEditCopy.ts`
- `src/components/willab/PresentMode.tsx`
- `src/lib/willab/presentationDocument.ts`
- `src/lib/willab/presentationDocx.ts`
- `src/lib/willab/presentationPdf.ts`
- `src/lib/willab/helperWordsOverlay.ts`
- `src/lib/willab/paragraphOverlay.ts`
- `src/components/willab/LoungeAiVoiceBubble.tsx`
- `src/services/api/aiVoice.ts`
- `src/components/willab/plan/`
- `src/lib/willab/planCopy.ts`
- `src/services/api/plan.ts`
