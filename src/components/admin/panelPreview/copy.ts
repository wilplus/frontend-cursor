/** Draft words from the N830 sketch. The founder approves them in this
 *  preview before any of them reach production. */

export const TUTOR = "Anna Kowalska";

export const MAIN_TABS = [
  ["home", "Home"],
  ["students", "Students"],
  ["calls", "Calls"],
  ["prices", "Prices"],
  ["settings", "Settings"],
] as const;

export const FOUNDER_TABS = [
  ["rings", "Rings"],
  ["deletions", "Project deletions"],
] as const;

export type PanelView =
  | (typeof MAIN_TABS)[number][0]
  | (typeof FOUNDER_TABS)[number][0]
  | "student"
  | "chat"
  | "pick"
  | "pay"
  | "seeyou";
