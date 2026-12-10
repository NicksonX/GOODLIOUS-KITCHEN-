"use client";

import { AnimatePresence, motion } from "motion/react";
import { Ban, Bike, Building2, Clock, House, LoaderCircle, LocateFixed, MapPin, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { lastProvider, resolvePlace, searchPlaces, searchPlacesNow, type Place } from "@/lib/geo";
import { formatNaira } from "@/lib/money";
import { deliveryQuote } from "@/lib/pricing";
import { accuracyNote, useLocate } from "@/lib/use-locate";
import { useLocation, type SavedLocation } from "@/lib/client-store";
import { cn } from "@/lib/utils";
import { useApp } from "./providers";

/**
 * Address field with live suggestions and a one-tap "use my location".
 * Calls onPick with a full address and coordinates.
 */
export function AddressInput({
  value,
  onPick,
  placeholder = "Search street, estate or landmark",
  autoFocus,
  invalid,
  showSaved = true,
  checkDelivery = false,
  id,
}: {
  value: SavedLocation | null;
  onPick: (loc: SavedLocation) => void;
  placeholder?: string;
  autoFocus?: boolean;
  invalid?: boolean;
  showSaved?: boolean;
  /** Show whether we deliver to the picked address. */
  checkDelivery?: boolean;
  id?: string;
}) {
  const { viewer } = useApp();
  const { recent } = useLocation();
  const [q, setQ] = useState(value?.line ?? "");
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { locate, busy: locating, status: locateStatus, error: gpsError } = useLocate();
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [searched, setSearched] = useState(false);
  const [resolving, setResolving] = useState(false);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const blurTimer = useRef<number | null>(null);
  const [picked, setPicked] = useState(value?.line ?? "");

  useEffect(() => {
    // Too short, or just picked: nothing to look up (the list is hidden in both cases).
    if (q.trim().length < 3 || q === picked) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setBusy(true);
      setError(null);
      try {
        const r = await searchPlaces(q, value?.lat != null && value.lng != null ? { lat: value.lat, lng: value.lng } : null, ctrl.signal);
        setResults(r);
        setOpen(true);
        setActive(-1);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    }, 280);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [q, picked, value?.lat, value?.lng]);

  async function choose(p: Place) {
    setResolving(true);
    setError(null);
    let full = p;
    try {
      full = await resolvePlace(p);
    } catch {
      // Keep the text; the fee shows once we know where it is.
    } finally {
      setResolving(false);
    }
    if (full.lat == null) {
      setError("We couldn't pin that address. Try another suggestion or use your current location.");
      return;
    }
    setPicked(full.line);
    setQ(full.line);
    setOpen(false);
    setResults([]);
    onPick({ line: full.line, lat: full.lat, lng: full.lng, source: "search" });
  }

  async function useGps() {
    setError(null);
    setNote(null);
    const l = await locate();
    if (!l) return;
    setPicked(l.line);
    setQ(l.line);
    setNote(accuracyNote(l));
    onPick({ line: l.line, lat: l.lat, lng: l.lng, source: "gps" });
  }

  async function searchNow() {
    if (q.trim().length < 3) return;
    setBusy(true);
    setError(null);
    try {
      const r = await searchPlacesNow(q, value?.lat != null && value.lng != null ? { lat: value.lat, lng: value.lng } : null);
      setResults(r);
      setSearched(true);
      setOpen(true);
      setActive(-1);
      if (!r.length) setError("No matches. Try a street name, estate or landmark, or use your current location.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && (active < 0 || !open || !results.length)) {
      e.preventDefault();
      searchNow();
      return;
    }
    if (!open || !results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") setOpen(false);
  }

  const saved = [
    ...(viewer?.addresses ?? []).map((a) => ({ ...a, icon: a.label.toLowerCase() === "work" ? Building2 : House })),
    ...recent.filter((r) => r.lat != null && !(viewer?.addresses ?? []).some((a) => a.line === r.line)).map((r, i) => ({ id: `r${i}`, label: "Recent", line: r.line, landmark: r.landmark, lat: r.lat, lng: r.lng, icon: Clock })),
  ].slice(0, 4);

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={useGps}
        disabled={locating}
        className="group flex w-full items-center gap-3 rounded-2xl bg-green px-4 py-3.5 text-left text-cream transition hover:bg-green-600 active:scale-[0.99]"
      >
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/12">
          {locating ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5 transition group-hover:scale-110" />}
          {!locating && <span className="absolute inset-0 animate-[pulse-ring_1.8s_ease-out_infinite] rounded-full" style={{ boxShadow: "0 0 0 0 rgb(242 181 58 / .5)" }} />}
        </span>
        <span className="flex-1">
          <span className="block font-extrabold">{locateStatus ?? "Use my current location"}</span>
          <span className="block text-sm text-cream/75">Fills in your address automatically</span>
        </span>
      </button>

      <div className="relative">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input
            ref={inputRef}
            id={id}
            value={q}
            onChange={(e) => {
              const text = e.target.value;
              setQ(text);
              setSearched(false);
              setOpen(true);
              // Keep what they typed, but drop the old coordinates: an edited
              // address is not the one they picked until they pick again.
              onPick({ line: text, lat: null, lng: null, source: "typed" });
            }}
            onFocus={() => {
              // A pending close from the previous blur must not win over this
              // focus (it would shut the list we are about to reopen).
              if (blurTimer.current) {
                window.clearTimeout(blurTimer.current);
                blurTimer.current = null;
              }
              setOpen(true);
              // Recover the list if it was closed (or the result state was
              // lost) without making the customer retype the address.
              if (!results.length && q.trim().length >= 3 && q !== picked) {
                const near = value?.lat != null && value.lng != null ? { lat: value.lat, lng: value.lng } : null;
                void searchPlaces(q, near)
                  .then((r) => setResults(r))
                  .catch(() => {});
              }
            }}
            onBlur={() => {
              if (blurTimer.current) window.clearTimeout(blurTimer.current);
              blurTimer.current = window.setTimeout(() => setOpen(false), 150);
            }}
            onKeyDown={onKey}
            autoFocus={autoFocus}
            data-autofocus={autoFocus ? true : undefined}
            placeholder={placeholder}
            autoComplete="street-address"
            role="combobox"
            aria-expanded={open && results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-invalid={invalid || undefined}
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            className="field !pl-12 !pr-11"
          />
          {busy || resolving ? (
            <LoaderCircle className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted" />
          ) : q ? (
            <button
              type="button"
              aria-label="Clear address"
              onClick={() => {
                setQ("");
                setPicked("");
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-ink/5"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <AnimatePresence>
          {open && q.trim().length >= 3 && q !== picked && (results.length > 0 || !busy) && (
            <motion.ul
              id={listId}
              role="listbox"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-lift ring-1 ring-line"
            >
              {!searched && (
                <li>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={searchNow} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-cream">
                    <Search className="h-5 w-5 shrink-0 text-green" />
                    <span className="min-w-0 truncate">
                      Search for <strong>“{q.trim()}”</strong>
                    </span>
                  </button>
                </li>
              )}
              {results.length > 0 && (
                <li className="px-3 pb-0.5 pt-2 text-[0.7rem] font-bold uppercase tracking-wide text-muted">
                  Pick an address so we can work out the fee
                </li>
              )}
              {results.map((r, i) => (
                <li
                  key={r.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(r)}
                  className={cn("flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5", i === active ? "bg-cream-100" : "hover:bg-cream")}
                >
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-red" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{r.title}</span>
                    {r.subtitle && <span className="block truncate text-sm text-muted">{r.subtitle}</span>}
                  </span>
                </li>
              ))}
              <li className="px-3 pb-1 pt-2 text-[0.7rem] text-muted">{lastProvider === "google" ? "Powered by Google" : "Search by OpenStreetMap"}</li>
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {checkDelivery && value?.lat != null && value.lng != null && !error && !gpsError && <DeliveryVerdict lat={value.lat} lng={value.lng} />}

      {(error || gpsError) && (
        <p role="alert" className="rounded-xl bg-red-soft px-3 py-2 text-sm font-semibold text-red-700">
          {gpsError ?? error}
        </p>
      )}
      {!error && !gpsError && note && <p className="rounded-xl bg-gold/15 px-3 py-2 text-sm font-semibold text-ink">{note}</p>}

      {showSaved && saved.length > 0 && (
        <div className="space-y-1.5">
          {saved.map((a) => {
            const Icon = a.icon;
            const on = value?.line === a.line;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setPicked(a.line);
                  setQ(a.line);
                  onPick({ line: a.line, landmark: a.landmark, lat: a.lat, lng: a.lng, label: a.label, source: "saved" });
                }}
                className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition", on ? "bg-red-soft ring-2 ring-red" : "bg-white hover:bg-cream-100")}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream-100 text-ink">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold">{a.label}</span>
                  <span className="block truncate text-sm text-muted">{a.line}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** "We deliver here" or "We only deliver in Port Harcourt for now", right under the address. */
export function DeliveryVerdict({ lat, lng }: { lat: number; lng: number }) {
  const q = deliveryQuote({ lat, lng });
  if (!q) return null;
  return q.ok ? (
    <p className="flex items-center gap-2.5 rounded-xl bg-green-soft px-3 py-2.5 text-sm font-semibold text-green">
      <Bike className="h-5 w-5 shrink-0" />
      <span>
        We deliver here · <strong>{formatNaira(q.feeKobo)}</strong> delivery · about {q.etaMins} min
      </span>
    </p>
  ) : (
    <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-soft px-3 py-2.5 text-sm font-semibold text-red-700">
      <Ban className="mt-0.5 h-5 w-5 shrink-0" />
      <span>{q.reason}</span>
    </p>
  );
}
