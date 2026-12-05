import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronUp, SearchX, ServerCrash } from "lucide-react";
import { useCanHover } from "@/hooks/use-can-hover";
import { useProjects } from "@/hooks/use-projects";
import { orderedCategories } from "@/lib/projects";
import type { Project } from "@/lib/projects";
import { EASE, revealGroup, revealItem } from "@/lib/motion";
import CountUp from "./CountUp";
import ProjectCard from "./ProjectCard";
import ProjectFilters from "./ProjectFilters";
import ProjectModal from "./ProjectModal";
import { FiltersSkeleton, ProjectsSkeleton } from "./ProjectSkeletons";

const PAGE_SIZE = 9;
const FEATURED_COUNT = 3;
/** Grid cards: 3 columns desktop, 2 tablet, 1 mobile. Flex-wrap + centring keeps a short last row balanced. */
const GRID_ITEM = "w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";

const ProjectsSection = () => {
  const { projects, loading, error, slow, retry } = useProjects();
  const canHover = useCanHover();

  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [mobileOnly, setMobileOnly] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const gridTopRef = useRef<HTMLDivElement>(null);

  const q = query.trim().toLowerCase();

  const categories = useMemo(() => orderedCategories(projects), [projects]);
  const mobileCount = useMemo(() => projects.filter((p) => p.isMobileApp).length, [projects]);

  // Search + mobile toggle apply to everything; tab counts reflect them so numbers match what you'll see.
  const matches = useMemo(
    () =>
      projects.filter(
        (p) =>
          (!mobileOnly || p.isMobileApp) &&
          (!q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
      ),
    [projects, mobileOnly, q],
  );
  const tabs = useMemo(
    () => categories.map((name) => ({ name, count: matches.filter((p) => p.category === name).length })),
    [categories, matches],
  );
  const filtered = useMemo(() => (category ? matches.filter((p) => p.category === category) : matches), [matches, category]);

  // Featured: flagged projects first (if the API has the flag), otherwise the first few.
  const featured = useMemo(
    () => [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)].slice(0, FEATURED_COUNT),
    [projects],
  );
  const showFeatured = !category && !q && !mobileOnly && projects.length > FEATURED_COUNT;
  const gridProjects = useMemo(() => {
    if (!showFeatured) return filtered;
    const ids = new Set(featured.map((p) => p.id));
    return filtered.filter((p) => !ids.has(p.id));
  }, [filtered, featured, showFeatured]);

  const shown = gridProjects.slice(0, visible);
  const remaining = gridProjects.length - shown.length;
  const browsable: Project[] = showFeatured ? [...featured, ...gridProjects] : filtered;

  const resetPage = () => setVisible(PAGE_SIZE);
  const open = (p: Project) => {
    setSelectedId(p.id);
    setModalOpen(true);
  };
  const clearFilters = () => {
    setCategory(null);
    setQuery("");
    setMobileOnly(false);
    resetPage();
  };
  const showLess = () => {
    setVisible(PAGE_SIZE);
    gridTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const ready = !loading && !error && projects.length > 0;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="projects"
        aria-labelledby="projects-title"
        className="relative bg-background px-4 py-20 md:px-8 md:py-32 lg:px-16 xl:px-[6.3rem]"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/2 top-0 h-[28rem] w-[48rem] -translate-x-1/2 rounded-full bg-accent-lime/[0.04] blur-[130px]" />
        </div>

        <div className="relative mx-auto max-w-7xl">
          {/* Header */}
          <motion.div
            variants={revealGroup(0.12)}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.4 }}
            className="mb-10 md:mb-14"
          >
            <motion.p
              variants={revealItem}
              className="mb-4 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-accent-lime md:text-sm"
            >
              <span aria-hidden className="h-px w-8 bg-accent-lime" />
              Selected Work
            </motion.p>
            <motion.h2
              id="projects-title"
              variants={revealItem}
              className="mb-6 text-4xl font-light tracking-tight text-foreground md:text-5xl lg:text-6xl"
            >
              Featured Projects
            </motion.h2>
            <motion.div variants={revealItem} className="min-h-[1.75rem] text-base text-foreground/70 md:text-lg">
              {loading ? (
                <span className="shimmer inline-block h-6 w-72 max-w-full rounded-md align-middle" />
              ) : ready ? (
                <p>
                  <CountUp value={projects.length} />+ projects across <CountUp value={categories.length} />{" "}
                  {categories.length === 1 ? "domain" : "domains"}
                </p>
              ) : (
                <p>A collection of client and personal projects.</p>
              )}
            </motion.div>
          </motion.div>

          {/* Sticky filter bar */}
          <div className="sticky top-[5.25rem] z-30 pb-6 pt-1 md:top-[6.25rem]">
            {loading ? (
              <FiltersSkeleton />
            ) : ready ? (
              <ProjectFilters
                categories={tabs}
                total={matches.length}
                active={category}
                onActive={(c) => {
                  setCategory(c);
                  resetPage();
                }}
                query={query}
                onQuery={(v) => {
                  setQuery(v);
                  resetPage();
                }}
                mobileOnly={mobileOnly}
                onMobileOnly={(v) => {
                  setMobileOnly(v);
                  resetPage();
                }}
                mobileCount={mobileCount}
              />
            ) : null}
          </div>
          <p className="sr-only" aria-live="polite">
            {ready ? `Showing ${filtered.length} of ${projects.length} projects.` : ""}
          </p>

          {/* Loading */}
          {loading && (
            <>
              <div className="topbar-loader">
                <div className="topbar-loader-bar" />
              </div>
              <ProjectsSkeleton />
              {slow && (
                <p className="mt-8 text-center text-sm text-foreground/50">
                  Still loading — the server may be waking up. This can take a few seconds.
                </p>
              )}
            </>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="mx-auto max-w-md rounded-3xl border border-foreground/10 bg-card px-8 py-12 text-center">
              <ServerCrash aria-hidden className="mx-auto mb-4 h-10 w-10 text-accent-lime" strokeWidth={1.5} />
              <h3 className="mb-2 text-lg font-medium text-foreground">Couldn’t load the projects</h3>
              <p className="mb-6 text-sm text-foreground/60">
                The server didn’t respond. Check your connection and try again.
              </p>
              <button
                type="button"
                onClick={retry}
                className="rounded-full bg-accent-lime px-6 min-h-11 text-sm font-medium text-background outline-none transition-transform duration-300 hover:scale-105 focus-visible:ring-2 focus-visible:ring-accent-lime/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Try again
              </button>
            </div>
          )}

          {/* Nothing published yet */}
          {!loading && !error && projects.length === 0 && (
            <div className="mx-auto max-w-md rounded-3xl border border-foreground/10 bg-card px-8 py-12 text-center">
              <h3 className="mb-2 text-lg font-medium text-foreground">New projects are on the way</h3>
              <p className="text-sm text-foreground/60">There’s nothing to show yet — please check back soon.</p>
            </div>
          )}

          {/* Projects */}
          {ready && (
            <LayoutGroup>
              <div className="group/grid relative">
                <CursorSpotlight enabled={canHover} />

                {/* Featured row */}
                <AnimatePresence>
                  {showFeatured && (
                    <motion.div
                      key="featured"
                      layout
                      exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE } }}
                      className="relative mb-10 md:mb-14"
                    >
                      <SectionLabel>Featured</SectionLabel>
                      <ul role="list" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {featured.map((project, i) => (
                          <ProjectCard
                            key={project.id}
                            project={project}
                            index={i}
                            canHover={canHover}
                            showCategory
                            featured
                            onOpen={open}
                            className={i === 0 ? "md:col-span-2 lg:col-span-1" : undefined}
                          />
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Grid */}
                <motion.div layout="position" ref={gridTopRef} className="relative scroll-mt-52">
                  <SectionLabel>
                    {showFeatured ? "More projects" : category ?? "All projects"}
                    <span className="ml-2 tabular-nums text-foreground/40">{gridProjects.length}</span>
                  </SectionLabel>

                  <ul role="list" className="relative flex flex-wrap justify-center gap-6">
                    <AnimatePresence mode="popLayout">
                      {shown.map((project, i) => (
                        <ProjectCard
                          key={project.id}
                          project={project}
                          index={i % PAGE_SIZE}
                          canHover={canHover}
                          showCategory={!category}
                          onOpen={open}
                          className={GRID_ITEM}
                        />
                      ))}
                    </AnimatePresence>
                  </ul>

                  {/* No matches */}
                  {filtered.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: EASE }}
                      className="mx-auto max-w-md rounded-3xl border border-foreground/10 bg-card px-8 py-12 text-center"
                    >
                      <SearchX aria-hidden className="mx-auto mb-4 h-10 w-10 text-accent-lime" strokeWidth={1.5} />
                      <h3 className="mb-2 text-lg font-medium text-foreground">No projects match</h3>
                      <p className="mb-6 text-sm text-foreground/60">Try a different search or category.</p>
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="rounded-full border border-accent-lime/50 px-6 min-h-11 text-sm text-accent-lime outline-none transition-colors duration-300 hover:bg-accent-lime hover:text-background focus-visible:ring-2 focus-visible:ring-accent-lime/70"
                      >
                        Clear filters
                      </button>
                    </motion.div>
                  )}
                </motion.div>

                {/* Load more / show less */}
                {gridProjects.length > PAGE_SIZE && (
                  <motion.div layout="position" className="relative mt-12 flex flex-col items-center gap-4">
                    <div className="h-1 w-40 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
                      <motion.div
                        className="h-full origin-left rounded-full bg-accent-lime"
                        animate={{ scaleX: shown.length / gridProjects.length }}
                        transition={{ duration: 0.6, ease: EASE }}
                      />
                    </div>
                    <p className="text-xs tabular-nums text-foreground/50">
                      Showing {shown.length} of {gridProjects.length}
                    </p>
                    {remaining > 0 ? (
                      <button
                        type="button"
                        onClick={() => setVisible((v) => v + PAGE_SIZE)}
                        className="group/btn inline-flex items-center gap-2 rounded-full border border-accent-lime/40 bg-accent-lime/10 px-7 py-3.5 text-sm font-medium text-accent-lime outline-none transition-all duration-300 hover:bg-accent-lime hover:text-background focus-visible:ring-2 focus-visible:ring-accent-lime/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        Load more
                        <span className="text-xs opacity-70">+{Math.min(PAGE_SIZE, remaining)}</span>
                        <ChevronDown aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-y-0.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={showLess}
                        className="group/btn inline-flex items-center gap-2 rounded-full border border-foreground/15 px-7 py-3.5 text-sm font-medium text-foreground/70 outline-none transition-all duration-300 hover:border-accent-lime/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent-lime/70"
                      >
                        Show less
                        <ChevronUp aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover/btn:-translate-y-0.5" />
                      </button>
                    )}
                  </motion.div>
                )}
              </div>
            </LayoutGroup>
          )}
        </div>

        <ProjectModal
          projects={browsable}
          activeId={selectedId}
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onNavigate={setSelectedId}
        />
      </section>
    </MotionConfig>
  );
};

