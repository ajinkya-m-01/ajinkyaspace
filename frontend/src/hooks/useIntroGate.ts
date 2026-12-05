import { useCallback, useEffect, useRef, useState } from "react";
import { INTRO } from "@/components/intro/introConfig";

export type IntroPhase = "playing" | "revealing" | "done";

const BOT_UA =
  /bot|crawl|spider|slurp|mediapartners|bingpreview|facebookexternalhit|embedly|whatsapp|telegram|linkedin|pinterest|lighthouse|pagespeed|gtmetrix|pingdom|headless|prerender|screenshot|phantom/i;

/** In-memory fallback so storage-less browsers still see the intro only once per page load. */
let playedThisLoad = false;

const isBot = () =>
  typeof navigator !== "undefined" && (navigator.webdriver === true || BOT_UA.test(navigator.userAgent || ""));

const prefersReducedMotion = () => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};

const readSeenRecently = () => {
  try {
    const ts = Number(window.localStorage.getItem(INTRO.storageKey));
    const age = Date.now() - ts;
    return Number.isFinite(ts) && ts > 0 && age >= 0 && age < INTRO.ttlMs;
  } catch {
    return false; // storage blocked (in-app browsers, strict privacy modes)
  }
};

const markSeen = () => {
  playedThisLoad = true;
  try {
    window.localStorage.setItem(INTRO.storageKey, String(Date.now()));
  } catch {
    /* ignore: the in-memory flag above still prevents a replay this load */
  }
};

/** `?intro=1` forces the intro (testing/preview); `?intro=0` disables it. */
const queryOverride = (): boolean | null => {
  try {
    const v = new URLSearchParams(window.location.search).get("intro");
    return v === "1" ? true : v === "0" ? false : null;
  } catch {
    return null;
  }
};

const shouldPlayIntro = () => {
  if (typeof window === "undefined") return false;
  const forced = queryOverride();
  if (forced !== null) return forced;
  if (isBot() || prefersReducedMotion()) return false;
  return !playedThisLoad && !readSeenRecently();
};

/**
 * Decides whether the intro plays and tracks its lifecycle:
 *  playing   → overlay covers the page (page is inert + not scrollable)
 *  revealing → overlay is wiping away, page entrance has started
 *  done      → overlay unmounted, focus moved to main content
 */
export function useIntroGate() {
  const [phase, setPhase] = useState<IntroPhase>(() => (shouldPlayIntro() ? "playing" : "done"));
  const contentRef = useRef<HTMLDivElement>(null);
  const played = useRef(phase === "playing");

  const reveal = useCallback(() => {
    markSeen();
    setPhase((p) => (p === "playing" ? "revealing" : p));
  }, []);
  const finish = useCallback(() => setPhase("done"), []);

  // Keep keyboard + screen-reader users out of the page while the overlay covers it.
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    if (phase === "playing") el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }, [phase]);

  // Hand focus to the page when the intro ends.
  useEffect(() => {
    if (phase !== "done" || !played.current) return;
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [phase]);

  return { phase, reveal, finish, contentRef };
}
