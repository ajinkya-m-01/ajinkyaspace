/** One place for every intro timing. All times in seconds unless the name ends in Ms. */
export const INTRO = {
  /** localStorage key + how long "already seen" is remembered. */
  storageKey: "portfolio:intro-seen-at",
  ttlMs: 24 * 60 * 60 * 1000,

  /** Smart finish: never earlier than minMs, never later than capMs. */
  minMs: 1100,
  capMs: 2500,
  /** The full name must stay completely visible at least this long (spec: 700 ms) before the wipe; +60 ms cushion for frame jitter. */
  nameHoldMs: 760,

  /** Number of animated name letters (AJINKYA + MHETRE). */
  nameLetters: 13,

  ease: [0.22, 1, 0.36, 1] as const,
  wipeEase: [0.76, 0, 0.24, 1] as const,
  /** Wipe duration is per device (see desktop/mobile); skipping uses the shorter one. */
  skipWipe: 0.4,

  mobileQuery: "(max-width: 767px)",

  desktop: {
    brackets: { at: 0, duration: 0.8 },
    glow: { at: 0, duration: 0.9 },
    line: { at: 0, duration: 0.55 },
    mono: { at: 0.12, duration: 0.5 },
    name: { at: 0.15, duration: 0.5, stagger: 0.026 },
    tagline: { at: 0.7, duration: 0.6, spreadPx: 4 },
    chrome: { at: 0.3, duration: 0.5 }, // progress + skip fade-in
    wipe: 0.6,
  },
  /** Lighter + shorter on phones: faster, smaller spread, same structure. */
  mobile: {
    brackets: { at: 0, duration: 0.6 },
    glow: { at: 0, duration: 0.6 },
    line: { at: 0, duration: 0.4 },
    mono: { at: 0.05, duration: 0.35 },
    name: { at: 0.05, duration: 0.42, stagger: 0.02 },
    tagline: { at: 0.4, duration: 0.45, spreadPx: 2.5 },
    chrome: { at: 0.15, duration: 0.4 },
    wipe: 0.5,
  },
} as const;

export type IntroTimings = typeof INTRO.desktop | typeof INTRO.mobile;

/** When the last name letter has landed (ms). */
export const nameDoneMs = (t: IntroTimings) =>
  (t.name.at + t.name.stagger * (INTRO.nameLetters - 1) + t.name.duration) * 1000;

/** Earliest moment the wipe may start: floor, or name fully visible for nameHoldMs. */
export const minFinishMs = (t: IntroTimings) => Math.max(INTRO.minMs, nameDoneMs(t) + INTRO.nameHoldMs);
