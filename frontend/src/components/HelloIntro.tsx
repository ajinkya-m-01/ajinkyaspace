import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stagger, useAnimate, useMotionValueEvent, motion } from "framer-motion";
import type { AnimationPlaybackControls, AnimationSequence } from "framer-motion";
import { SITE } from "@/lib/site";
import { usePreloadAssets } from "@/hooks/usePreloadAssets";
import { INTRO, minFinishMs } from "@/components/intro/introConfig";

interface HelloIntroProps {
  /** Wipe has started: the page can begin its entrance now. */
  onReveal: () => void;
  /** Overlay finished leaving: unmount it. */
  onDone: () => void;
}

const SAFE = {
  top: "max(16px, env(safe-area-inset-top))",
  right: "max(16px, env(safe-area-inset-right))",
  bottom: "max(16px, env(safe-area-inset-bottom))",
  left: "max(16px, env(safe-area-inset-left))",
} as const;

const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);
const SKIP_KEYS = new Set(["Enter", " ", "Spacebar", "Escape", "Esc"]);

/** Corner bracket, drawn with pathLength. `rotate` places it in each corner. */
const Bracket = ({ rotate, style }: { rotate: number; style: React.CSSProperties }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 40 40"
    className="absolute w-[clamp(28px,7vw,64px)] h-[clamp(28px,7vw,64px)] overflow-visible"
    style={{ ...style, transform: `rotate(${rotate}deg)` }}
  >
    <path
      data-bracket
      d="M1 39 V1 H39"
      fill="none"
      strokeWidth="1"
      vectorEffect="non-scaling-stroke"
      className="stroke-accent-lime"
      // Framer writes SVG opacity as an attribute, so hide with the attribute (an inline style would override it).
      opacity={0}
    />
  </svg>
);

