import { useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView } from "framer-motion";
import { categories, skills, softSkills, techStackContent } from "@/data/techStack";
import type { CategoryId } from "@/data/techStack";
import { useCanHover } from "@/hooks/use-can-hover";
import { chipListVariants, chipVariants, revealGroup, revealItem } from "@/lib/motion";
import CategoryCard from "./tech-stack/CategoryCard";
import FilterTabs from "./tech-stack/FilterTabs";
import type { FilterTab } from "./tech-stack/FilterTabs";

type Filter = "all" | CategoryId;

const tabs: FilterTab<Filter>[] = [
  { id: "all", label: "All" },
  ...categories.map((c) => ({ id: c.id, label: c.tabLabel })),
];

const TechStack = () => {
  const [filter, setFilter] = useState<Filter>("all");
  const canHover = useCanHover();

  const gridRef = useRef<HTMLDivElement>(null);
  const revealed = useInView(gridRef, { once: true, amount: 0.08 });

  const skillsByCategory = useMemo(
    () =>
      Object.fromEntries(categories.map((c) => [c.id, skills.filter((s) => s.category === c.id)])) as Record<
        CategoryId,
        typeof skills
      >,
    [],
  );

  const visible = filter === "all" ? categories : categories.filter((c) => c.id === filter);
  const visibleCount = visible.reduce((n, c) => n + skillsByCategory[c.id].length, 0);

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="tech-stack"
        aria-labelledby="tech-stack-title"
        className="relative bg-background px-5 py-20 md:px-12 md:py-32 lg:px-20 xl:px-32"
      >
        {/* Ambient lime glow (static, clipped to the section) */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-40 top-10 h-[34rem] w-[34rem] rounded-full bg-accent-lime/[0.05] blur-[120px]" />
          <div className="absolute -left-40 bottom-0 h-[26rem] w-[26rem] rounded-full bg-accent-lime/[0.035] blur-[120px]" />
        </div>

        <div className="relative mx-auto w-full max-w-screen-2xl">
          {/* Header */}
          <motion.div
            variants={revealGroup(0.12)}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.4 }}
            className="mb-12 md:mb-16"
          >
            <motion.p
              variants={revealItem}
              className="mb-4 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-accent-lime md:text-sm"
            >
              <span aria-hidden className="h-px w-8 bg-accent-lime" />
              {techStackContent.label}
            </motion.p>
            <motion.h2
              id="tech-stack-title"
              variants={revealItem}
              className="mb-6 text-4xl font-light tracking-tight text-foreground md:text-5xl lg:text-6xl"
            >
              {techStackContent.title}
            </motion.h2>
            <motion.p variants={revealItem} className="max-w-2xl text-base text-foreground/70 md:text-lg">
              {techStackContent.subtitle}
            </motion.p>
          </motion.div>

          {/* Filter */}
          <motion.div
            variants={revealItem}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.8 }}
            className="mb-8 md:mb-10"
          >
            <FilterTabs<Filter> tabs={tabs} value={filter} onChange={setFilter} magnetic={canHover} />
          </motion.div>
          <p className="sr-only" aria-live="polite">
            Showing {visibleCount} skills{filter === "all" ? "" : ` in ${visible[0]?.title}`}.
          </p>

          {/* Cards: 2 columns on desktop (Development spans both), 1 on mobile */}
          <div ref={gridRef} className="relative grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
            <AnimatePresence mode="popLayout">
              {visible.map((category, i) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  skills={skillsByCategory[category.id]}
                  index={i}
                  wide={visible.length === 1 || (filter === "all" && !!category.featured)}
                  revealed={revealed}
                  canHover={canHover}
                />
              ))}
            </AnimatePresence>
          </div>

          {/* Soft skills */}
          <div className="mt-12 flex flex-col gap-4 md:mt-16 md:flex-row md:items-center md:gap-8">
            <p className="shrink-0 text-xs uppercase tracking-[0.2em] text-foreground/50">
              {techStackContent.softSkillsLabel}
            </p>
            <motion.ul
              role="list"
              variants={chipListVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.8 }}
              className="flex flex-wrap gap-2"
            >
              {softSkills.map((label) => (
                <motion.li
                  key={label}
                  variants={chipVariants}
                  className="rounded-full border border-foreground/10 bg-foreground/[0.03] px-3.5 py-1.5 text-xs text-foreground/70 transition-colors duration-300 [@media(hover:hover)]:hover:border-accent-lime/50 [@media(hover:hover)]:hover:text-foreground md:text-sm"
                >
                  {label}
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default TechStack;
