import {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  Variants,
} from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import logoImage from "@/assets/A Logo.png";
import { cn } from "@/lib/utils";
import { EASE } from "@/lib/motion";

type NavKey = "home" | "works" | "services" | "about";

const navItems: { key: NavKey; label: string; path: string }[] = [
  { key: "home", label: "Home", path: "/" },
  { key: "works", label: "Works", path: "/works" },
  { key: "services", label: "Services", path: "/services" },
  { key: "about", label: "About", path: "/about" },
];

const TALK_PATH = "/contact";
const TALK_HASH = "contact-form";
const EASE_CLASS = "ease-smooth";
const MAGNET_SPRING = { stiffness: 220, damping: 18, mass: 0.3 };

const listVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.25 } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.3, ease: EASE, staggerChildren: 0.06, delayChildren: 0.1 },
  },
  exit: { opacity: 0, transition: { duration: 0.25, ease: EASE } },
};
const overlayItemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

/**
 * Nudges its child toward the cursor (max `max` px) and springs back on leave.
 * The outer element stays put and owns the pointer events, so the hit area never chases the cursor.
 */
const Magnetic = ({ children, className, max = 6 }: { children: ReactNode; className?: string; max?: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, MAGNET_SPRING);
  const sy = useSpring(y, MAGNET_SPRING);

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduceMotion || e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set(clamp((e.clientX - (rect.left + rect.width / 2)) * 0.2, max));
    y.set(clamp((e.clientY - (rect.top + rect.height / 2)) * 0.2, max));
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div ref={ref} className={className} onPointerMove={handleMove} onPointerLeave={reset}>
      <motion.div style={{ x: sx, y: sy }}>{children}</motion.div>
    </div>
  );
};

interface DesktopLinkProps {
  label: string;
  to: string;
  active: boolean;
  current?: "page" | "location";
  onClick: (e: ReactMouseEvent<HTMLAnchorElement>) => void;
}

const DesktopLink = ({ label, to, active, current, onClick }: DesktopLinkProps) => (
  <Link
    to={to}
    onClick={onClick}
    aria-current={current}
    className={cn(
      "group relative inline-flex items-center rounded-full px-4 py-2 text-[15px] tracking-[0.01em] outline-none lg:text-base",
      "transition-transform duration-300 hover:-translate-y-0.5 focus-visible:-translate-y-0.5",
      "focus-visible:ring-2 focus-visible:ring-accent-lime/70",
      EASE_CLASS,
      active ? "text-background" : "text-foreground/75 hover:text-white focus-visible:text-white"
    )}
  >
    {active ? (
      // Shared layoutId: this pill slides from link to link.
      <motion.span
        layoutId="nav-active-pill"
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-accent-lime shadow-[0_0_24px_-4px_hsl(var(--accent-lime)/0.6)]"
        transition={{ duration: 0.5, ease: EASE }}
      />
    ) : (
      // Soft lime glow that fades in behind the label on hover / keyboard focus.
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-accent-lime/15 opacity-0 shadow-[0_0_20px_-2px_hsl(var(--accent-lime)/0.45)] transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    )}

    {/* Text roll. The invisible bold copy reserves the widest width, so weight changes never shift layout. */}
    <span className="relative grid overflow-hidden leading-[1.5]">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 justify-self-center font-bold">
        {label}
      </span>
      <span
        className={cn(
          "col-start-1 row-start-1 justify-self-center transition-transform duration-500",
          EASE_CLASS,
          active
            ? "font-bold"
            : "font-medium motion-safe:group-hover:-translate-y-full motion-safe:group-focus-visible:-translate-y-full motion-reduce:group-hover:font-bold motion-reduce:group-focus-visible:font-bold"
        )}
      >
        {label}
      </span>
      {!active && (
        <span
          aria-hidden="true"
          className={cn(
            "col-start-1 row-start-1 translate-y-full justify-self-center font-bold text-white transition-transform duration-500 motion-reduce:hidden",
            EASE_CLASS,
            "motion-safe:group-hover:translate-y-0 motion-safe:group-focus-visible:translate-y-0"
          )}
        >
          {label}
        </span>
      )}
    </span>
  </Link>
);

