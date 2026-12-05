import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import WordReveal from "./WordReveal";
import { experiences } from "@/data/experience";
import { EASE } from "@/lib/motion";

// Vertical centre of the timeline dot relative to the top of its item (top-2 + half of h-4).
const DOT_CENTER_PX = 16;

const ExperienceTimeline = () => {
  const reduceMotion = useReducedMotion();
  const timelineRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  // Number of items revealed so far. Only ever goes up, so every item animates once.
  const [revealed, setRevealed] = useState(0);
  const thresholds = useRef<number[]>([]);

  // The line tip tracks a point ~70% down the viewport as the timeline scrolls past.
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 75%", "end 65%"],
  });
  const pathLength = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 28,
    restDelta: 0.0005,
  });

  const syncRevealed = useCallback(
    (progress: number) => {
      const count = thresholds.current.filter((t) => progress >= t).length;
      setRevealed((prev) => (count > prev ? count : prev));
    },
    []
  );

  // Measure where each dot sits along the line, so items appear as the line reaches them.
  const measure = useCallback(() => {
    const container = timelineRef.current;
    if (!container) return;
    const { top, height } = container.getBoundingClientRect();
    if (!height) return;
    thresholds.current = itemRefs.current.map((el) =>
      el ? (el.getBoundingClientRect().top - top + DOT_CENTER_PX) / height : 1
    );
    syncRevealed(pathLength.get());
  }, [pathLength, syncRevealed]);

  useLayoutEffect(() => {
    measure();
    const container = timelineRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    if (reduceMotion) setRevealed(experiences.length);
  }, [reduceMotion]);

  useMotionValueEvent(pathLength, "change", syncRevealed);

  return (
    <section className="relative py-20 md:py-32 section-padding overflow-hidden bg-background">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16 md:mb-24">
          <motion.p
            className="text-editorial-xs text-accent-lime mb-4"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            viewport={{ once: true }}>
            EXPERIENCE
          </motion.p>
          <WordReveal
            text="Where I've Worked"
            className="text-3xl md:text-5xl lg:text-6xl font-light tracking-tight"
          />
        </div>

        {/* Timeline with curved SVG */}
        <div ref={timelineRef} className="relative">
          {/* Curved SVG path, drawn as the page scrolls */}
          <svg
            className="absolute left-1/2 top-0 hidden h-full w-32 -translate-x-1/2 md:block"
            viewBox="0 0 100 800"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <motion.path
              d="M50 0
                 C 50 100, 80 150, 50 200
                 C 20 250, 50 300, 50 400
                 C 50 500, 20 550, 50 600
                 C 80 650, 50 700, 50 800"
              stroke="hsl(68 91% 58%)"
              strokeWidth="20"
              strokeLinecap="round"
              fill="none"
              style={{ pathLength: reduceMotion ? 1 : pathLength }}
            />
          </svg>

          {/* Mobile: straight line on the left */}
          <div aria-hidden="true" className="absolute left-[7px] top-0 h-full w-0.5 bg-foreground/10 md:hidden">
            <motion.div className="h-full w-full origin-top bg-accent-lime" style={{ scaleY: reduceMotion ? 1 : pathLength }} />
          </div>

          {/* Experience items */}
          <ol className="relative space-y-12 md:space-y-24 pl-9 md:pl-0 list-none">
            {experiences.map((exp, index) => {
              const isVisible = reduceMotion || index < revealed;
              return (
                <li
                  key={exp.company}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  className={`relative md:w-1/2 ${index % 2 === 0 ? "md:ml-auto md:pl-16" : "md:mr-auto md:pr-16 md:text-right"}`}
                >
                  {/* Dot on timeline */}
                  <motion.div
                    className={`absolute top-2 w-4 h-4 rounded-full bg-foreground ${index % 2 === 0 ? "md:-left-8 -left-9" : "md:left-auto md:-right-8 -left-9"}`}
                    initial={false}
                    animate={{ scale: isVisible ? 1 : 0, opacity: isVisible ? 1 : 0 }}
                    transition={{ duration: 0.5, ease: EASE }}
                  />

                  <motion.div
                    initial={false}
                    animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 28 }}
                    transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
                  >
                    <p className="text-editorial-xs text-muted-foreground mb-2">
                      {exp.period}
                    </p>
                    <h3 className="text-xl md:text-2xl lg:text-3xl font-light mb-2 text-accent-lime">
                      {exp.role}
                    </h3>
                    <p className="text-lg md:text-xl text-foreground/80 mb-4">
                      {exp.company}
                    </p>
                    <p className="text-editorial-sm text-muted-foreground">
                      {exp.description}
                    </p>
                  </motion.div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default ExperienceTimeline;
