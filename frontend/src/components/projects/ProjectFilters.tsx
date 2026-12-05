import { useState } from "react";
import type { MouseEvent } from "react";
import { motion } from "framer-motion";
import { Search, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CategoryTab {
  name: string;
  count: number;
}

interface ProjectFiltersProps {
  categories: CategoryTab[];
  total: number;
  /** null = "All" */
  active: string | null;
  onActive: (category: string | null) => void;
  query: string;
  onQuery: (query: string) => void;
  mobileOnly: boolean;
  onMobileOnly: (value: boolean) => void;
  mobileCount: number;
}

interface TabProps {
  label: string;
  count: number;
  active: boolean;
  onSelect: (e: MouseEvent<HTMLButtonElement>) => void;
}

const Tab = ({ label, count, active, onSelect }: TabProps) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onSelect}
    className={cn(
      "relative flex min-h-11 shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none transition-colors duration-300",
      "focus-visible:ring-2 focus-visible:ring-accent-lime/60",
      active ? "text-foreground" : count === 0 ? "text-foreground/30 hover:text-foreground/60" : "text-foreground/55 hover:text-foreground",
    )}
  >
    {label}
    <span
      className={cn(
        "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums leading-none transition-colors duration-300",
        active ? "bg-accent-lime/20 text-accent-lime" : "bg-foreground/10 text-foreground/55",
      )}
    >
      {count}
    </span>
    {active && (
      <motion.span
        layoutId="projects-tab-underline"
        aria-hidden
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
        className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent-lime shadow-[0_0_12px_hsl(var(--accent-lime)/0.7)]"
      />
    )}
  </button>
);

const ProjectFilters = ({
  categories,
  total,
  active,
  onActive,
  query,
  onQuery,
  mobileOnly,
  onMobileOnly,
  mobileCount,
}: ProjectFiltersProps) => {
  const [searchOpen, setSearchOpen] = useState(false);

  // Keep the chosen tab visible inside the horizontally scrolling row (never scrolls the page).
  const select = (category: string | null) => (e: MouseEvent<HTMLButtonElement>) => {
    onActive(category);
    e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  };

  const pill =
    "inline-flex h-11 items-center gap-2 rounded-full border px-3.5 text-sm outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-accent-lime/60";

  return (
    <div className="rounded-2xl border border-foreground/10 bg-background/95 md:bg-background/75 p-1.5 shadow-[0_12px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
      <div className="flex items-center gap-2">
        {/* Category tabs */}
        <div
          role="group"
          aria-label="Filter projects by category"
          className="no-scrollbar flex min-w-0 flex-1 snap-x snap-proximity scroll-px-3 items-center gap-1 overflow-x-auto overscroll-x-contain [mask-image:linear-gradient(to_right,transparent,black_12px,black_calc(100%-20px),transparent)] md:[mask-image:none]"
        >
          <Tab label="All" count={total} active={active === null} onSelect={select(null)} />
          {categories.map((c) => (
            <Tab key={c.name} label={c.name} count={c.count} active={active === c.name} onSelect={select(c.name)} />
          ))}
        </div>

        {/* Mobile Apps toggle (only when the data has any) */}
        {mobileCount > 0 && (
          <button
            type="button"
            aria-pressed={mobileOnly}
            onClick={() => onMobileOnly(!mobileOnly)}
            className={cn(
              pill,
              "shrink-0",
              mobileOnly
                ? "border-accent-lime/60 bg-accent-lime/15 text-accent-lime"
                : "border-foreground/10 bg-foreground/[0.04] text-foreground/65 hover:border-foreground/25 hover:text-foreground",
            )}
          >
            <Smartphone aria-hidden className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden lg:inline">Mobile Apps</span>
            <span className="sr-only lg:hidden">Mobile Apps</span>
            <span className="text-[11px] tabular-nums opacity-70">{mobileCount}</span>
          </button>
        )}

        {/* Search: always visible on md+, behind an icon on small screens */}
        <div className="relative hidden w-56 shrink-0 md:block lg:w-64">
          <SearchField query={query} onQuery={onQuery} />
        </div>
        <button
          type="button"
          aria-label="Search projects"
          aria-expanded={searchOpen}
          onClick={() => setSearchOpen((o) => !o)}
          className={cn(
            pill,
            "w-11 shrink-0 justify-center px-0 md:hidden",
            searchOpen || query ? "border-accent-lime/60 text-accent-lime" : "border-foreground/10 bg-foreground/[0.04] text-foreground/65",
          )}
        >
          <Search aria-hidden className="h-4 w-4" />
        </button>
      </div>

      {searchOpen && (
        <div className="relative mt-1.5 md:hidden">
          <SearchField query={query} onQuery={onQuery} autoFocus />
        </div>
      )}
    </div>
  );
};

interface SearchFieldProps {
  query: string;
  onQuery: (query: string) => void;
  autoFocus?: boolean;
}

const SearchField = ({ query, onQuery, autoFocus }: SearchFieldProps) => (
  <>
    <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/40" />
    <input
      type="search"
      value={query}
      onChange={(e) => onQuery(e.target.value)}
      autoFocus={autoFocus}
      placeholder="Search projects"
      aria-label="Search projects"
      className="h-11 w-full appearance-none text-base md:text-sm rounded-full border border-foreground/10 bg-foreground/[0.04] pl-10 pr-9 text-sm text-foreground outline-none transition-colors placeholder:text-foreground/40 focus:border-accent-lime/60 focus:bg-foreground/[0.07] [&::-webkit-search-cancel-button]:hidden"
    />
    {query && (
      <button
        type="button"
        aria-label="Clear search"
        onClick={() => onQuery("")}
        className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-foreground/50 outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent-lime/60"
      >
        <X aria-hidden className="h-3.5 w-3.5" />
      </button>
    )}
  </>
);

export default ProjectFilters;