const TalkButton = ({
  onClick,
  className,
  size = "md",
}: {
  onClick: (e: ReactMouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  size?: "md" | "lg";
}) => (
  <Link
    to={{ pathname: TALK_PATH, hash: TALK_HASH }}
    onClick={onClick}
    className={cn(
      "group relative inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-full bg-accent-lime font-bold text-background outline-none",
      "transition-transform duration-300 hover:-translate-y-0.5 focus-visible:-translate-y-0.5 active:scale-[0.97]",
      "shadow-[0_0_24px_-6px_hsl(var(--accent-lime)/0.7)] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      EASE_CLASS,
      size === "lg" ? "px-8 py-4 text-lg" : "px-5 py-2.5 text-[15px]",
      className
    )}
  >
    {/* Gradient sweep */}
    <span
      aria-hidden="true"
      className={cn(
        "absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent transition-transform duration-700 motion-reduce:hidden",
        EASE_CLASS,
        "group-hover:translate-x-full group-focus-visible:translate-x-full"
      )}
    />
    <span className="relative">Let's Talk</span>
    <ArrowUpRight
      aria-hidden="true"
      className={cn(
        "relative transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-focus-visible:-translate-y-0.5 group-focus-visible:translate-x-0.5",
        EASE_CLASS,
        size === "lg" ? "h-5 w-5" : "h-4 w-4"
      )}
    />
  </Link>
);

const ScrollProgress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-accent-lime"
      style={{ scaleX }}
    />
  );
};

