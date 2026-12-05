import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, Variants } from "framer-motion";
import { Github, Linkedin } from "lucide-react";
import { socialLinks, SocialKey } from "@/data/socialLinks";
import SocialLinkPreview from "./SocialLinkPreview";
import { cn } from "@/lib/utils";
import { EASE } from "@/lib/motion";

const EASE_CLASS = "ease-smooth";

// lucide has no WhatsApp brand glyph, so draw the real one.
const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
);

const icons: Record<SocialKey, (props: { className?: string }) => JSX.Element> = {
  linkedin: ({ className }) => <Linkedin className={className} strokeWidth={1.75} aria-hidden="true" />,
  whatsapp: WhatsAppIcon,
  github: ({ className }) => <Github className={className} strokeWidth={1.75} aria-hidden="true" />,
};

/** True from the `lg` breakpoint up: the menu hangs from the top-right and opens downward. */
const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
};

const CircularMenu = () => {
  const reduceMotion = useReducedMotion();
  const isDesktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const [hinted, setHinted] = useState(false); // stop the attention pulse after the first interaction
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Items start near the button and travel away from it: below on desktop, above on mobile.
  const from = isDesktop ? -14 : 14;
  const listVariants: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
    exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
  };
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: from, scale: 0.6 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 380, damping: 26 } },
    exit: { opacity: 0, y: from / 2, scale: 0.7, transition: { duration: 0.18, ease: "easeIn" } },
  };

  const close = (returnFocus = false) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  // Esc closes; a pointer press outside closes (on mobile the scrim handles its own taps).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <motion.div
      ref={rootRef}
      className={cn(
        // Mobile: thumb-reachable bottom-right, clear of notches. Desktop: top-right, level with the navbar.
        "fixed z-30 bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))]",
        "lg:bottom-auto lg:right-6 lg:top-4"
      )}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 22, delay: 0.9 }}
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      {/* Mobile scrim: dims the page and swallows the tap that closes the menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            aria-hidden="true"
            className="fixed inset-0 -z-10 bg-black/50 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={() => close()}
          />
        )}
      </AnimatePresence>

      <nav aria-label="Social links" className="flex flex-col-reverse items-end gap-3 lg:flex-col lg:items-center">
        {/* Main button: a plus that turns into an X */}
        <button
          ref={buttonRef}
          type="button"
          aria-label={open ? "Close social links" : "Open social links"}
          aria-expanded={open}
          aria-controls="social-links-menu"
          onClick={() => {
            setHinted(true);
            setOpen((o) => !o);
          }}
          className={cn(
            "group relative h-14 w-14 rounded-full border bg-background/70 backdrop-blur-xl outline-none",
            "shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-[transform,border-color,box-shadow] duration-300 hover:scale-105 active:scale-95",
            "focus-visible:ring-2 focus-visible:ring-accent-lime/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            EASE_CLASS,
            open
              ? "border-accent-lime/60 shadow-[0_8px_32px_rgba(0,0,0,0.45),0_0_28px_-4px_hsl(var(--accent-lime)/0.5)]"
              : "border-white/10 hover:border-accent-lime/40"
          )}
        >
          {/* One-off attention pulse until the visitor interacts */}
          {!open && !hinted && !reduceMotion && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent-lime"
              initial={{ opacity: 0, scale: 1 }}
              animate={{ opacity: [0, 0.6, 0], scale: [1, 1.15, 1.6] }}
              transition={{ duration: 1.4, ease: EASE, delay: 2.5, repeat: 2, repeatDelay: 1.6 }}
            />
          )}
          {[0, 90].map((angle) => (
            <motion.span
              key={angle}
              aria-hidden="true"
              className={cn(
                "absolute left-1/2 top-1/2 -ml-[9px] -mt-px block h-0.5 w-[18px] rounded-full transition-colors duration-300",
                open ? "bg-accent-lime" : "bg-foreground"
              )}
              initial={false}
              animate={{ rotate: open ? angle + 45 : angle }}
              transition={{ duration: 0.45, ease: EASE }}
            />
          ))}
        </button>

        <AnimatePresence>
          {open && (
            <motion.ul
              id="social-links-menu"
              className="m-0 flex list-none flex-col-reverse items-end gap-3 p-0 lg:flex-col lg:items-center"
              variants={listVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {socialLinks.map((social) => {
                const Icon = icons[social.key];
                return (
                  <motion.li key={social.key} variants={itemVariants} className="origin-right">
                    {isDesktop ? (
                      // Desktop: hovering / focusing an icon opens the profile preview card to its left.
                      <SocialLinkPreview
                        href={social.href}
                        label={social.label}
                        position="left"
                        className="group relative flex items-center rounded-full outline-none"
                      >
                      <span
                        className={cn(
                          "flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-background/70 text-foreground/75 backdrop-blur-xl",
                          "shadow-[0_4px_16px_rgba(0,0,0,0.35)] transition-[transform,color,border-color,box-shadow] duration-300 active:scale-95",
                          EASE_CLASS,
                          "group-hover:scale-110 group-hover:border-accent-lime/50 group-hover:text-accent-lime group-hover:shadow-[0_0_24px_-4px_hsl(var(--accent-lime)/0.55)]",
                          "group-focus-visible:scale-110 group-focus-visible:border-accent-lime/50 group-focus-visible:text-accent-lime group-focus-visible:ring-2 group-focus-visible:ring-accent-lime/70"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      </SocialLinkPreview>
                    ) : (
                      // Touch: plain links with always-visible labels.
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${social.cta} (opens in a new tab)`}
                        onClick={() => close()}
                        className="group relative flex items-center outline-none"
                      >
                        <span className="mr-3 whitespace-nowrap rounded-full border border-white/10 bg-background/80 px-3.5 py-2 text-[13px] font-medium tracking-wide text-foreground shadow-lg backdrop-blur-xl">
                          {social.cta}
                        </span>
                      <span
                        className={cn(
                          "flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-background/70 text-foreground/75 backdrop-blur-xl",
                          "shadow-[0_4px_16px_rgba(0,0,0,0.35)] transition-[transform,color,border-color,box-shadow] duration-300 active:scale-95",
                          EASE_CLASS,
                          "group-hover:scale-110 group-hover:border-accent-lime/50 group-hover:text-accent-lime group-hover:shadow-[0_0_24px_-4px_hsl(var(--accent-lime)/0.55)]",
                          "group-focus-visible:scale-110 group-focus-visible:border-accent-lime/50 group-focus-visible:text-accent-lime group-focus-visible:ring-2 group-focus-visible:ring-accent-lime/70"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      </a>
                    )}
                  </motion.li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </nav>
    </motion.div>
  );
};

export default CircularMenu;