const SectionLabel = ({ children }: { children: ReactNode }) => (
  <div className="mb-5 flex items-center gap-4">
    <p className="shrink-0 text-xs uppercase tracking-[0.2em] text-foreground/50">{children}</p>
    <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-foreground/15 to-transparent" />
  </div>
);

const SPOTLIGHT_SIZE = 640;

/** Subtle lime glow that follows the cursor over the grid (transform-only, mouse only). */
const CursorSpotlight = ({ enabled }: { enabled: boolean }) => {
  const reduceMotion = useReducedMotion();
  const layerRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(-SPOTLIGHT_SIZE);
  const y = useMotionValue(-SPOTLIGHT_SIZE);
  const on = enabled && !reduceMotion;

  useEffect(() => {
    const host = layerRef.current?.parentElement;
    if (!on || !host) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = host.getBoundingClientRect();
      x.set(e.clientX - rect.left - SPOTLIGHT_SIZE / 2);
      y.set(e.clientY - rect.top - SPOTLIGHT_SIZE / 2);
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    return () => host.removeEventListener("pointermove", onMove);
  }, [on, x, y]);

  if (!on) return null;
  return (
    <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        style={{
          x,
          y,
          width: SPOTLIGHT_SIZE,
          height: SPOTLIGHT_SIZE,
          background: "radial-gradient(circle at center, hsl(var(--accent-lime) / 0.07), transparent 65%)",
        }}
        className="absolute left-0 top-0 opacity-0 transition-opacity duration-700 will-change-transform group-hover/grid:opacity-100"
      />
    </div>
  );
};

export default ProjectsSection;
