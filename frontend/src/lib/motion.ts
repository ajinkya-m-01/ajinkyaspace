import type { Variants } from "framer-motion";

/** Shared easing: a smooth, slightly springy ease-out. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Parent that reveals once and staggers any child using `revealItem`. */
export const revealGroup = (stagger = 0.09, delayChildren = 0.05): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger, delayChildren } },
});

/** Fade + slight upward slide. Opacity/transform only, so no layout shift. */
export const revealItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

/** Spring used for chip lift + icon pop (stiffness 300, damping 18). */
export const POP_SPRING = { type: "spring", stiffness: 300, damping: 18 } as const;

/** Category card: fades/slides in, staggered by its position (`custom` = index). */
export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: EASE,
      delay: i * 0.1,
      // chips start shortly after their card begins to appear
      delayChildren: i * 0.1 + 0.2,
    },
  }),
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.3, ease: EASE } },
};

/** List of chips: pops children in one by one, 0.03s apart. */
export const chipListVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.03 } },
};

export const chipVariants: Variants = {
  hidden: { opacity: 0, scale: 0.8, y: 10 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

/** Project card: staggered by `custom` (position), 0.05s apart. */
export const projectCardVariants: Variants = {
  hidden: { opacity: 0, y: 32, scale: 0.98 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.7, ease: EASE, delay: i * 0.05 },
  }),
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.35, ease: EASE } },
};
