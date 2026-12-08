# WillpowerLab frontend

The Next.js frontend of WillpowerLab (willpowerlab.com, on Vercel). It talks to the backend,
[`wilplus/backend-cursor`](https://github.com/wilplus/backend-cursor) (Flask, Railway, Supabase), through
the BFF routes under `src/app/api/v2/*`.

## Start here

Every doc in both repos, with its label (In force, Reference, History or Archive), is listed in the
backend's master doc: **[`README.md` in `backend-cursor`](https://github.com/wilplus/backend-cursor/blob/main/README.md)** (backend N106).
The backend's `main` is the one source of truth (backend N95).

## This repo's own pages

**The rules (In force)**

- [`CLAUDE.md`](CLAUDE.md), and [`AGENTS.md`](AGENTS.md) for other coding agents
- [The Feedback walk and the chat](docs/flows/feedback-walk-and-chat.md)
- [The coach panel](docs/flows/coach-panel.md)
- [The Ideal Text page and its helper words](docs/flows/ideal-text.md)
- [The recording screens](docs/flows/recording-screens.md)
- [The consent screens and the Data & consent page](docs/flows/consent-screens.md)
- [The AI version of your voice in practice](docs/flows/ai-voice-practice.md)
- [The principles: the Sunday note and life goals](docs/flows/principles.md) · Founder-Approved: the Claude Code chat, 26 October 2026, "Own page, ring 6", to the principles having their own flow page (backend N182)
- [Customer requests: a client's customer asks, the answerer replies with a Take](docs/flows/customer-requests.md) · Founder-Approved: the Claude Code chat, 28 October 2026, "Approve as drafted", to the page (backend N229)

**How it works today (Reference)**

- [willab upload proxy (Cloudflare Worker)](cloudflare/upload-proxy/README.md)
- [WIL-74 principles (founder, 2026-10-20)](docs/PRINCIPLES-WIL-74.md)
- [Confidence recognizer — FE pointer](docs/SPEC-confidence-recognizer.md)
- [Life Panel FE — what shipped, what it assumes, what is still open](docs/life-panel-fe-status.md)
- [Life Panel — source artifacts still outside the repo](docs/life-panel-sources/README.md)
- [The Life Panel — implementation document](docs/life-panel-spec.md)
- [Backend phase 1 of the Chat Builder, ready to apply](docs/chat-builder/APPLY.md) · Founder-Approved: the owner's cloud-agent task, 16 November 2026, "build the prototype"
- [The speaking coach, as it is](docs/chat-builder/speaking-coach-source-of-truth.md) · Founder-Approved: Artur, overnight mission, 16 November 2026, "source the Speaking Coach inch-perfect"
- [Parity log](docs/chat-builder/parity-log.md) · Founder-Approved: Artur, overnight mission, 16 November 2026, "record each loop"
- [Apply Artur's chat](docs/chat-builder/APPLY-ARTURS-CHAT.md) · Founder-Approved: Artur, overnight mission, 16 November 2026, "instructions to apply it"
- [Usability audit](docs/chat-builder/usability-audit.md) · Founder-Approved: Artur, overnight mission, 16 November 2026, "usability audit for a 12-year-old"
- [UI audit](docs/chat-builder/ui-audit.md) · Founder-Approved: Artur, overnight mission, 16 November 2026, "simplicity and UI consistency audit"
- [Overnight report](docs/chat-builder/OVERNIGHT-REPORT.md) · Founder-Approved: Artur, overnight mission, 16 November 2026, "document everything"
- [Conversational builders, compared](docs/chat-builder/research.md) · Founder-Approved: Artur, 17 November 2026, research the conversational builders
- [The talk that builds the chat](docs/chat-builder/flow.md) · Founder-Approved: Artur, 17 November 2026, design the simplest flow
- [Usability rounds](docs/chat-builder/usability-rounds.md) · Founder-Approved: Artur, 17 November 2026, score the builder
- [Technical audit](docs/chat-builder/technical-audit.md) · Founder-Approved: Artur, 17 November 2026, can the builder define the chat
- [Day report](docs/chat-builder/DAY-REPORT.md) · Founder-Approved: Artur, 17 November 2026, document the day

**Pointers to the backend's rules (In force)**

- [Locked screens](docs/LOCKS.md)
- [Willab canonical product contract](docs/CANONICAL_PRODUCT_CONTRACT.md)

**Kept as written (History and Archive), because the rules or the code still name them**

- [The former practice Plan](docs/flows/the-plan.md) · History, retired by backend N739.
- [HANDOFF — frontend (willab), 2026-08-14](docs/HANDOFF.md)
- [The earlier, longer CLAUDE.md (2026-10-11)](docs/history/CLAUDE-2026-10-11.md)
- [Ideal-text flow — how the app talks to the user between takes](docs/ideal-text-flow-communication.md)
- [Designer brief — Wave 5 (October 2026)](docs/DESIGNER-BRIEF-wave5-2026-10.md)
- [SPEC — the in-thread top-up card (Lounge)](docs/SPEC-lounge-topup-card.md)
- [The two coach feedback lanes](docs/COACH-FEEDBACK-LANES.md)
- [Coach review flow — judgement first, one action per screen](docs/coach-review-flow/SPEC.md)

Each one's label is in the backend's master doc. The archived notes left `main` on 2026-10-21
(backend N107); every one is in git history, at
[the last commit that had them](https://github.com/wilplus/frontend-cursor/tree/501da43874460770310b24fafc664c4f5e606114/docs).

## Home docs for the code

Every part of the code has one home doc (backend N107 and N111). A session that changes code writes what
changed into the code's home doc, or into the pull request, never into a new file. "No page" means no doc
describes that part: the code and its comments do, and a rule about it goes into the backend's decisions log.
The files a flow page guards (`scripts/flow-pages.txt`) have that page as their home, whatever the table says.
The backend's table is in its [master doc](https://github.com/wilplus/backend-cursor/blob/main/README.md#6-home-docs-for-the-code).

- A pattern ending in `/` covers its whole folder; `*` stands for any part of one name; anything else is
  one file. When two rows match, the more exact pattern wins.
- Docs, tests and the repo's own settings files are not listed.
- New code in a folder or name group below is covered already. Anything else needs a row here, in the
  same pull request. `npm run check:docs` refuses code that no row covers, a pattern that matches nothing, and a home
  doc that is History or Archive.

<!-- code-homes:start -->
| Part of the code | Files | Home doc |
|---|---|---|
| The early speaking-coach admission and a project's practice checkpoint | `src/lib/admission.ts`, `src/lib/willab/practiceResume.ts` | [The recording screens](docs/flows/recording-screens.md) |
| The shared 1080px app content rail used by product pages and full-screen overlays | `src/lib/willab/layout.ts` | [The recording screens](docs/flows/recording-screens.md) |
| The shared app navbar used by full-screen product surfaces | `src/components/TopNavbar.tsx` | [The recording screens](docs/flows/recording-screens.md) |
| Processing wait copy and its one active-bubble state | `src/components/willab/processingCopy.ts`, `src/lib/willab/processingBubble.ts` | [The recording screens](docs/flows/recording-screens.md) |
| Feedback-walk completion, automatic Take feedback, and the project chat's raw transcript | `src/lib/willab/feedbackWalkState.ts`, `src/lib/willab/momentReached.ts`, `src/components/willab/chats/ChatTakeRecording.tsx`, `src/components/willab/useAutomaticTakeFeedback.ts`, `src/services/api/takeTranscript.ts` | [The Feedback walk and the chat](docs/flows/feedback-walk-and-chat.md) |
| A finished recording's handoff into its project chat and the processing screen | `src/components/willab/ProjectRecordingBubbles.tsx`, `src/components/willab/usePendingProjectTakes.ts` | [After a Take](docs/flows/feedback-walk-and-chat.md#a--after-a-take) |
| The recording screens: setting up a Take, the slides, the mic and recording | `src/components/willab/Lab*`, `src/components/willab/lab*`, `src/components/willab/Recording*`, `src/components/willab/useRecording*`, `src/components/willab/Presentation*`, `src/components/willab/presentation*`, `src/components/willab/ContextDocumentInput.tsx`, `src/components/willab/SlideStage.tsx`, `src/components/willab/pdfSlides.tsx`, `src/components/willab/DiscardTakeDialog.tsx`, `src/components/willab/FeelingsCheckIn.tsx`, `src/components/willab/willabFeelings.ts`, `src/components/willab/restoredSetup.ts`, `src/components/willab/willabLastSetup.ts`, `src/components/willab/audioUploadValidation.ts`, `src/lib/willab/labEntryHandover.ts`, `src/components/willab/OneProjectQuestion.tsx`, `src/lib/willab/oneProject.ts`, `src/lib/willab/setupDraft.ts`, `src/lib/willab/defaultDeck.ts`, `src/lib/willab/exploreArc.ts`, `src/lib/willab/takeOutbox.ts`, `src/lib/willab/takeResend.ts`, `src/components/willab/useTakeResend.ts`, `src/lib/willab/useNoPullToRefresh.ts`, `src/hooks/useDualCaptureMic.ts`, `src/lib/willab/takeHaptics.ts`, `src/hooks/useTakeMic.ts`, `src/hooks/useNativeTakeMic.ts`, `src/lib/willab/nativeTakeRecorder.ts`, `src/lib/willab/oneVoice.ts`, `src/services/api/arcSetup.ts`, `src/services/api/recordingConfig.ts`, `src/services/api/contextDocument.ts`, `src/services/api/presentationExtract.ts`, `src/app/api/v2/config/`, `src/app/api/v2/lab/presentation/`, `src/app/api/v2/explore/arc/[arcId]/setup/`, `src/app/api/v2/explore/arc/[arcId]/recording-roots/`, `src/app/api/v2/explore/arc/[arcId]/context-document/`, `src/app/dev/recording/`, `public/presentation/` | [`docs/flows/recording-screens.md`](docs/flows/recording-screens.md) |
| The wait while a Take is processed (voice mark, stage line, "Usually about a minute.") | `src/components/willab/Processing*`, `src/lib/willab/waitProgress.ts`, `src/app/dev/processing-wait/` | [`docs/flows/recording-screens.md`](docs/flows/recording-screens.md) |
| Sending a Take and following it through processing (upload, live status, retries) | `src/services/api/labRecording.ts`, `src/services/api/recordingProgress.ts`, `src/services/api/sessionReadout.ts`, `src/services/api/readouts.ts`, `src/components/willab/useLabReadoutLive.ts`, `src/components/willab/useFailedTakeRecheck.ts`, `src/components/willab/useStatusHydration.ts`, `src/components/willab/readout.ts`, `src/lib/willab/processingTake.ts`, `src/lib/sse.ts`, `src/app/api/v2/lab/recordings/`, `src/app/api/v2/user/readouts/`, `src/app/api/v2/user/sessions/` | [backend `docs/ASYNC-PIPELINE-QUEUE.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/ASYNC-PIPELINE-QUEUE.md) |
| The upload proxy that carries long recordings around Vercel | `cloudflare/upload-proxy/`, `src/lib/api/uploadProxy.ts` | [`cloudflare/upload-proxy/README.md`](cloudflare/upload-proxy/README.md) |
| The Ideal Text page: the text, its sheets, helper words, Presentation Mode and export | `src/components/willab/IdealText*`, `src/components/willab/idealText*`, `src/components/willab/Deck*`, `src/components/willab/Marked*`, `src/components/willab/Readout*`, `src/components/willab/useReadout*`, `src/components/willab/BlockVariant*`, `src/components/willab/blockVariant*`, `src/components/willab/AdditionsPanel.tsx`, `src/components/willab/AiGeneratedNote.tsx`, `src/components/willab/FeedbackFailedNotice.tsx`, `src/components/willab/LockPreviewText.tsx`, `src/components/willab/RichText.tsx`, `src/components/willab/PresentMode.tsx`, `src/components/willab/OpenChunkSheet.tsx`, `src/components/willab/paragraphSheetData.ts`, `src/components/willab/MomentPlayer.tsx`, `src/components/willab/CoachMessageSheet.tsx`, `src/components/willab/useCoachStep.ts`, `src/components/willab/feedbackPager.tsx`, `src/components/willab/useFeedbackFirst.ts`, `src/components/willab/usePractiseOffered.ts`, `src/components/willab/useReopenedJudgement.ts`, `src/components/willab/saveBehind.ts`, `src/components/willab/useArcDeckRef.ts`, `src/components/willab/useSaveIdealText.ts`, `src/components/willab/useSlideHeadlines.ts`, `src/components/willab/UpdateSlides.tsx`, `src/lib/willab/deck*`, `src/lib/willab/document*`, `src/lib/willab/helperWord*`, `src/lib/willab/ideal*`, `src/lib/willab/presentation*`, `src/lib/willab/tracked*`, `src/lib/willab/answeredBookmark.ts`, `src/lib/willab/bookmarkMotion.ts`, `src/lib/willab/changeJudgement.ts`, `src/lib/willab/chunkSteps.ts`, `src/lib/willab/emphasizeQuote.ts`, `src/lib/willab/markedEditorSerialize.ts`, `src/lib/willab/measureScreenFit.ts`, `src/lib/willab/paragraphOverlay.ts`, `src/lib/willab/phraseTokens.ts`, `src/lib/willab/pieceBadges.ts`, `src/lib/willab/readingBlocks.ts`, `src/lib/willab/richMarkers.ts`, `src/lib/willab/rootPhraseLayer.ts`, `src/lib/willab/aiGeneratedMark.ts`, `src/services/api/idealText.ts`, `src/services/api/saveIdealText.ts`, `src/services/api/projectDeck.ts`, `src/services/api/documentDecide.ts`, `src/services/api/blockVariants.ts`, `src/services/api/partLock.ts`, `src/services/api/bookmarkHistory.ts`, `src/services/api/suggestionFeedback.ts`, `src/services/api/confidentMomentBundles.ts`, `src/services/api/takeFeedback.ts`, `src/app/api/v2/explore/arc/[arcId]/ideal-text/`, `src/app/api/v2/explore/arc/[arcId]/parts/`, `src/app/api/v2/explore/arc/[arcId]/blocks/`, `src/app/api/v2/explore/arc/[arcId]/part-histories/`, `src/app/api/v2/explore/arc/[arcId]/prior-take/`, `src/app/api/v2/user/snippets/[snippetId]/suggestion-feedback/`, `src/app/dev/deck/`, `src/app/dev/marked-editor/` | [`docs/flows/ideal-text.md`](docs/flows/ideal-text.md) |
| Rooting-phrase qualification on a paragraph | `src/components/willab/RootingPhrase*`, `src/lib/willab/rootingPhrase*` | [backend `docs/ROOTING-PHRASE-QUALIFICATION-V1-IMPLEMENTATION.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/ROOTING-PHRASE-QUALIFICATION-V1-IMPLEMENTATION.md) |
| Native iPhone chat list, search, keyboard dock and loading mark | `src/lib/phone/chatSurface.ts`, `src/components/willab/chats/IPhoneChatWorkspace.tsx`, `src/components/willab/chats/IPhoneNavigation.tsx`, `src/components/willab/chats/IPhoneChatRows.ts`, `src/components/willab/chats/IPhoneChatSearch.tsx`, `src/components/willab/chats/IPhoneSearchTarget.tsx`, `src/components/willab/chats/iPhoneChatCopy.ts`, `src/components/willab/chats/iPhoneChat.css`, `src/components/willab/chats/useIPhoneComposer.ts`, `src/app/api/v2/chats/[chatId]/messages/search/` | [iPhone chat navigation](docs/flows/feedback-walk-and-chat.md#iphone-chat-navigation-n749) |
| Shared composer for chats and recording | `src/components/willab/chats/ChatComposer.tsx`, `src/components/willab/chats/useComposerVoice.tsx` | [Shared composer](docs/flows/feedback-walk-and-chat.md#shared-composer-n667) |
| Introduction questions and speaking date | `src/components/willab/SpeakingIntroChoices.tsx`, `src/components/willab/SpeakingDeadlineAction.tsx` | [Speaking Coach Introduction](docs/flows/feedback-walk-and-chat.md#speaking-coach-setup-n746) |
| One's own chats, one kind of chat (backend N700) | `src/services/api/ownChats.ts`, `src/app/api/v2/user/own-chats/`, `src/services/api/chatMessageSearch.ts`, `src/app/api/v2/user/chat-message-search/` | [Feedback walk and chat](docs/flows/feedback-walk-and-chat.md) |
| Human coach handoff | `src/components/willab/chats/HumanCoachHandoff.tsx`, `src/components/willab/chats/useHumanCoachReviewRows.ts`, `src/services/api/humanCoach.ts`, `src/app/api/v2/human-coach/`, `src/app/coach/private-review/` | [Feedback walk and chat](docs/flows/feedback-walk-and-chat.md#human-coach-handoff-n688) |
| Structured reply content shared across chats | `src/lib/willab/chatArtifact.ts` | [Shared chat artifacts](docs/flows/feedback-walk-and-chat.md#shared-chat-artifacts-n673) |
| The chat with Will (the Lounge): its thread, bubbles, the Take's asks and the /chat screen | `src/components/willab/Lounge*`, `src/components/willab/lounge*`, `src/components/willab/useLoungeThread.ts`, `src/components/willab/useChatTurnOutbox.ts`, `src/components/willab/ChatTurnRetry.tsx`, `src/lib/willab/chatTurnOutbox.ts`, `src/components/willab/Willab*`, `src/components/willab/useWillabFlow.ts`, `src/components/willab/willabHelpers.ts`, `src/components/willab/OfferBubble.tsx`, `src/components/willab/ReportCard.tsx`, `src/components/willab/IdealTextCard.tsx`, `src/components/willab/WillQuestion.tsx`, `src/components/willab/WillVoiceAnswer.tsx`, `src/components/willab/RecordingBar.tsx`, `src/components/willab/afterTake.ts`, `src/components/willab/feedbackCheck.ts`, `src/components/willab/flowCopy.ts`, `src/components/willab/unreadFeedback.ts`, `src/components/willab/NoticeBar.tsx`, `src/components/willab/usePinThreadBottom.ts`, `src/components/willab/useCoachBubbleFocus.ts`, `src/components/willab/SymmetricPair.tsx`, `src/lib/willab/leaveWords.ts`, `src/components/willab/TypingDots.tsx`, `src/components/willab/Linkified.tsx`, `src/components/willab/OtherAccountLink.tsx`, `src/components/willab/OneTopBar.tsx`, `src/components/willab/topUpCardGate.ts`, `src/components/willab/SnippetScreenShell.tsx`, `src/components/willab/useDocumentSettle.ts`, `src/lib/willab/newCoachFeedback.ts`, `src/lib/willab/openTrace.ts`, `src/lib/willab/linkify.ts`, `src/lib/willab/coachLink.ts`, `src/lib/willab/chatLink.ts`, `src/lib/willab/takeInProject.ts`, `src/lib/willab/documentSettle.ts`, `src/lib/willab/enrichmentSettle.ts`, `src/lib/chatBoot.ts`, `src/lib/funnel/`, `src/lib/productDiscovery.ts`, `src/hooks/usePublishLiveSubscription.ts`, `src/hooks/publishLiveTransition.ts`, `src/services/api/afterTake.ts`, `src/services/api/chatQuery.ts`, `src/services/api/chatSessionState.ts`, `src/services/api/loungeMessages.ts`, `src/services/api/feedbackCheck.ts`, `src/services/api/willQuestion.ts`, `src/services/api/coachFeedbackSeen.ts`, `src/services/api/whatsapp.ts`, `src/services/api/arcFeedback.ts`, `src/services/api/bootPrefetch.ts`, `src/services/api/productDiscoveries.ts`, `src/app/api/v2/chat/`, `src/app/api/v2/user/lounge/`, `src/app/api/v2/user/asks/`, `src/app/api/v2/user/whatsapp/`, `src/app/api/v2/user/coach-feedback/`, `src/app/api/v2/user/product-discoveries/`, `src/app/api/v2/user/presentations/`, `src/app/api/v2/user/takes/[takeSessionId]/feedback-response/`, `src/app/api/v2/user/takes/[takeSessionId]/feedback-responses/`, `src/app/api/v2/explore/arc/[arcId]/feedback/`, `src/app/api/v2/explore/arc/[arcId]/feedback-check/`, `src/app/api/v2/explore/arc/[arcId]/will-question/`, `src/app/api/v2/explore/arc/[arcId]/journey/`, `src/app/chat/` | [`docs/flows/feedback-walk-and-chat.md`](docs/flows/feedback-walk-and-chat.md) |
| The Feedback walk after a Take: praise, the Clearer version, practise, other speakers, the summary | `src/services/api/walkVoice.ts`, `src/app/api/v2/walk-voice/`, `src/components/willab/useWalkJournalPost.ts`, `src/components/willab/ConfidencePracticeOverlay.tsx`, `src/lib/willab/clearerPieces.ts`, `src/lib/willab/praiseReason.ts`, `src/hooks/useExerciseRenderedAck.ts`, `src/services/api/lineBank.ts`, `src/services/api/praiseReasons.ts`, `src/services/api/reviewSummary*`, `src/services/api/walkPractise.ts`, `src/services/api/practiceCheck.ts`, `src/services/api/confidentVoicePractice.ts`, `src/services/api/otherSpeakers.ts`, `src/services/api/momentEvents.ts`, `src/services/api/exerciseRendered.ts`, `src/services/api/journalPost.ts`, `src/app/api/v2/user/line-bank/`, `src/app/api/v2/user/confidence-practice/`, `src/app/api/v2/user/snippets/`, `src/app/api/v2/explore/arc/[arcId]/praise-reasons/`, `src/app/api/v2/explore/arc/[arcId]/review/`, `src/app/dev/feedback-walk/` | [`docs/flows/feedback-walk-and-chat.md`](docs/flows/feedback-walk-and-chat.md) |
| Speaking Coach project conversations, Take coverage and review, and the Chat Builder conversation | `src/components/willab/TakeReview.tsx`, `src/components/willab/CoachWordingCard.tsx`, `src/services/api/coachWording.ts`, `src/app/api/v2/explore/arc/[arcId]/coach-wording/`, `src/lib/willab/takeExchange.ts`, `src/components/willab/TakeReviewPracticeHistory.tsx`, `src/components/willab/chats/BuiltChatSection.tsx`, `src/components/willab/chats/useChatStructure.ts`, `src/services/api/takeReview.ts`, `src/services/api/chatStructure.ts`, `src/app/api/v2/chats/structure/`, `src/app/api/v2/explore/arc/[arcId]/review/` | [`docs/flows/feedback-walk-and-chat.md`](docs/flows/feedback-walk-and-chat.md) and [`docs/flows/ideal-text.md`](docs/flows/ideal-text.md) |
| The one player and the one set of judgement buttons, used across the app | `src/components/willab/SnippetWavePlayer.tsx`, `src/components/willab/NativeVideo.tsx`, `src/components/willab/ConfidenceLabelChips.tsx`, `src/components/results/`, `src/lib/media/` | [`docs/flows/feedback-walk-and-chat.md`](docs/flows/feedback-walk-and-chat.md) |
| Sharing the next Take and the speaker's communities; who hears this Take, the people ticked (N470, N479) | `src/components/willab/NextTakeShareScreen.tsx`, `src/lib/willab/nextTakeShare.ts`, `src/services/api/communities.ts`, `src/services/api/takeShares.ts`, `src/services/api/takeSends.ts`, `src/app/api/v2/user/takes/[takeSessionId]/send/`, `src/app/api/v2/user/takes/send/`, `src/app/api/v2/user/communities/`, `src/app/api/v2/user/takes/[takeSessionId]/share/`, `src/app/api/v2/user/takes/shares/`, `src/app/api/v2/user/takes/share/last/` | [`docs/flows/feedback-walk-and-chat.md`](docs/flows/feedback-walk-and-chat.md) |
| The coach panel: the queue, the blind Judge, the coach's words and video, the training corpus | `src/components/willab/Coach*`, `src/components/willab/coachChrome.tsx`, `src/components/willab/ConfidenceEvidenceReadout.tsx`, `src/components/willab/BlindExposureBoundary.tsx`, `src/components/willab/RaterLanguageGate.tsx`, `src/lib/willab/coach*`, `src/lib/willab/openSpeaker.ts`, `src/hooks/useCoach*`, `src/hooks/useCorpus*`, `src/services/api/coach*`, `src/services/api/machinePick.ts`, `src/services/api/speakingErrors.ts`, `src/services/api/trainingCorpus.ts`, `src/services/api/willBank.ts`, `src/app/api/v2/coach/`, `src/app/api/v2/admin/will-questions/`, `src/app/api/v2/admin/exercises/`, `src/app/coach/`, `src/app/admin/corpus/`, `src/app/dev/coach-panel/`, `src/app/dev/admin-library/`, `src/app/dev/corpus/` | [`docs/flows/coach-panel.md`](docs/flows/coach-panel.md) |
| Labels and learning: the one judging instrument, research, the golden set and the pace panel | `src/services/api/stateRatings.ts`, `src/services/api/learningExposures.ts`, `src/services/api/founderLearning.ts`, `src/hooks/useVisibleLearningExposure.ts`, `src/components/founder/`, `src/lib/founder/`, `src/app/api/v2/learning-exposures/`, `src/app/api/v2/research/`, `src/app/api/v2/admin/learning/`, `src/app/admin/research/`, `src/app/admin/pace/` | [backend `docs/LEARNING-AND-QUORUM.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/LEARNING-AND-QUORUM.md) |
| Will's private note about each speaker (the founder reads and corrects it) | `src/app/admin/users/[id]/SpeakerMemory.tsx`, `src/app/api/v2/admin/people/[id]/speaker-memory/` | [backend `docs/SPEAKER-MEMORY.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/SPEAKER-MEMORY.md) |
| The voice notebook in the chat | `src/components/willab/useVoiceNote*`, `src/services/api/voiceNotebook.ts`, `src/app/api/v2/notebook/`, `src/lib/willab/liveNoteWords.ts`, `src/lib/willab/liveStream.ts`, `src/lib/willab/voiceNoteOutbox.ts` | [backend `docs/WILL-LEARNING-PLAN.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/WILL-LEARNING-PLAN.md) |
| Saved practice-plan records, privacy access and the shared date picker (backend N739) | `src/components/willab/plan/`, `src/lib/willab/planCopy.ts`, `src/lib/willab/firstTake.ts`, `src/services/api/plan.ts`, `src/services/api/planConsent.ts`, `src/services/api/communityOffer.ts`, `src/app/api/v2/plan/`, `src/app/api/v2/me/community-offer/` | [`docs/flows/consent-screens.md`](docs/flows/consent-screens.md) |
| The principles: the Sunday note, life goals, your why and strengths | `src/lib/willab/lifeGoals.ts`, `src/lib/willab/sundayNote.ts`, `src/components/willab/SundayLens.tsx`, `src/components/willab/NotebookPrivacy.tsx`, `src/services/api/lifeGoals.ts`, `src/app/api/v2/life-goals/`, `src/app/panel/principles/`, `src/services/api/yourWhy.ts`, `src/services/api/lifeStrengths.ts`, `src/app/api/v2/your-why/`, `src/app/api/v2/strengths/`, `src/services/api/walkQuote.ts`, `src/app/api/v2/walk-quote/`, `src/components/willab/DumpScreen*`, `src/components/willab/DumpPullBar.tsx`, `src/lib/willab/dumpScreen*`, `src/lib/phone/dumpScreen.ts`, `src/components/willab/chats/ChatLens.tsx`, `src/app/dev/chat-lens/` | [`docs/flows/principles.md`](docs/flows/principles.md) |
| The Voice Album ("Practice yours", "Practice new") and what exercises do for one person | `src/app/voice-album/`, `src/components/willab/VoiceAlbum*`, `src/components/willab/PracticeNewQueue.tsx`, `src/services/api/voiceAlbum*`, `src/app/api/v2/voice-album/`, `src/app/admin/users/[id]/ExerciseEffects.tsx`, `src/app/api/v2/admin/people/[id]/practice-effects/` | [backend `docs/MLC3-EXERCISE-ADEQUACY-DESIGN.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/MLC3-EXERCISE-ADEQUACY-DESIGN.md) |
| Consent: the acceptance gate, consent asks in the chat, the policy documents and Data & consent; by invitation, the first page, the waitlist and members only (backend N471) | `src/components/invite/`, `src/services/api/access.ts`, `src/app/api/v2/me/`, `src/components/willab/Phase1AcceptanceGate.tsx`, `src/components/willab/Mlc2FounderConsentGate.tsx`, `src/components/willab/ConsentAsk.tsx`, `src/components/willab/AccountEndedState.tsx`, `src/lib/legal/`, `src/components/legal/`, `src/app/account/`, `src/app/privacy/`, `src/app/terms/`, `src/hooks/useAppMenuData.ts`, `src/lib/willab/project*`, `src/services/api/consentChoices.ts`, `src/services/api/accountSignIn.ts`, `src/app/api/v2/account/`, `src/services/api/trainingConsent.ts`, `src/services/api/mlc2Consent.ts`, `src/services/api/publishedPolicy.ts`, `src/services/api/accountDeletion.ts`, `src/services/api/projectArchive.ts`, `src/services/api/projectDeletion.ts`, `src/app/api/v2/user/training-consent/`, `src/app/api/v2/training-consent/`, `src/app/api/v2/user/mlc2-consent/`, `src/app/api/v2/projects/[projectId]/archive/`, `src/app/api/v2/projects/[projectId]/deletion-request/` | [`docs/flows/consent-screens.md`](docs/flows/consent-screens.md) |
| Processing authorization: the check every recording and provider call passes | `src/services/api/processingAuthorization.ts`, `src/app/api/v2/processing-authorization/` | [backend `docs/PHASE1-PROCESSING-RUNBOOK.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/PHASE1-PROCESSING-RUNBOOK.md) |
| The Life Panel | `src/app/panel/`, `src/components/life/`, `src/lib/life/`, `src/services/api/life.ts`, `src/app/api/v2/life/`, `src/app/dev/life-bets/` | [`docs/life-panel-spec.md`](docs/life-panel-spec.md) |
| The Life Panel's day card (the morning plan and the evening summary) | `src/app/panel/today/` | [backend `docs/life-checkin-learning-contract.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/life-checkin-learning-contract.md) |
| The journal (blog) and its editor | `src/app/blog/`, `src/app/cms/`, `src/components/journal/`, `src/services/api/journal.ts`, `src/services/api/journalAdmin.ts`, `src/services/api/journalServer.ts`, `src/app/api/v2/journal/`, `src/app/api/v2/internal/journal/` | [backend `docs/JOURNAL-SETUP.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/JOURNAL-SETUP.md) |
| Guests: a Take before sign-up, and sending a Take to a coach | `src/components/willab/Guest*`, `src/components/willab/PendingCoachSend.tsx`, `src/components/willab/usePendingSendHold.ts`, `src/components/willab/sendStatus.ts`, `src/components/willab/willabParked.ts`, `src/services/api/sendTakeToCoach.ts`, `src/app/api/v2/projects/[projectId]/takes/` | No page |
| Projects: the project picker and the list of a speaker's trainings | `src/components/willab/Project*`, `src/services/api/projects.ts`, `src/services/api/projectRename.ts`, `src/services/api/trainings.ts`, `src/app/api/v2/projects/`, `src/app/api/v2/user/trainings/` | No page |
| The iPhone app: a Capacitor shell that opens willpowerlab.com (backend N267) | `capacitor.config.ts`, `capacitor/`, `ios/`, `src/lib/phone/appearance.ts`, `src/lib/phone/swipeBack.ts`, `src/lib/nativePush.ts`, `src/lib/nativeLinks.ts`, `src/lib/nativeAppAgent.ts`, `src/app/.well-known/`, `src/app/api/v2/user/push-device/` | No page |
| Accounts and sign-in | `src/app/(auth)/`, `src/app/auth/`, `src/components/auth/`, `src/lib/auth/`, `src/app/api/auth/`, `src/app/api/v2/signup/`, `src/app/api/v2/first-visit/`, `src/lib/funnel/firstVisit.ts`, `src/components/phone/`, `src/lib/phone/`, `src/services/api/whatsappNumber.ts`, `src/app/(protected)/`, `src/lib/supabase/`, `src/middleware.ts`, `src/app/api/results/`, `src/components/willab/useSignedIn.ts`, `src/components/willab/useUserEmail.ts`, `src/components/willab/useUserId.ts`, `src/components/willab/useUserProfile.ts`, `src/services/api/userProfile.ts`, `src/app/api/v2/user/profile/` | No page |
| Tokens, prices and payments | `src/components/tokens/`, `src/hooks/useTokenWallet.ts`, `src/services/api/tokens.ts`, `src/services/api/subscribe.ts`, `src/app/api/v2/tokens/`, `src/app/api/v2/admin/tokens/`, `src/app/api/v2/user/offers/`, `src/app/(protected)/dashboard/pricing/` | No page |
| Previous booking confirmations (backend N739) | `src/app/book/`, `src/lib/booking/`, `src/app/api/v2/admin/booking/` | No page |
| The chats between users (ring 6, feature `chats`): the shared chat sidebar and active conversation pane (N671) and the join link with its page (N308, N328, N335); your chat on any website, `w.js` and its page (N567); Block and Report, and the reports in the CEO panel | `src/components/willab/chats/`, `src/app/w/`, `public/w.js`, `src/services/api/chatWidget.ts`, `src/lib/willab/chatAnswer.ts`, `src/services/api/chats.ts`, `src/services/api/assistants.ts`, `src/services/api/hostSetup.ts`, `src/services/api/chatBuilder.ts`, `src/lib/willab/chatBuilder/`, `src/app/api/v2/coaches/`, `src/app/api/v2/build/notice/`, `src/app/api/v2/user/takes/[takeSessionId]/answers/`, `src/services/api/takeMatches.ts`, `src/app/api/v2/chats/`, `src/app/api/v2/take-matches/`, `src/app/api/v2/takes/[sessionId]/match/`, `src/components/willab/TakeMatchSuggestion.tsx`, `src/app/api/v2/profile/`, `src/app/(protected)/profile/`, `src/app/c/`, `src/lib/chats/`, `src/components/ceo/CeoReports.tsx`, `src/app/api/v2/admin/ceo/chat-reports/`, `src/app/dev/chat-bar/` | [`docs/flows/customer-requests.md`](docs/flows/customer-requests.md) |
| The AI models (the model launchpad, ring 6, feature `ai_models`; backend N528, N563, N566): the rows under the people, the list, a model's page, the door, teaching, the one queue, the profile's section and the invite card; starting a model (backend N566 item 2, N570) | `src/components/willab/models/`, `src/services/api/models.ts`, `src/services/api/modelSetup.ts`, `src/app/api/v2/models/` | [backend `docs/LEARNING-AND-QUORUM.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/LEARNING-AND-QUORUM.md) |
| Archived Speaking Coach baseline pilot transport (backend N703) | `src/app/api/v2/experiments/baseline-pilot/`, `src/app/api/_lib/baselinePilot.ts`, `src/lib/willab/baselinePilotContract.ts` | [Chat Builder](docs/chat-builder/flow.md) |
| Feature rings: who gets a feature, launches and kill switches | `src/components/rings/`, `src/hooks/useRingState.ts`, `src/services/api/rings.ts`, `src/services/api/adminRings.ts`, `src/app/api/v2/admin/rings/`, `src/app/api/v2/user/rings/`, `src/app/admin/rings/` | [backend `docs/OPS-FLAGS-AND-RELEASES.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/OPS-FLAGS-AND-RELEASES.md) |
| The CEO panel on dev.willpowerlab.com (bugs and tasks) and the founder's roadmap | `src/components/ceo/`, `src/lib/ceo/`, `src/app/admin/ceo/`, `src/app/api/v2/admin/ceo/`, `src/components/founder/RoadmapPanel.tsx`, `src/services/api/roadmap.ts`, `src/app/admin/roadmap/`, `src/app/api/v2/admin/roadmap/` | No page |
| The pace scale's bench and meter (the tempo step) | `src/app/admin/pace-circle/`, `src/lib/willab/pace/`, `src/components/willab/pace/`, `src/services/api/reviewTempo.ts` | [The Feedback walk and the chat, §2 Tempo](docs/flows/feedback-walk-and-chat.md) |
| The admin console: people, users, deletion requests | `src/app/admin/`, `src/components/admin/`, `src/app/api/v2/admin/`, `src/lib/founder.ts`, `src/components/founder/FounderFrame.tsx` | No page |
| Audits: the PDF reports a coach uploads for a speaker | `src/app/audits/` | No page |
| The app's server routes: how they reach the backend | `src/app/api/_lib/`, `src/app/api/getAuth.ts`, `src/app/api/proxyResponse.ts`, `src/app/api/*.golden.json`, `src/lib/api/`, `src/services/api/glueContracts.golden.json`, `src/app/api/recordings/` | No page |
| The app shell: layout, header, locale foundation, error and loading screens, shared buttons and helpers | `src/app/layout.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/globals.css`, `src/app/icon.tsx`, `src/app/manifest.ts`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/fonts/`, `src/app/willab-logo/`, `src/app/game/`, `src/app/recordings/`, `src/components/Footer.tsx`, `src/components/Logo.tsx`, `src/components/SiteHeader.tsx`, `src/components/ui/`, `src/components/dashboard/`, `src/lib/utils.ts`, `src/lib/uuid.ts`, `src/lib/screenChrome.ts`, `src/lib/uiLocale.ts`, `src/lib/willabWindowEvents.ts`, `src/lib/lastCopy.ts`, `src/components/willab/ErrorState.tsx`, `src/components/willab/LoadingState.tsx`, `src/components/willab/OverlayCloseButton.tsx`, `src/components/willab/useBackDismiss.ts` | No page |
| Installing the app on a phone (home-screen app) | `src/components/pwa/`, `src/lib/pwa.ts`, `src/hooks/usePwaInstall.ts`, `public/sw.js`, `src/app/api/v2/user/home-screen/` | No page |
| The public pages: landing, about, unsubscribe, and the files in public/ | `src/app/page.tsx`, `src/app/page.client.tsx`, `src/app/about/`, `src/app/unsubscribe/`, `src/app/api/public/`, `public/` | No page |
| Build settings, packages and the repo's own check scripts | `package.json`, `package-lock.json`, `next.config.mjs`, `postcss.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, `vercel.json`, `vitest.config.ts`, `scripts/` | No page |
| The developer site's AI workbench: Waiting Room, Library, Experiments and Evals (backend N731) | `src/app/admin/ai/`, `src/components/admin/ai/`, `src/app/api/v2/user/speaking-calibration/`, `src/app/api/v2/user/speaking-patterns/`, `src/components/willab/chats/training/` | [AI voice in practice](docs/flows/ai-voice-practice.md) |
<!-- code-homes:end -->

## UI locale copy inventory

The locale foundation controls UI chrome only. It never selects the language of
coaching content, transcripts, feedback, or user-authored text. Polish remains a
safe English fallback until the founder approves each translation.

| EN source | Proposed PL | Screen/context | Status |
|---|---|---|---|
| `WillpowerLab 2026` | Not drafted | Global footer brand | Pending founder approval |
| `About us` | Not drafted | Global footer link | Draft — pending founder approval |
| `Blog` | Not drafted | Global footer link | Draft — pending founder approval |
| `Privacy` | Not drafted | Global footer link | Draft — pending founder approval |
| `Language` | Not drafted | Footer locale control accessible label | Draft — pending founder approval |
| `Use English` | Not drafted | EN locale choice accessible label | Draft — pending founder approval |
| `Use Polish` | Not drafted | PL locale choice accessible label | Draft — pending founder approval |
| `EN` / `PL` | Language codes only; no Polish product copy | Footer locale control visible choices | Structural, not translation copy |
| `Speaking coach` | `Trener wystąpień` | Product home | Founder-approved 2026-11-16 |
| `Start a new project` | `Rozpocznij nowy projekt` | Product home / project picker | Founder-approved 2026-11-16 |
| `Create new project` | `Utwórz nowy projekt` | Will quick action | Founder-approved 2026-11-16 |
| `Start your first project` | `Rozpocznij pierwszy projekt` | Empty project picker | Founder-approved 2026-11-16 |
| `What are you recording?` | `Co nagrywasz?` | Project picker | Founder-approved 2026-11-16 |
| `What is the topic?` | `Jaki jest temat?` | New-project setup | Founder-approved 2026-11-16 |
| `Do you have a time limit?` | `Czy masz limit czasu?` | New-project setup | Founder-approved 2026-11-16 |
| `Have slides to go with it?` | `Czy masz do tego slajdy?` | New-project setup | Founder-approved 2026-11-16 |
| `Upload your deck (PDF)` | `Prześlij prezentację (PDF)` | New-project slide upload | Founder-approved 2026-11-16 |
| `Start recording` | `Rozpocznij nagrywanie` | New-project setup | Founder-approved 2026-11-16 |
| `How do you feel?` | `Jak się czujesz?` | Pre-recording check | Founder-approved 2026-11-16 |

Integration point: `src/app/layout.tsx` resolves the request locale first and
seeds the single `UiLocaleProvider`; `src/components/Footer.tsx` mounts its
locale control. A manual EN/PL choice updates that provider and every mounted
subscriber immediately, without remounting a recording or waiting for a reload.
The footer brand and visible `About us`, `Blog`, and `Privacy` links intentionally
remain English in PL mode while their Polish copy is pending founder approval;
the table above is the source of truth and they must not be described as
translated. The complete founder-approved recording/project-setup inventory,
including every picker state, setup action, slide-upload error and later-Take
status line, is kept in
[`docs/flows/recording-screens.md`](docs/flows/recording-screens.md#project-entry-and-newcomer-setup-copy-inventory-polish).
Any future user profile preference must be a dedicated UI-locale field, not the
recording or coaching-language fields. Raw transcripts, feedback, typed project
and slide text, and generated coaching continue to use their immediate content
language rather than this UI table.

## Setup

- `npm install`
- Copy `.env.example` to `.env.local` and set Supabase + API URL.
- `npm run dev`

Xcode Cloud archives with pinned Swift packages. After changing Capacitor dependencies, run `npx cap sync ios` and `xcodebuild -resolvePackageDependencies -project ios/App/App.xcodeproj -scheme App`, then commit the updated `Package.resolved` with the dependency change.

## Scripts

- `npm run dev`: start the dev server
- `npm run build` / `npm run start`: production
- `bash scripts/local_ci.sh`: the merge gate, run locally before pushing (Node 22)
- `npm test` runs this checkout's tests. Nested `worktrees/` and `.codex-worktrees/` checkouts run their own tests from their own root, so their source aliases never mix with this checkout. Test story headers are the source for `docs/TEST-STORIES.csv`; regenerate it with `node scripts/stories-csv.mjs` after changing a story.
- Vitest uses two workers to keep DOM suites within their time budget on a busy workstation. Tests of delayed messages or clips advance a fake clock, so their assertions depend on elapsed application time rather than CPU scheduling.

## Older tooling

This repo once tracked tasks with [Task Master](https://docs.task-master.dev/) (`.taskmaster/`); its
files are archived (backend N106). Its commands still work: `npx task-master next`, `npx task-master list`.
