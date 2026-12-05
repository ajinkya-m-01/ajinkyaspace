import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Skill } from "@/data/techStack";
import { chipVariants, EASE, POP_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

type TooltipAlign = "left" | "center" | "right";

/** Logos rest as a slightly desaturated, greyish tint of their brand colour. */
const restColor = (brand: string) => `color-mix(in srgb, ${brand} 38%, #8d8d8d)`;

const tooltipPlacement: Record<TooltipAlign, { box: string; arrow: string }> = {
  left: { box: "left-0", arrow: "left-5" },
  center: { box: "left-1/2", arrow: "left-1/2 -ml-1" },
  right: { box: "right-0", arrow: "right-5" },
};

interface SkillChipProps {
  skill: Skill;
  canHover: boolean;
  large?: boolean;
}

const SkillChip = ({ skill, canHover, large = false }: SkillChipProps) => {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false); // tap-to-reveal on touch devices
  const [align, setAlign] = useState<TooltipAlign>("center");
  const wrapRef = useRef<HTMLLIElement>(null);

  const active = hovered || focused || pinned;
  const { icon } = skill;

  /** Pick a tooltip alignment that keeps it inside the viewport. */
  const measure = () => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centre = rect.left + rect.width / 2;
    const half = 124;
    setAlign(centre - half < 12 ? "left" : centre + half > window.innerWidth - 12 ? "right" : "center");
  };

  // Touch: dismiss a pinned chip on outside tap or after a short delay.
  useEffect(() => {
    if (!pinned) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setPinned(false);
    };
    const timer = window.setTimeout(() => setPinned(false), 3500);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.clearTimeout(timer);
    };
  }, [pinned]);

  const onPointerEnter = (e: ReactPointerEvent) => {
    if (!canHover || e.pointerType === "touch") return;
    measure();
    setHovered(true);
  };

  const iconSize = large ? "h-10 w-10" : "h-8 w-8";

  return (
    <motion.li
      ref={wrapRef}
      layout
      variants={chipVariants}
      className={cn("relative", active ? "z-30" : "z-0")}
    >
      <motion.button
        type="button"
        data-active={active}
        animate={active ? { y: -4, scale: 1.05 } : { y: 0, scale: 1 }}
        whileTap={{ scale: 0.96 }}
        transition={POP_SPRING}
        onPointerEnter={onPointerEnter}
        onPointerLeave={() => setHovered(false)}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) {
            measure();
            setFocused(true);
          }
        }}
        onBlur={() => {
          setFocused(false);
          setPinned(false);
        }}
        onClick={() => {
          if (canHover) return;
          measure();
          setPinned((p) => !p);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setHovered(false);
            setFocused(false);
            setPinned(false);
          }
        }}
        className={cn(
          "relative flex items-center gap-2.5 rounded-xl border border-foreground/10 bg-foreground/[0.04] pr-3.5 text-left leading-tight text-foreground/75",
          "outline-none transition-colors duration-300",
          "focus-visible:ring-2 focus-visible:ring-accent-lime/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "data-[active=true]:bg-foreground/[0.08] data-[active=true]:text-foreground",
          large ? "p-2 text-base" : "p-1.5 text-sm",
        )}
      >
        {/* Lime border glow + soft shadow: opacity-only layer (compositor friendly) */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 rounded-xl border border-accent-lime/60 opacity-0 transition-opacity duration-300",
            "shadow-[0_12px_28px_-10px_hsl(var(--accent-lime)/0.5),0_0_20px_-4px_hsl(var(--accent-lime)/0.3)]",
            active && "opacity-100",
          )}
        />

        {/* Icon in a small rounded square; pops + rotates with a spring */}
        <motion.span
          aria-hidden
          animate={active ? { scale: 1.14, rotate: -8 } : { scale: 1, rotate: 0 }}
          transition={POP_SPRING}
          className={cn(
            "relative grid shrink-0 place-items-center rounded-lg border border-foreground/10 bg-foreground/[0.06] transition-colors duration-300",
            active && "border-accent-lime/30 bg-accent-lime/10",
            iconSize,
          )}
        >
          {icon.kind === "brand" ? (
            <icon.Icon
              className={cn("transition-colors duration-300", large ? "h-6 w-6" : "h-[18px] w-[18px]")}
              style={{ color: active ? icon.color : restColor(icon.color) }}
            />
          ) : (
            <icon.Icon
              strokeWidth={1.75}
              className={cn("text-accent-lime", large ? "h-6 w-6" : "h-[18px] w-[18px]")}
            />
          )}
        </motion.span>

        <span className="min-w-0">{skill.name}</span>
        <span className="sr-only">. {skill.description}</span>
      </motion.button>

      <AnimatePresence>
        {active && (
          <motion.span
            aria-hidden
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE }}
            style={{ x: align === "center" ? "-50%" : 0 }}
            className={cn(
              "pointer-events-none absolute bottom-full mb-3 w-max max-w-[15rem] rounded-lg border border-accent-lime/30 bg-popover px-3 py-1.5 text-xs leading-snug text-foreground/90 shadow-xl",
              tooltipPlacement[align].box,
            )}
          >
            {skill.description}
            <span
              className={cn(
                "absolute -bottom-1 h-2 w-2 rotate-45 border-b border-r border-accent-lime/30 bg-popover",
                tooltipPlacement[align].arrow,
              )}
            />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.li>
  );
};

export default SkillChip;
