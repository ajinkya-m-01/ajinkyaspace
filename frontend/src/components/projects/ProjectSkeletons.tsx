import { cn } from "@/lib/utils";

const CardSkeleton = ({ featured = false, className }: { featured?: boolean; className?: string }) => (
  <div
    className={cn(
      "rounded-3xl border border-foreground/10 bg-card",
      featured ? "p-3 md:p-4" : "p-2.5 md:p-3",
      className,
    )}
  >
    <div className="shimmer aspect-[16/10] rounded-2xl" />
    <div className="flex flex-col gap-3 px-2 pb-2 pt-4">
      <div className={cn("shimmer rounded-md", featured ? "h-6 w-2/3" : "h-5 w-3/5")} />
      <div className="flex gap-2">
        <div className="shimmer h-5 w-24 rounded-full" />
        <div className="shimmer ml-auto h-5 w-12 rounded-full" />
      </div>
    </div>
  </div>
);

export const FiltersSkeleton = () => (
  <div aria-hidden className="rounded-2xl border border-foreground/10 bg-background/75 p-1.5">
    <div className="flex items-center gap-2">
      {[88, 150, 160, 130, 140].map((w) => (
        <div key={w} className="shimmer h-10 shrink-0 rounded-xl" style={{ width: w }} />
      ))}
      <div className="shimmer ml-auto hidden h-10 w-56 rounded-full md:block" />
    </div>
  </div>
);

/** Same footprint as the real layout (3 featured + 6 grid cards) so nothing jumps when data arrives. */
export const ProjectsSkeleton = () => (
  <div role="status" aria-label="Loading projects">
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <CardSkeleton featured className="md:col-span-2 lg:col-span-1" />
      <CardSkeleton featured />
      <CardSkeleton featured />
    </div>
    <div className="mt-6 flex flex-wrap justify-center gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <CardSkeleton key={i} className="w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]" />
      ))}
    </div>
  </div>
);
