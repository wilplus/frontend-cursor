export const PLAN_COPY = {
  pickDate: "Pick a date",
  recordAnswer: "Record your answer",
  yourDeadline: "Your deadline",
  startFirst: "Start your first recording",
  recordTake: (n: number) => `Record Take ${n}`,
  levelHere: (level: string) => `This week's level: ${level}. Here's where it shows:`,
} as const;

/** The five levels by their key, as the walk's moment names them (backend
 *  services/plan.py LEVELS; signed, N132, N134). */
export const LEVEL_NAMES: Readonly<Record<string, string>> = {
  say_once: "Say it once, and it lands",
  key_line: "Let your key line land",
  pauses: "Pauses that hold the room",
  voice_moves: "A voice that moves",
  make_it_yours: "Make it yours",
};

/** A served level key's name, or null for none or one the app doesn't know. */
export const levelNameOf = (key: string | null | undefined): string | null =>
  key && Object.prototype.hasOwnProperty.call(LEVEL_NAMES, key) ? LEVEL_NAMES[key] : null;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** "14 November". */
export function fmtDay(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "Sat 14 Nov". */
export function fmtShort(d: Date): string {
  return `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

export function monthTitle(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function weekdayName(d: Date): string {
  return WEEKDAYS[d.getDay()];
}

/** A calendar day as "YYYY-MM-DD", in local time. */
export function isoDay(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
