import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, ImageOff, X } from "lucide-react";
import { hostOf, imageSources, safeHttpUrl } from "@/lib/projects";
import type { Project } from "@/lib/projects";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface ProjectModalProps {
  /** Projects in the order the visitor sees them; arrows move through this list. */
  projects: Project[];
  activeId: string | null;
  open: boolean;
  onClose: () => void;
  onNavigate: (id: string) => void;
}

const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 40 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -40, transition: { duration: 0.25, ease: EASE } }),
};

/** Full-size screenshot inside a browser frame; scrolls if the capture is taller than the window. */
const Preview = ({ project }: { project: Project }) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const sources = imageSources(project.image, [1000, 1600, 2000]);
  const host = hostOf(project.url);

  return (
    <div className="overflow-hidden rounded-2xl border border-foreground/10 bg-background">
      <div className="flex items-center gap-3 border-b border-foreground/10 bg-foreground/[0.04] px-4 py-2.5">
        <span aria-hidden className="flex gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
          <i className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
          <i className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
        </span>
        {host && (
          <span className="mx-auto max-w-[60%] truncate rounded-full bg-foreground/[0.06] px-3 py-1 text-xs text-foreground/50">
            {host}
          </span>
        )}
      </div>
      <div className={cn("relative min-h-[12rem]", !loaded && !failed && "shimmer")}>
        {failed ? (
          <div className="grid min-h-[16rem] place-items-center text-foreground/40">
            <span className="flex flex-col items-center gap-2 text-sm">
              <ImageOff aria-hidden className="h-7 w-7" strokeWidth={1.5} />
              Preview unavailable
            </span>
          </div>
        ) : (
          <img
            {...sources}
            sizes="(min-width: 1024px) 960px, 100vw"
            alt={`Full screenshot of the ${project.title} website`}
            width={1600}
            height={1000}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn(
              "block h-auto w-full transition-opacity duration-700 ease-out",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        )}
      </div>
    </div>
  );
};

const ProjectModal = ({ projects, activeId, open, onClose, onNavigate }: ProjectModalProps) => {
  const [direction, setDirection] = useState(1);
  const index = projects.findIndex((p) => p.id === activeId);
  const project = projects[index];
  const url = project ? safeHttpUrl(project.url) : null;
  const canBrowse = projects.length > 1;

  const go = (step: 1 | -1) => {
    if (!canBrowse || index < 0) return;
    setDirection(step);
    onNavigate(projects[(index + step + projects.length) % projects.length].id);
  };

  // Warm the cache for the neighbours so next/previous feel instant.
  useEffect(() => {
    if (!open || index < 0 || projects.length < 2) return;
    [-1, 1].forEach((step) => {
      const neighbour = projects[(index + step + projects.length) % projects.length];
      new Image().src = imageSources(neighbour.image, [1000, 1600, 2000]).src;
    });
  }, [open, index, projects]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  };

  const arrow =
    "grid h-11 w-11 place-items-center rounded-full border border-foreground/15 bg-card/90 text-foreground shadow-lg outline-none backdrop-blur transition-colors duration-300 hover:border-accent-lime/60 hover:text-accent-lime focus-visible:ring-2 focus-visible:ring-accent-lime/70";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {open && project && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[100] bg-background/70 backdrop-blur-xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild forceMount onKeyDown={onKeyDown}>
              <motion.div
                className="fixed inset-0 z-[101] flex items-stretch justify-center p-0 outline-none md:items-center md:p-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) onClose();
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  transition={{ type: "spring", stiffness: 260, damping: 26 }}
                  className="relative flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-card md:h-auto md:max-h-full md:rounded-3xl md:border md:border-foreground/10 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
                >
                  {/* Header */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-foreground/10 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-6 md:py-4">
                    <div className="min-w-0 flex-1">
                      <DialogPrimitive.Title className="truncate text-lg font-medium text-foreground md:text-xl">
                        {project.title}
                      </DialogPrimitive.Title>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-foreground/15 bg-foreground/[0.04] px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-foreground/60">
                          {project.category}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-foreground/55">
                          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent-lime" />
                          Live
                        </span>
                        <span className="text-[11px] tabular-nums text-foreground/40">
                          {index + 1} / {projects.length}
                        </span>
                      </div>
                    </div>

                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-accent-lime px-5 min-h-11 text-sm font-medium text-background shadow-[0_10px_30px_-10px_hsl(var(--accent-lime)/0.55)] outline-none transition-transform duration-300 hover:scale-105 focus-visible:ring-2 focus-visible:ring-accent-lime/70 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                      >
                        Visit site
                        <ArrowUpRight aria-hidden className="h-4 w-4" strokeWidth={2} />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    )}
                    <DialogPrimitive.Close
                      aria-label="Close preview"
                      className="grid h-11 w-11 place-items-center rounded-full border border-foreground/15 text-foreground/70 outline-none transition-colors duration-300 hover:border-accent-lime/60 hover:text-accent-lime focus-visible:ring-2 focus-visible:ring-accent-lime/70"
                    >
                      <X aria-hidden className="h-4 w-4" />
                    </DialogPrimitive.Close>
                  </div>

                  <DialogPrimitive.Description className="sr-only">
                    Screenshot preview of {project.title}. Use the left and right arrow keys to browse projects, and Escape to close.
                  </DialogPrimitive.Description>

                  {/* Scrollable full-page preview */}
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label={`${project.title} preview, scrollable`}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-lime/50 md:p-6"
                  >
                    <AnimatePresence mode="wait" custom={direction} initial={false}>
                      <motion.div
                        key={project.id}
                        custom={direction}
                        variants={slide}
                        initial="enter"
                        animate="center"
                        exit="exit"
                      >
                        <Preview project={project} />
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Small screens: arrows live in a footer */}
                  {canBrowse && (
                    <div className="flex items-center justify-between border-t border-foreground/10 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
                      <button type="button" aria-label="Previous project" onClick={() => go(-1)} className={arrow}>
                        <ChevronLeft aria-hidden className="h-5 w-5" />
                      </button>
                      <span className="text-xs tabular-nums text-foreground/50">
                        {index + 1} / {projects.length}
                      </span>
                      <button type="button" aria-label="Next project" onClick={() => go(1)} className={arrow}>
                        <ChevronRight aria-hidden className="h-5 w-5" />
                      </button>
                    </div>
                  )}
                </motion.div>

                {/* md+: floating arrows beside the panel */}
                {canBrowse && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous project"
                      onClick={() => go(-1)}
                      className={cn(arrow, "absolute left-3 top-1/2 z-10 hidden -translate-y-1/2 md:grid xl:left-8")}
                    >
                      <ChevronLeft aria-hidden className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next project"
                      onClick={() => go(1)}
                      className={cn(arrow, "absolute right-3 top-1/2 z-10 hidden -translate-y-1/2 md:grid xl:right-8")}
                    >
                      <ChevronRight aria-hidden className="h-5 w-5" />
                    </button>
                  </>
                )}
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
};

export default ProjectModal;