const HelloIntro = ({ onReveal, onDone }: HelloIntroProps) => {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const counterRef = useRef<HTMLSpanElement>(null);
  const exiting = useRef(false);
  const timeline = useRef<AnimationPlaybackControls | null>(null);
  const [announce, setAnnounce] = useState("");

  const isMobile = useMemo(() => window.matchMedia(INTRO.mobileQuery).matches, []);
  const t = isMobile ? INTRO.mobile : INTRO.desktop;
  const { progress, ready } = usePreloadAssets({ minMs: minFinishMs(t), capMs: INTRO.capMs });

  useMotionValueEvent(progress, "change", (v) => {
    if (counterRef.current) counterRef.current.textContent = String(Math.round(v * 100));
  });

  /** Wipe the overlay up and hand over to the page. `fast` is used when the visitor skips. */
  const exit = useCallback(
    (fast = false) => {
      if (exiting.current || !scope.current) return;
      exiting.current = true;
      timeline.current?.stop();
      onReveal();
      const duration = fast ? INTRO.skipWipe : t.wipe;
      animate(
        [
          [scope.current, { y: ["0%", "-100%"] }, { duration, ease: INTRO.wipeEase, at: 0 }],
          ["[data-content]", { opacity: [1, 0] }, { duration: duration * 0.55, ease: "easeIn", at: 0 }],
        ],
      ).then(onDone, onDone);
    },
    [animate, onDone, onReveal, scope, t.wipe],
  );

  // ONE sequence for the whole entrance.
  useEffect(() => {
    setAnnounce("Loading portfolio");
    const ease = INTRO.ease;
    const tagline = SITE.role.split("");
    const mid = (tagline.length - 1) / 2;

    const sequence: AnimationSequence = [
      ["[data-glow]", { opacity: [0, 1] }, { duration: t.glow.duration, ease: "easeOut", at: t.glow.at }],
      ["[data-bracket]", { pathLength: [0, 1], opacity: [0, 0.3] }, { duration: t.brackets.duration, ease, at: t.brackets.at }],
      ["[data-line]", { scaleX: [0, 1], opacity: [0, 1] }, { duration: t.line.duration, ease, at: t.line.at }],
      ["[data-mono]", { opacity: [0, 1], y: [8, 0] }, { duration: t.mono.duration, ease, at: t.mono.at }],
      [
        "[data-letter]",
        { y: ["110%", "0%"] },
        { duration: t.name.duration, ease, at: t.name.at, delay: stagger(t.name.stagger) },
      ],
      // Tagline: letters start spread apart and settle to normal tracking (transform only).
      ...tagline.map((_, i): AnimationSequence[number] => [
        `[data-tag="${i}"]`,
        { opacity: [0, 1], x: [(i - mid) * t.tagline.spreadPx, 0] },
        { duration: t.tagline.duration, ease, at: t.tagline.at },
      ]),
      ["[data-chrome]", { opacity: [0, 1] }, { duration: t.chrome.duration, ease: "easeOut", at: t.chrome.at }],
    ];

    timeline.current = animate(sequence);
    return () => timeline.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Smart finish: wipe as soon as loading is complete (min/cap handled by the hook).
  useEffect(() => {
    if (ready) exit(false);
  }, [ready, exit]);

  // Skip: Enter / Space / Esc. Also stop the page behind from scrolling.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (SKIP_KEYS.has(e.key)) {
        e.preventDefault();
        exit(true);
      } else if (SCROLL_KEYS.has(e.key)) {
        e.preventDefault();
      }
    };
    const block = (e: Event) => e.preventDefault();
    const el = scope.current;
    window.addEventListener("keydown", onKey);
    el?.addEventListener("wheel", block, { passive: false });
    el?.addEventListener("touchmove", block, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      el?.removeEventListener("wheel", block);
      el?.removeEventListener("touchmove", block);
    };
  }, [exit, scope]);

  const words = [SITE.firstName, SITE.lastName].map((w) => w.toUpperCase());

  return (
    <div
      ref={scope}
      onClick={() => exit(true)}
      className="fixed inset-x-0 top-0 z-[200] h-screen h-svh h-dvh overflow-hidden bg-background text-foreground cursor-pointer select-none"
      style={{ touchAction: "none" }}
    >
      {/* Announced once to assistive tech; the visible UI below is decorative. */}
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>

      <div data-content className="absolute inset-0">
        {/* Cheap static radial glow: opacity-only animation, no blur filter. */}
        <div
          data-glow
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: 0,
            background:
              "radial-gradient(ellipse 60% 45% at 50% 50%, hsl(var(--accent-lime) / 0.10), transparent 70%)",
          }}
        />

        {/* Corner brackets (sized with clamp, offset by safe areas) */}
        <Bracket rotate={0} style={{ top: SAFE.top, left: SAFE.left }} />
        <Bracket rotate={90} style={{ top: SAFE.top, right: SAFE.right }} />
        <Bracket rotate={180} style={{ bottom: SAFE.bottom, right: SAFE.right }} />
        <Bracket rotate={270} style={{ bottom: SAFE.bottom, left: SAFE.left }} />

        {/* Centered identity block */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center"
          style={{ paddingLeft: "max(20px, env(safe-area-inset-left))", paddingRight: "max(20px, env(safe-area-inset-right))" }}
          aria-hidden="true"
        >
          <span
            data-mono
            className="mb-4 sm:mb-5 pl-[0.5em] text-xs sm:text-sm font-normal tracking-[0.5em] text-accent-lime"
            style={{ opacity: 0 }}
          >
            {SITE.initials}
          </span>

          <div
            data-line
            className="mb-5 sm:mb-7 h-px w-[min(60vw,420px)] bg-gradient-to-r from-transparent via-accent-lime to-transparent"
            style={{ opacity: 0, transform: "scaleX(0)" }}
          />

          {/* Name: each word is a clipped mask line, letters slide up from behind it. */}
          <div className="flex flex-col items-center sm:flex-row sm:gap-[0.4em] text-[clamp(2rem,11vw,3.25rem)] sm:text-[clamp(2.75rem,1.2rem_+_4vw,5rem)] font-light leading-[1.1] tracking-[0.04em]">
            {words.map((word) => (
              <span key={word} className="block overflow-hidden whitespace-nowrap py-[0.06em]">
                {word.split("").map((ch, i) => (
                  <span
                    key={i}
                    data-letter
                    className="inline-block"
                    style={{ transform: "translateY(110%)" }}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </div>

          <p className="mt-4 sm:mt-5 whitespace-nowrap text-[11px] sm:text-sm uppercase tracking-[0.22em] text-muted-foreground">
            {SITE.role.split("").map((ch, i) => (
              <span key={i} data-tag={i} className="inline-block" style={{ opacity: 0 }}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </p>
        </div>

        {/* Progress line + counter, tied to real loading steps */}
        <div
          data-chrome
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 w-[min(72vw,360px)]"
          style={{ opacity: 0, bottom: "calc(max(16px, env(safe-area-inset-bottom)) + 64px)" }}
        >
          <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.3em] text-muted-foreground tabular-nums">
            <span>Loading</span>
            <span>
              <span ref={counterRef}>0</span>
            </span>
          </div>
          <div className="h-px w-full bg-foreground/10">
            <motion.div className="h-px w-full origin-left bg-accent-lime" style={{ scaleX: progress }} />
          </div>
        </div>

        {/* Skip */}
        <button
          data-chrome
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            exit(true);
          }}
          className="absolute min-h-11 min-w-11 px-4 text-xs uppercase tracking-[0.25em] text-muted-foreground hover:text-foreground focus-visible:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-lime"
          style={{ opacity: 0, right: SAFE.right, bottom: SAFE.bottom }}
        >
          Skip
        </button>
      </div>

      {/* Leading edge of the wipe */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-accent-lime/70" />
    </div>
  );
};

export default HelloIntro;
