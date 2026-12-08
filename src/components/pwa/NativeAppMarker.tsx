"use client";

import { createContext, useEffect, type ReactNode } from "react";
import { isNativeApp } from "@/lib/auth/nativeSignIn";

export const AppRequest = createContext(false);

export function NativeAppProvider({ initial, children }: { initial: boolean; children: ReactNode }) {
  return <AppRequest.Provider value={initial}>{children}</AppRequest.Provider>;
}

/* Marks <html data-app="native"> inside the iPhone app (backend N267), so a
 * class can differ there with Tailwind's `app:` variant (tailwind.config.ts).
 * The root layout also sets this before first paint on older iPhone shells. */
export default function NativeAppMarker() {
  useEffect(() => {
    if (isNativeApp()) document.documentElement.dataset.app = "native";
  }, []);
  return null;
}
