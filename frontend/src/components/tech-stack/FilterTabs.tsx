import type { PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

export interface FilterTab<T extends string> {
  id: T;
  label: string;
}

const MAX_PULL = 8; // px a tab may drift toward the cursor

interface MagneticTabProps {
  label: string;
  active: boolean;
  magnetic: boolean;
  onSelect: () => void;
}

/** Tab that drifts slightly toward the cursor. The outer wrapper stays still so the hit area never jitters. */
const MagneticTab = ({ label, active, magnetic, onSelect }: MagneticTabProps) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 300, damping: 20, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 300, damping: 20, mass: 0.4 });

  const pull = (v: number) => Math.max(-MAX_PULL, Math.min(MAX_PULL, v * 0.3));

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!magnetic || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(pull(e.clientX - (r.left + r.width / 2)));
    y.set(pull(e.clientY - (r.top + r.height / 2)));
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div onPointerMove={onMove} onPointerLeave={reset} className="py-1">
      <motion.button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        style={{ x: sx, y: sy }}
        whileTap={{ scale: 0.95 }}
        className={cn(
          "relative min-h-11 whitespace-nowrap rounded-md px-3.5 py-2.5 text-sm font-medium outline-none transition-colors duration-300 md:px-4",
          "focus-visible:ring-2 focus-visible:ring-accent-lime/60",
          active ? "text-foreground" : "text-foreground/55 hover:text-foreground",
        )}
      >
        {label}
        {active && (
          <motion.span
            layoutId="tech-tab-underline"
            aria-hidden
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent-lime shadow-[0_0_12px_hsl(var(--accent-lime)/0.7)]"
          />
        )}
      </motion.button>
    </div>
  );
};

interface FilterTabsProps<T extends string> {
  tabs: FilterTab<T>[];
  value: T;
  onChange: (id: T) => void;
  magnetic: boolean;
}

function FilterTabs<T extends string>({ tabs, value, onChange, magnetic }: FilterTabsProps<T>) {
  return (
    <div
      role="group"
      aria-label="Filter skills by category"
      className="flex flex-wrap items-center gap-x-1 border-b border-foreground/10"
    >
      {tabs.map((tab) => (
        <MagneticTab
          key={tab.id}
          label={tab.label}
          active={tab.id === value}
          magnetic={magnetic}
          onSelect={() => onChange(tab.id)}
        />
      ))}
    </div>
  );
}

export default FilterTabs;
