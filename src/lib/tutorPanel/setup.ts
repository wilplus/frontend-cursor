const KEY = "willab:tutor-setup";

export function setupFinished(): boolean {
  try {
    return localStorage.getItem(KEY) === "done";
  } catch {
    return false;
  }
}

export function markSetupFinished(): void {
  try {
    localStorage.setItem(KEY, "done");
  } catch {
    /* the next open asks again */
  }
}

/** Where /admin sends someone who has not finished the four setup screens. */
export function unfinishedSetupPath(finished: boolean): string | null {
  if (finished) return null;
  return "/admin/setup/1";
}
