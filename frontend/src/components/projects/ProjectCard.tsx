import { forwardRef, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowUpRight, ImageOff, Smartphone, Sparkles } from "lucide-react";
import { imageSources, safeHttpUrl } from "@/lib/projects";
import type { Project } from "@/lib/projects";
import { EASE, projectCardVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

const MAX_TILT = 4; // degrees

interface ProjectCardProps {
  project: Project;
  /** Position used for the 0.05s entrance stagger. */
  index: number;
  canHover: boolean;
  /** Category chip is only useful when cards from several categories are mixed. */
  showCategory: boolean;
  featured?: boolean;
  onOpen: (project: Project) => void;
  /** Width / span classes supplied by the parent layout. */
  className?: string;
}

const ProjectCard = forwardRef<HTMLLIElement, ProjectCardProps>(
  ({ project, index, canHover, showCategory, featured = false, onOpen, className }, ref) => {
    const reduceMotion = useReducedMotion();
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);
    const [overflow, setOverflow] = useState(0);

    const articleRef = useRef<HTMLElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const slideRef = useRef<HTMLDivElement>(null);
    const imgRef = useRef<HTMLImageElement>(null);

    const tiltX = useMotionValue(0);
    const tiltY = useMotionValue(0);
    const rotateX = useSpring(tiltX, { stiffness: 220, damping: 22, mass: 0.5 });
    const rotateY = useSpring(tiltY, { stiffness: 220, damping: 22, mass: 0.5 });

    const active = hovered || focused;
    const url = safeHttpUrl(project.url);
    const sources = imageSources(project.image, featured ? [800, 1200, 1600] : [480, 800, 1200]);

    // Images served from cache can finish before React attaches onLoad.
    useEffect(() => {
      if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setLoaded(true);
    }, []);

    // How far the screenshot can scroll inside its frame (measured on demand, so it stays correct on resize).
    useEffect(() => {
      if (!active || !frameRef.current || !slideRef.current) return;
      setOverflow(Math.max(0, slideRef.current.offsetHeight - frameRef.current.offsetHeight));
    }, [active, loaded]);

    const scrolls = overflow > 8;

    const onPointerEnter = (e: ReactPointerEvent) => {
      if (canHover && e.pointerType !== "touch") setHovered(true);
    };
    const onPointerMove = (e: ReactPointerEvent) => {
      if (!canHover || e.pointerType !== "mouse" || reduceMotion || !articleRef.current) return;
      const rect = articleRef.current.getBoundingClientRect();
      tiltY.set(((e.clientX - rect.left) / rect.width - 0.5) * 2 * MAX_TILT);
      tiltX.set(-((e.clientY - rect.top) / rect.height - 0.5) * 2 * MAX_TILT);
    };
    const onPointerLeave = () => {
      setHovered(false);
      tiltX.set(0);
      tiltY.set(0);
    };

    return (
      <motion.li
        ref={ref}
        layout
        variants={projectCardVariants}
        custom={index}
        initial="hidden"
        whileInView="visible"
        exit="exit"
        viewport={{ once: true, amount: 0.15 }}
        className={cn("list-none", className)}
      >
        <motion.article
          ref={articleRef}
          data-active={active}
          animate={{ y: active ? -6 : 0 }}
          whileTap={canHover ? undefined : { scale: 0.98 }}
          transition={{ duration: 0.5, ease: EASE }}
          style={{ rotateX, rotateY, transformPerspective: 900, borderRadius: 24 }}
          onPointerEnter={onPointerEnter}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onFocus={(e) => {
            if ((e.target as HTMLElement).matches(":focus-visible")) setFocused(true);
          }}
          onBlur={() => setFocused(false)}
          className={cn(
            "group/card relative flex h-full flex-col rounded-3xl border border-foreground/10 bg-card",
            "shadow-[inset_0_1px_0_0_hsl(var(--foreground)/0.06)]",
            featured ? "p-3 md:p-4" : "p-2.5 md:p-3",
          )}
        >
          {/* Lime border glow (opacity only) */}
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute -inset-px rounded-3xl border border-accent-lime/60 opacity-0 transition-opacity duration-500",
              "shadow-[0_24px_60px_-24px_hsl(var(--accent-lime)/0.45),0_0_32px_-8px_hsl(var(--accent-lime)/0.3)]",
              active && "opacity-100",
            )}
          />

          {/* Screenshot: 16:10, top-aligned, no overlay. Slowly scrolls to reveal the full page on hover. */}
          <div
            ref={frameRef}
            className={cn("relative aspect-[16/10] overflow-hidden rounded-2xl", !loaded && !failed && "shimmer")}
          >
            {failed ? (
              <div className="absolute inset-0 grid place-items-center bg-foreground/5 text-foreground/40">
                <span className="flex flex-col items-center gap-2 text-xs">
                  <ImageOff aria-hidden className="h-6 w-6" strokeWidth={1.5} />
                  Preview unavailable
                </span>
              </div>
            ) : (
              <motion.div
                ref={slideRef}
                animate={active ? (scrolls ? { y: -overflow, scale: 1 } : { y: 0, scale: 1.05 }) : { y: 0, scale: 1 }}
                transition={
                  active
                    ? { duration: scrolls ? Math.min(5, Math.max(1.8, overflow / 70)) : 0.9, ease: scrolls ? [0.45, 0, 0.2, 1] : EASE }
                    : { duration: 0.7, ease: EASE }
                }
                style={{ transformOrigin: "top center" }}
                className="absolute inset-x-0 top-0 flex min-h-full flex-col"
              >
                <img
                  ref={imgRef}
                  {...sources}
                  sizes="(min-width: 1280px) 400px, (min-width: 768px) 45vw, 92vw"
                  alt={`Screenshot of the ${project.title} website`}
                  width={1280}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setLoaded(true)}
                  onError={() => setFailed(true)}
                  className={cn(
                    "block w-full flex-1 object-cover object-top transition-opacity duration-700 ease-out",
                    loaded ? "opacity-100" : "opacity-0",
                  )}
                />
              </motion.div>
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-foreground/10" />
          </div>

          {/* Content sits below the image, so it never clashes with text inside the screenshot */}
          <div className={cn("flex flex-1 flex-col gap-3", featured ? "px-2.5 pb-2.5 pt-4 md:px-3 md:pb-3" : "px-2 pb-2 pt-3.5 md:px-2.5")}>
            <div className="flex items-start justify-between gap-3">
              <h3
                className={cn(
                  "min-w-0 font-medium leading-snug text-foreground",
                  featured ? "text-xl md:text-2xl" : "text-base md:text-lg",
                )}
              >
                {/* One stretched button makes the whole card open the quick view */}
                <button
                  type="button"
                  onClick={() => onOpen(project)}
                  className="text-left outline-none transition-colors duration-300 after:absolute after:inset-0 after:rounded-3xl after:content-[''] group-data-[active=true]/card:text-accent-lime focus-visible:after:ring-2 focus-visible:after:ring-accent-lime/70"
                >
                  {project.title}
                  <span className="sr-only"> – open quick view</span>
                </button>
              </h3>

              {url && (
                <motion.a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${project.title} (opens in a new tab)`}
                  initial={false}
                  animate={canHover ? { opacity: active ? 1 : 0, x: active ? 0 : 12 } : { opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="relative z-10 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-accent-lime/40 bg-accent-lime/10 px-4 py-1.5 text-xs font-medium text-accent-lime outline-none transition-colors duration-300 hover:bg-accent-lime hover:text-background focus-visible:ring-2 focus-visible:ring-accent-lime/70"
                >
                  Visit site
                  <ArrowUpRight aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
                </motion.a>
              )}
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2">
              {featured && (
                <span className="inline-flex items-center gap-1 rounded-full border border-accent-lime/30 bg-accent-lime/10 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-accent-lime">
                  <Sparkles aria-hidden className="h-3 w-3" strokeWidth={2} />
                  Featured
                </span>
              )}
              {showCategory && (
                <span className="rounded-full border border-foreground/15 bg-foreground/[0.04] px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-foreground/60">
                  {project.category}
                </span>
              )}
              {project.isMobileApp && (
                <span className="inline-flex items-center gap-1 rounded-full border border-accent-lime/30 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-accent-lime">
                  <Smartphone aria-hidden className="h-3 w-3" strokeWidth={2} />
                  Mobile App
                </span>
              )}
              <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-foreground/55">
                <span aria-hidden className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-lime opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent-lime" />
                </span>
                Live
              </span>
            </div>
          </div>
        </motion.article>
      </motion.li>
    );
  },
);
ProjectCard.displayName = "ProjectCard";

export default ProjectCard;
