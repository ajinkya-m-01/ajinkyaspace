import { forwardRef, useImperativeHandle, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue } from "framer-motion";
import type { Category, Skill } from "@/data/techStack";
import { cardVariants, chipListVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";
import SkillChip from "./SkillChip";

const SPOTLIGHT = 480; // px, diameter of the cursor-following glow

interface CategoryCardProps {
  category: Category;
  skills: Skill[];
  index: number;
  /** Spans both columns on desktop. */
  wide: boolean;
  revealed: boolean;
  canHover: boolean;
}

const CategoryCard = forwardRef<HTMLElement, CategoryCardProps>(({ category, skills, index, wide, revealed, canHover }, forwardedRef) => {
  const ref = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current as HTMLElement);
  const x = useMotionValue(-SPOTLIGHT);
  const y = useMotionValue(-SPOTLIGHT);
  const featured = !!category.featured;
  const Icon = category.icon;

  // Spotlight is a fixed-size gradient moved with transforms only (no repaint of the card).
  const onPointerMove = (e: ReactPointerEvent) => {
    if (!canHover || e.pointerType === "touch" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set(e.clientX - rect.left - SPOTLIGHT / 2);
    y.set(e.clientY - rect.top - SPOTLIGHT / 2);
  };

  return (
    <motion.article
      ref={ref}
      layout
      variants={cardVariants}
      custom={index}
      initial="hidden"
      animate={revealed ? "visible" : "hidden"}
      exit="exit"
      whileHover={canHover ? { y: -2 } : undefined}
      transition={{ layout: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }}
      onPointerEnter={onPointerMove}
      onPointerMove={onPointerMove}
      style={{ borderRadius: 16 }}
      aria-labelledby={`tech-card-${category.id}`}
      className={cn(
        "group/card relative flex h-full flex-col border border-foreground/10",
        "bg-gradient-to-b from-foreground/[0.05] to-foreground/[0.015]",
        "shadow-[inset_0_1px_0_0_hsl(var(--foreground)/0.06)] transition-colors duration-300",
        "hover:border-accent-lime/40 focus-within:border-accent-lime/40",
        // lift the whole card above its neighbours while a chip tooltip is open
        "has-[[data-active=true]]:z-20",
        featured ? "p-6 md:p-9" : "p-6 md:p-7",
        wide && "lg:col-span-2",
      )}
    >
      {/* Spotlight: clipped to the card, never to chip tooltips */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        <motion.div
          style={{
            x,
            y,
            width: SPOTLIGHT,
            height: SPOTLIGHT,
            background:
              "radial-gradient(circle at center, hsl(var(--accent-lime) / 0.13), transparent 62%)",
          }}
          className="absolute left-0 top-0 opacity-0 transition-opacity duration-500 will-change-transform [@media(hover:hover)]:group-hover/card:opacity-100"
        />
      </div>

      {/* Header */}
      <motion.div layout="position" className="relative mb-6 flex items-center gap-4">
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 4 + index * 0.35, repeat: Infinity, ease: "easeInOut", delay: index * 0.3 }}
          className={cn(
            "grid shrink-0 place-items-center rounded-xl border border-accent-lime/30 bg-accent-lime/10 text-accent-lime",
            "shadow-[0_0_28px_-8px_hsl(var(--accent-lime)/0.55)]",
            featured ? "h-14 w-14" : "h-12 w-12",
          )}
        >
          <Icon aria-hidden strokeWidth={1.75} className={featured ? "h-7 w-7" : "h-6 w-6"} />
        </motion.div>
        <div className="min-w-0">
          <h3
            id={`tech-card-${category.id}`}
            className={cn("font-medium leading-tight text-foreground", featured ? "text-xl md:text-2xl" : "text-lg md:text-xl")}
          >
            {category.title}
          </h3>
          <p className="mt-1 text-xs tracking-wide text-foreground/50">
            {String(skills.length).padStart(2, "0")} skills
          </p>
        </div>
      </motion.div>

      {/* Chips */}
      <motion.ul
        role="list"
        layout="position"
        variants={chipListVariants}
        className={cn("relative flex flex-wrap content-start", featured ? "gap-3" : "gap-2.5")}
      >
        {skills.map((skill) => (
          <SkillChip key={skill.name} skill={skill} canHover={canHover} large={featured} />
        ))}
      </motion.ul>
    </motion.article>
  );
});
CategoryCard.displayName = "CategoryCard";

export default CategoryCard;
