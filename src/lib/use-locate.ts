"use client";

import { useState } from "react";
import { describeAccuracy, getCurrentPosition, reverseGeocode } from "@/lib/geo";

export type Located = { line: string; lat: number; lng: number; accuracy: number; approximate: boolean; named: boolean };
export type LocatePhase = "idle" | "finding" | "naming" | "error";

/** Above this, the fix is probably from Wi-Fi or the network, not GPS. */
const APPROX_METRES = 300;

/**
 * "Use my current location": ask the browser, then turn the coordinates into
 * a street name. Always returns a usable location once the browser answers,
 * even if the street lookup fails.
 */
export function useLocate() {
  const [phase, setPhase] = useState<LocatePhase>("idle");
  const [error, setError] = useState<string | null>(null);

  async function locate(): Promise<Located | null> {
    setPhase("finding");
    setError(null);
    const r = await getCurrentPosition();
    if (!r.ok) {
      setPhase("error");
      setError(r.reason);
      return null;
    }
    setPhase("naming");
    const place = await reverseGeocode(r.lat, r.lng);
    setPhase("idle");
    return {
      line: place?.line ?? `Near ${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}`,
      lat: r.lat,
      lng: r.lng,
      accuracy: r.accuracy,
      approximate: r.accuracy > APPROX_METRES,
      named: Boolean(place),
    };
  }

  const status = phase === "finding" ? "Finding you…" : phase === "naming" ? "Getting your street…" : null;
  return { locate, phase, error, status, busy: phase === "finding" || phase === "naming", clearError: () => setError(null) };
}

export function accuracyNote(l: Located): string | null {
  if (!l.named) return "We couldn't get the street name. Add your street or a landmark so the rider can find you.";
  if (l.approximate) return `Your device gave an approximate spot (${describeAccuracy(l.accuracy)}). Check the street and add a landmark.`;
  return null;
}
