import { useEffect, useState } from "react";
import { useMotionValue } from "framer-motion";
import { decodeHeroImage, loadFonts } from "@/lib/heroImage";

interface Options {
  /** Earliest the progress may reach 100%. */
  minMs: number;
  /** Hard stop: progress jumps to 100% even if assets are still loading. */
  capMs: number;
}

/** Share of the bar each real loading step is worth. */
const WEIGHTS = { start: 0.1, fonts: 0.35, image: 0.55 };
/** The eased value trails its target; look this far ahead so the finish lands on minMs, not after it. */
const LEAD_MS = 150;

/**
 * Tracks the real loading steps (fonts, hero image decode) and exposes a 0→1 MotionValue.
 * Progress can only advance as fast as the clock (minMs) AND the real steps allow,
 * and is forced to 1 at capMs, so the intro is never shorter than minMs or longer than capMs.
 */
export function usePreloadAssets({ minMs, capMs }: Options) {
  const progress = useMotionValue(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const done = { fonts: false, image: false };
    loadFonts().finally(() => (done.fonts = true));
    decodeHeroImage().finally(() => (done.image = true));

    // The clock starts on the first painted frame, the same moment Framer starts the timeline,
    // so a stalled first frame (Home mounting underneath) can't make the clock run ahead of the animation.
    let t0 = -1;
    let last = 0;
    let shown = 0;
    let raf = 0;

    const tick = (now: number) => {
      if (t0 < 0) t0 = last = now;
      const elapsed = now - t0;
      const real = WEIGHTS.start + (done.fonts ? WEIGHTS.fonts : 0) + (done.image ? WEIGHTS.image : 0);
      const target = elapsed >= capMs ? 1 : Math.min(real, (elapsed + LEAD_MS) / minMs);
      // Frame-rate independent easing toward the target.
      shown += (target - shown) * (1 - Math.exp(-(now - last) / 60));
      last = now;
      if (target >= 0.999 && shown > 0.97) {
        progress.set(1);
        setReady(true);
        return;
      }
      progress.set(shown);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [minMs, capMs, progress]);

  return { progress, ready };
}
