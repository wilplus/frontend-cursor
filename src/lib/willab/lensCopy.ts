// Shared wording used by Strengths and Your Why.
export const LENS_COPY = {
  nothing: "I have nothing of yours to draft from yet. Let's do this another time.",
  draftLead: "Will's draft, from your words:",
  from: "From:",
  now: "Now:",
  shouldSay: "What should it say?",
  keepChange: "Keep the change",
  changedOn: (date: string) => `Noted. Changed on ${date}.`,
  accept: "Accept",
  edit: "Edit",
  next: "Next",
  skip: "Skip",
  back: "Back",
  close: "Close",
  field: "Say it or type it",
  changed: (date: string) => `changed ${date}`,
  earlier: "Earlier:",
} as const;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function dayLabel(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return year && month && day ? `${day} ${MONTHS[month - 1]}` : iso;
}