const Navigation = () => {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focusVisibleWithin, setFocusVisibleWithin] = useState(false);
  const [spy, setSpy] = useState<"home" | "about" | "contact">("home");
  const headerRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const lastY = useRef(0);

  // Hide on scroll down, show on scroll up; shrink once the page has moved.
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    const diff = y - lastY.current;
    setScrolled(y > 40);
    if (y < 80) setHidden(false);
    else if (diff > 6) setHidden(true);
    else if (diff < -4) setHidden(false);
    lastY.current = y;
  });

  // Scroll-spy (Home only): which of the page's sections is crossing the middle of the viewport.
  useEffect(() => {
    if (pathname !== "/") return;
    const targets = (["about", "contact"] as const)
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!targets.length) return;
    const inBand = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) inBand.add(entry.target.id);
          else inBand.delete(entry.target.id);
        });
        setSpy(inBand.has("contact") ? "contact" : inBand.has("about") ? "about" : "home");
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      setSpy("home");
    };
  }, [pathname]);

  // Close the mobile menu on navigation or when growing past the mobile breakpoint.
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => mq.matches && setMenuOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Mobile menu: lock body scroll, close on Esc, keep Tab inside the header + overlay.
  useEffect(() => {
    if (!menuOpen) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        burgerRef.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = [
        ...(headerRef.current?.querySelectorAll<HTMLElement>("a[href], button") ?? []),
        ...(overlayRef.current?.querySelectorAll<HTMLElement>("a[href], button") ?? []),
      ].filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const activeKey: NavKey | null =
    pathname === "/"
      ? spy === "about"
        ? "about"
        : spy === "contact"
          ? null
          : "home"
      : (navItems.find((item) => item.path === pathname)?.key ?? null);
  const currentFor = (key: NavKey): "page" | "location" | undefined =>
    activeKey !== key ? undefined : navItems.find((i) => i.key === key)?.path === pathname ? "page" : "location";

  const handleLinkClick = (e: ReactMouseEvent<HTMLAnchorElement>, path: string) => {
    setMenuOpen(false);
    if (path === pathname) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // "Let's Talk": scroll to the form if we're already on /contact, otherwise go there (the page scrolls to the hash).
  const handleTalkClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    setMenuOpen(false);
    if (pathname === TALK_PATH) {
      e.preventDefault();
      document.getElementById(TALK_HASH)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const shouldHide = hidden && !menuOpen && !focusVisibleWithin;

  return (
    <>
      <ScrollProgress />

      <motion.header
        ref={headerRef}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))]"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: shouldHide ? 0 : 1, y: shouldHide ? -110 : 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        onFocusCapture={(e) => setFocusVisibleWithin(e.target.matches(":focus-visible"))}
        onBlurCapture={(e) => {
          if (!headerRef.current?.contains(e.relatedTarget as Node | null)) setFocusVisibleWithin(false);
        }}
      >
        <nav
          aria-label="Main"
          className={cn(
            "pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-full border border-white/10 px-3 md:w-auto md:max-w-none md:justify-start md:gap-1",
            "transition-[padding,background-color,box-shadow,backdrop-filter] duration-500",
            EASE_CLASS,
            scrolled
              ? "bg-background/95 md:bg-background/80 py-1.5 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
              : "bg-background/90 md:bg-background/50 py-2.5 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md"
          )}
        >
          {/* Logo */}
          <Link
            to="/"
            onClick={(e) => handleLinkClick(e, "/")}
            aria-label="Ajinkya — home"
            className="group mr-1 flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-3 outline-none transition-transform duration-300 hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-accent-lime/70 md:mr-3"
          >
            <img src={logoImage} alt="" width={32} height={32} className="h-8 w-auto" />
            <span className="text-[15px] font-bold tracking-wide text-foreground">Ajinkya</span>
          </Link>

          {/* Desktop links */}
          <motion.ul
            className="m-0 hidden list-none items-center gap-1 p-0 md:flex"
            variants={listVariants}
            initial="hidden"
            animate="visible"
          >
            {navItems.map((item) => (
              <motion.li key={item.key} variants={itemVariants}>
                <Magnetic>
                  <DesktopLink
                    label={item.label}
                    to={item.path}
                    active={activeKey === item.key}
                    current={currentFor(item.key)}
                    onClick={(e) => handleLinkClick(e, item.path)}
                  />
                </Magnetic>
              </motion.li>
            ))}
          </motion.ul>

          <motion.div className="ml-3 hidden md:block" variants={itemVariants} initial="hidden" animate="visible" transition={{ delay: 0.55 }}>
            <Magnetic>
              <TalkButton onClick={handleTalkClick} />
            </Magnetic>
          </motion.div>

          {/* Mobile menu button: three bars that morph into an X */}
          <button
            ref={burgerRef}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="relative h-11 w-11 rounded-full outline-none transition-colors duration-300 hover:bg-accent-lime/15 focus-visible:bg-accent-lime/15 focus-visible:ring-2 focus-visible:ring-accent-lime/70 md:hidden"
          >
            {[
              { y: -6, rotate: 45 },
              { y: 0, rotate: 0 },
              { y: 6, rotate: -45 },
            ].map((bar, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 -ml-[10px] -mt-px block h-0.5 w-5 rounded-full bg-foreground"
                initial={false}
                animate={{
                  y: menuOpen ? 0 : bar.y,
                  rotate: menuOpen ? bar.rotate : 0,
                  opacity: i === 1 && menuOpen ? 0 : 1,
                  scaleX: i === 1 && menuOpen ? 0.2 : 1,
                }}
                transition={{ duration: 0.4, ease: EASE }}
              />
            ))}
          </button>
        </nav>
      </motion.header>

      {/* Full-screen mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="mobile-menu"
            ref={overlayRef}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-background px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[calc(6.5rem+env(safe-area-inset-top))] md:hidden"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <nav aria-label="Mobile" className="flex flex-1 flex-col justify-center">
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {navItems.map((item) => {
                  const active = activeKey === item.key;
                  return (
                    <motion.li key={item.key} variants={overlayItemVariants}>
                      <Link
                        to={item.path}
                        onClick={(e) => handleLinkClick(e, item.path)}
                        aria-current={currentFor(item.key)}
                        className={cn(
                          "group flex items-center gap-4 rounded-2xl py-3 text-5xl tracking-tight outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-accent-lime/70",
                          active ? "font-bold text-accent-lime" : "font-medium text-foreground/80 hover:text-accent-lime focus-visible:text-accent-lime"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full bg-accent-lime transition-transform duration-300",
                            EASE_CLASS,
                            active ? "scale-100" : "scale-0 group-hover:scale-100 group-focus-visible:scale-100"
                          )}
                        />
                        {item.label}
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
            </nav>

            <motion.div variants={overlayItemVariants} className="pt-8">
              <TalkButton onClick={handleTalkClick} size="lg" className="w-full" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navigation;
