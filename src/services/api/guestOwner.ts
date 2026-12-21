import { getAuthToken } from "@/lib/api/auth-client";

export const GUEST_OWNER_HEADER = "X-Willab-Guest-Owner";
const GUEST_OWNER_KEY = "willab_guest_owner:v1";
const MINTED_ONLY_KEY = "willab_guest_owner_minted_only:v1";

let storageWritable = true;
let memoryToken: string | null = null;
let memoryMintedOnly = false;

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    storageWritable = true;
  } catch {
    storageWritable = false;
  }
}

function storageRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {}
}

export function readGuestOwnerToken(): string | null {
  return storageWritable ? storageGet(GUEST_OWNER_KEY) : memoryToken;
}

function writeGuestOwnerToken(token: string): void {
  memoryToken = token;
  storageSet(GUEST_OWNER_KEY, token);
}

function clearGuestOwnerToken(): void {
  memoryToken = null;
  memoryMintedOnly = false;
  storageRemove(GUEST_OWNER_KEY);
  storageRemove(MINTED_ONLY_KEY);
}

function setMintedOnly(): void {
  memoryMintedOnly = true;
  storageSet(MINTED_ONLY_KEY, "1");
}

export async function markGuestOwnerUsed(): Promise<void> {
  if (await getAuthToken()) return;
  memoryMintedOnly = false;
  storageRemove(MINTED_ONLY_KEY);
}

export function __resetGuestOwnerMemoryForTests(): void {
  storageWritable = true;
  memoryToken = null;
  memoryMintedOnly = false;
}

export function forgetRefusedGuestOwnerToken(): boolean {
  if (!readGuestOwnerToken()) return false;
  clearGuestOwnerToken();
  return true;
}

let mintInFlight: Promise<string | null> | null = null;

export async function ensureGuestOwnerToken(): Promise<string | null> {
  const stored = readGuestOwnerToken();
  if (stored) return stored;
  if (await getAuthToken()) return null;
  if (!mintInFlight) {
    mintInFlight = mintGuestOwnerToken().finally(() => {
      mintInFlight = null;
    });
  }
  return mintInFlight;
}

async function mintGuestOwnerToken(): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch("/api/v2/processing-authorization/principal", {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    });
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    const token = typeof body?.guest_owner_token === "string" ? body.guest_owner_token : null;
    const already = readGuestOwnerToken();
    if (already) return already;
    if (token) {
      writeGuestOwnerToken(token);
      setMintedOnly();
    }
    return token;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function guestOwnerHeaders(): Record<string, string> {
  const token = readGuestOwnerToken();
  return token ? { [GUEST_OWNER_HEADER]: token } : {};
}
