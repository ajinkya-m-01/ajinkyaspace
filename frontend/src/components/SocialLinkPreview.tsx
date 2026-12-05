import {
  FocusEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  Variants,
} from "framer-motion";
import { ExternalLink, Loader2, MapPin, Link as LinkIcon, ShieldCheck } from "lucide-react";
import { getStoredProfile, SocialPlatform } from "../data/socialProfiles";
import { EASE } from "@/lib/motion";

interface ProfileData {
  name: string;
  username: string;
  bio: string;
  avatar: string;
  banner?: string;
  headline?: string;
  pronouns?: string;
  verified?: boolean;
  location?: string;
  followers?: string;
  connections?: string;
  profileUrl?: string;
  platform: string;
}

interface SocialLinkPreviewProps {
  href: string;
  label: string;
  children: React.ReactNode;
  className?: string;
  position?: "top" | "right" | "left";
}

// Extract platform and username from URL
const parseProfileUrl = (url: string): { platform: string; username: string } | null => {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    const pathname = urlObj.pathname;

    if (hostname.includes("linkedin.com")) {
      const match = pathname.match(/\/in\/([^\/\?]+)/);
      return match ? { platform: "linkedin", username: match[1] } : null;
    }

    if (hostname.includes("github.com")) {
      const match = pathname.match(/^\/([^\/\?]+)/);
      return match && match[1] ? { platform: "github", username: match[1] } : null;
    }

    if (hostname.includes("wa.me") || hostname.includes("whatsapp.com")) {
      const match = pathname.match(/\/(\d+)/);
      return match ? { platform: "whatsapp", username: match[1] } : null;
    }

    if (hostname.includes("twitter.com") || hostname.includes("x.com")) {
      const match = pathname.match(/^\/([^\/\?]+)/);
      return match && match[1] ? { platform: "twitter", username: match[1] } : null;
    }

    if (hostname.includes("instagram.com")) {
      const match = pathname.match(/^\/([^\/\?]+)/);
      return match && match[1] ? { platform: "instagram", username: match[1] } : null;
    }

    return null;
  } catch {
    return null;
  }
};

// Platform-specific colors and styling
const platformStyles: Record<string, { gradient: string; accent: string; icon: string }> = {
  linkedin: {
    gradient: "from-[#0077B5] to-[#00A0DC]",
    accent: "#0077B5",
    icon: "",
  },
  github: {
    gradient: "from-[#24292e] to-[#586069]",
    accent: "#24292e",
    icon: "🐙",
  },
  whatsapp: {
    gradient: "from-[#25D366] to-[#128C7E]",
    accent: "#25D366",
    icon: "💬",
  },
  twitter: {
    gradient: "from-[#1DA1F2] to-[#0d8bd9]",
    accent: "#1DA1F2",
    icon: "🐦",
  },
  instagram: {
    gradient: "from-[#833AB4] via-[#FD1D1D] to-[#F77737]",
    accent: "#E1306C",
    icon: "📸",
  },
};

// Open: fade + slide + scale on a spring, then children stagger in. Close: quick fade.
const SPRING = { type: "spring" as const, stiffness: 260, damping: 24 };
const SHIFT_SPRING = { stiffness: 260, damping: 28, mass: 0.6 };
const TILT_SPRING = { stiffness: 180, damping: 22, mass: 0.4 };
const MAX_TILT_DEG = 5; // pointer offset is in [-0.5, 0.5], so the card tilts at most ±2.5°
const VIEWPORT_MARGIN = 8;

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

const photoVariants: Variants = {
  hidden: { opacity: 0, scale: 0.6 },
  visible: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 20 } },
};

const bannerImageVariants: Variants = {
  hidden: { scale: 1.08 },
  visible: { scale: 1, transition: { duration: 1.1, ease: EASE } },
};

const SocialLinkPreview = ({ href, label, children, className = "", position = "top" }: SocialLinkPreviewProps) => {
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerInsideRef = useRef(false);
  const preloadedRef = useRef(false);
  const cardId = useId();

  // Tilt (mouse only) and viewport-clamp shift, both spring-driven.
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, TILT_SPRING);
  const rotateY = useSpring(tiltY, TILT_SPRING);
  const shiftTarget = useMotionValue(0);
  const shiftX = useSpring(shiftTarget, SHIFT_SPRING);
  const arrowX = useTransform(shiftX, (v) => -v); // cancels the shift so the arrow stays on the label
  const shiftYTarget = useMotionValue(0);
  const shiftY = useSpring(shiftYTarget, SHIFT_SPRING);
  const arrowY = useTransform(shiftY, (v) => -v);
  const tiltEnabled = !isTouchDevice && !reduceMotion;

  // Get initials from name
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Touch = no hover capability. (Checking the media query, not "ontouchstart", so hybrid laptops keep hover.)
  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setIsTouchDevice(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Fetch profile data
  const fetchProfileData = useCallback(async () => {
    const parsed = parseProfileUrl(href);
    if (!parsed) {
      setError(true);
      return;
    }

    setLoading(true);
    setError(false);
    setAvatarError(false);

    try {
      const { platform, username } = parsed;

      // First, check for stored profile data
      const storedProfile = getStoredProfile(username, platform as SocialPlatform);
      if (storedProfile) {
        setProfileData({
          ...storedProfile,
          platform,
        });
        setLoading(false);
        return;
      }

      // GitHub has a public API we can use
      if (platform === "github") {
        const response = await fetch(`https://api.github.com/users/${username}`);
        if (response.ok) {
          const data = await response.json();
          setProfileData({
            name: data.name || data.login,
            username: `@${data.login}`,
            bio: data.bio || "Check out my repositories and contributions",
            avatar: data.avatar_url,
            location: data.location,
            followers: `${data.followers} followers`,
            platform,
          });
          setLoading(false);
          return;
        }
      }

      // For other platforms, create a preview based on URL info
      // These platforms don't have public APIs, so we show platform-appropriate preview
      const platformPreviews: Record<string, Omit<ProfileData, "platform">> = {
        linkedin: {
          name: username.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
          username: `linkedin.com/in/${username}`,
          bio: "View professional profile and connect",
          avatar: "",
        },
        whatsapp: {
          name: "WhatsApp",
          username: `+${username}`,
          bio: "Start a conversation directly",
          avatar: "",
        },
        twitter: {
          name: username,
          username: `@${username}`,
          bio: "View tweets and follow on X",
          avatar: "",
        },
        instagram: {
          name: username,
          username: `@${username}`,
          bio: "View photos and follow",
          avatar: "",
        },
      };

      const preview = platformPreviews[platform];
      if (preview) {
        setProfileData({ ...preview, platform });
      } else {
        setError(true);
      }
    } catch (err) {
      console.error("Failed to fetch profile:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [href]);

  const clearTimers = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
    hoverTimeoutRef.current = null;
    leaveTimeoutRef.current = null;
  };

  // Warm the browser cache for the card images so the card opens without a flash.
  const preloadImages = useCallback(() => {
    if (preloadedRef.current) return;
    const parsedUrl = parseProfileUrl(href);
    const stored = parsedUrl && getStoredProfile(parsedUrl.username, parsedUrl.platform as SocialPlatform);
    if (!stored) return;
    preloadedRef.current = true;
    [stored.avatar, stored.banner].forEach((src) => {
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }, [href]);

  const openCard = useCallback(() => {
    clearTimers();
    setIsOpen(true);
    if (!profileData && !loading) fetchProfileData();
  }, [profileData, loading, fetchProfileData]);

  const closeCard = useCallback(() => {
    clearTimers();
    setIsOpen(false);
    tiltX.set(0);
    tiltY.set(0);
  }, [tiltX, tiltY]);

  // Short delay so the pointer can travel between the label and the card.
  const scheduleClose = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = null;
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
    leaveTimeoutRef.current = setTimeout(closeCard, 150);
  };

  const handleLinkMouseEnter = () => {
    if (isTouchDevice) return;
    pointerInsideRef.current = true;
    preloadImages();
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    // Small delay to avoid flicker when the pointer just passes over.
    hoverTimeoutRef.current = setTimeout(openCard, 200);
  };

  const handleLinkMouseLeave = () => {
    if (isTouchDevice) return;
    pointerInsideRef.current = false;
    scheduleClose();
  };

  const handleCardMouseEnter = () => {
    pointerInsideRef.current = true;
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
  };

  const handleCardMouseLeave = () => {
    pointerInsideRef.current = false;
    tiltX.set(0);
    tiltY.set(0);
    scheduleClose();
  };

  // Keyboard: open on focus (only :focus-visible, so a tap/click doesn't pre-empt tap-to-open).
  const handleLinkFocus = (e: FocusEvent<HTMLAnchorElement>) => {
    preloadImages();
    if (e.currentTarget.matches(":focus-visible")) openCard();
  };

  const handleContainerBlur = (e: FocusEvent<HTMLSpanElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && containerRef.current?.contains(next)) return;
    if (pointerInsideRef.current) return;
    closeCard();
  };

  // Touch: the first tap opens the card, a second tap on the label follows the link.
  const handleLinkClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (isTouchDevice && !isOpen) {
      e.preventDefault();
      preloadImages();
      openCard();
    }
  };

  // Tilt toward the cursor. Measured on the untilted wrapper so the maths doesn't feed back.
  const handleCardPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || e.pointerType !== "mouse" || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    tiltY.set(Math.max(-0.5, Math.min(0.5, px)) * MAX_TILT_DEG);
    tiltX.set(-Math.max(-0.5, Math.min(0.5, py)) * MAX_TILT_DEG);
  };

  // Esc closes (and returns focus to the label if it was inside the card).
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (containerRef.current?.contains(document.activeElement) && document.activeElement !== linkRef.current) {
        linkRef.current?.focus({ preventScroll: true });
      }
      closeCard();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) closeCard();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen, closeCard]);

  // Keep the card inside the viewport; the arrow counter-shifts to keep pointing at the label.
  // "top" clamps horizontally, "left"/"right" clamp vertically.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const vertical = position !== "top";
    let first = true;
    const measure = () => {
      const link = linkRef.current;
      const wrapper = wrapperRef.current;
      if (!link || !wrapper) return;
      const linkRect = link.getBoundingClientRect();
      const viewport = vertical ? document.documentElement.clientHeight : document.documentElement.clientWidth;
      const size = vertical ? wrapper.offsetHeight : wrapper.offsetWidth;
      const center = vertical ? linkRect.top + linkRect.height / 2 : linkRect.left + linkRect.width / 2;
      const desired = center - size / 2;
      const clamped = Math.min(Math.max(desired, VIEWPORT_MARGIN), viewport - VIEWPORT_MARGIN - size);
      const maxShift = size / 2 - 24; // arrow must stay on the card
      const shift = Math.max(-maxShift, Math.min(maxShift, Math.round(clamped - desired)));
      const [target, spring] = vertical ? [shiftYTarget, shiftY] : [shiftTarget, shiftX];
      target.set(shift);
      if (first) spring.jump(shift); // no slide on the opening frame
      first = false;
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpen, position, shiftTarget, shiftX, shiftYTarget, shiftY]);

  // Reset image error state whenever the profile changes.
  useEffect(() => {
    setAvatarError(false);
    setBannerError(false);
  }, [profileData]);

  // Cleanup timeouts
  useEffect(() => clearTimers, []);

  const parsed = parseProfileUrl(href);
  const platform = parsed?.platform || "default";
  const styles = platformStyles[platform] || platformStyles.github;
  const isRight = position === "right";
  const isLeft = position === "left";
  const isSide = isRight || isLeft;
  const showBannerImage = !!profileData?.banner && !bannerError;
  const stats = [profileData?.followers, profileData?.connections].filter(Boolean) as string[];
  const subtitle = profileData?.headline ?? profileData?.username;

  const cardVariants: Variants = {
    hidden: { opacity: 0, y: isSide ? 0 : 12, x: isRight ? -12 : isLeft ? 12 : 0, scale: 0.96 },
    visible: {
      opacity: 1,
      y: 0,
      x: 0,
      scale: 1,
      transition: { ...SPRING, opacity: { duration: 0.3, ease: EASE }, delayChildren: 0.08, staggerChildren: 0.05 },
    },
    exit: { opacity: 0, transition: { duration: 0.15, ease: "easeOut" } },
  };

  return (
    <span ref={containerRef} className="relative inline-block" onBlur={handleContainerBlur}>
      <a
        ref={linkRef}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? cardId : undefined}
        onMouseEnter={handleLinkMouseEnter}
        onMouseLeave={handleLinkMouseLeave}
        onFocus={handleLinkFocus}
        onClick={handleLinkClick}
      >
        {children}
      </a>

      <AnimatePresence>
        {isOpen && (
          // Plain wrapper owns positioning (CSS transforms); the motion layers inside own the animation.
          // Its padding bridges the gap to the label so the pointer never "falls off" in between.
          <div
            key="card"
            ref={wrapperRef}
            id={cardId}
            role="dialog"
            aria-label={`${label} profile preview`}
            className={`absolute z-50 w-72 max-w-[92vw] ${
              isRight
                ? "left-full top-1/2 -translate-y-1/2 pl-3"
                : isLeft
                  ? "right-full top-1/2 -translate-y-1/2 pr-3"
                  : "bottom-full left-1/2 -translate-x-1/2 pb-3"
            }`}
            onMouseEnter={handleCardMouseEnter}
            onMouseLeave={handleCardMouseLeave}
            onPointerMove={handleCardPointerMove}
          >
            <motion.div style={{ x: shiftX, y: shiftY }}>
              <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                style={{
                  rotateX: tiltEnabled ? rotateX : 0,
                  rotateY: tiltEnabled ? rotateY : 0,
                  transformPerspective: 900,
                }}
                className="group/card relative"
              >
                {/* Arrow pointer: sits on the label, springs with the viewport shift */}
                <div
                  className={`pointer-events-none absolute h-4 w-4 ${
                    isRight ? "-left-2 top-1/2 -mt-2" : isLeft ? "-right-2 top-1/2 -mt-2" : "-bottom-2 left-1/2 -ml-2"
                  }`}
                >
                  <motion.div className="h-4 w-4" style={{ x: isSide ? 0 : arrowX, y: isSide ? arrowY : 0 }}>
                    <div
                      className={`h-4 w-4 rotate-45 bg-background border-border/30 ${
                        isRight ? "border-l border-b" : isLeft ? "border-t border-r" : "border-r border-b"
                      }`}
                    />
                  </motion.div>
                </div>

                {/* Hover glow (opacity only) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
                  style={{
                    boxShadow:
                      "0 0 0 1px hsl(var(--accent-lime) / 0.4), 0 0 36px -6px hsl(var(--accent-lime) / 0.35)",
                  }}
                />

                <div className="relative overflow-hidden rounded-xl border border-border/30 bg-background shadow-2xl backdrop-blur-xl">
                  {/* Header: banner image, or the platform gradient as a fallback */}
                  {showBannerImage ? (
                    <div className="relative aspect-[4/1] w-full overflow-hidden bg-muted">
                      <motion.img
                        src={profileData!.banner}
                        alt={`${profileData!.name} LinkedIn banner`}
                        width={1400}
                        height={350}
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover"
                        variants={bannerImageVariants}
                        onError={() => setBannerError(true)}
                      />
                      {!reduceMotion && (
                        <motion.div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              "linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.22) 50%, transparent 62%)",
                          }}
                          initial={{ x: "-120%" }}
                          animate={{ x: "120%" }}
                          transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
                        />
                      )}
                    </div>
                  ) : (
                    <div className={`relative h-16 overflow-hidden bg-gradient-to-r ${styles.gradient}`}>
                      <div className="absolute inset-0 bg-black/10" />
                      {styles.icon && (
                        <div className="absolute right-2 top-2 text-2xl opacity-80">{styles.icon}</div>
                      )}
                    </div>
                  )}

                  {/* Profile content */}
                  <div className="relative px-4 pb-4">
                    {loading ? (
                      <div className="flex flex-col items-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        <p className="mt-2 text-xs text-muted-foreground">Loading profile...</p>
                      </div>
                    ) : error ? (
                      <div className="flex flex-col items-center py-6">
                        <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                          <LinkIcon className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Click to visit profile</p>
                      </div>
                    ) : profileData ? (
                      <>
                        {/* Avatar, overlapping the header */}
                        <motion.div
                          variants={photoVariants}
                          whileHover={reduceMotion ? undefined : { scale: 1.06 }}
                          className="group/photo relative -mt-8 h-16 w-16 rounded-full"
                        >
                          {profileData.avatar && !avatarError ? (
                            <img
                              src={profileData.avatar}
                              alt={`${profileData.name} profile photo`}
                              width={64}
                              height={64}
                              loading="eager"
                              decoding="async"
                              className="h-16 w-16 rounded-full border-4 border-background bg-muted object-cover shadow-lg"
                              onError={() => setAvatarError(true)}
                            />
                          ) : (
                            <div
                              className={`flex h-16 w-16 items-center justify-center rounded-full border-4 border-background bg-gradient-to-br shadow-lg ${styles.gradient}`}
                            >
                              <span className="text-lg font-semibold text-white">
                                {getInitials(profileData.name)}
                              </span>
                            </div>
                          )}
                          {/* One-off ring pulse when the card opens */}
                          {!reduceMotion && (
                            <motion.span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent-lime"
                              initial={{ opacity: 0, scale: 1 }}
                              animate={{ opacity: [0, 0.7, 0], scale: [1, 1.12, 1.5] }}
                              transition={{ duration: 0.9, delay: 0.45, ease: EASE }}
                            />
                          )}
                          {/* Lime glow ring on hover (opacity only) */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover/photo:opacity-100"
                            style={{
                              boxShadow:
                                "0 0 0 2px hsl(var(--accent-lime)), 0 0 18px hsl(var(--accent-lime) / 0.55)",
                            }}
                          />
                        </motion.div>

                        {/* Name, verified badge, pronouns */}
                        <motion.div variants={itemVariants} className="mt-3 flex flex-wrap items-center gap-x-1.5">
                          <h4 className="text-base font-semibold leading-tight text-foreground">
                            {profileData.name}
                          </h4>
                          {profileData.verified && (
                            <span role="img" aria-label="Verified" className="inline-flex">
                              <ShieldCheck className="h-4 w-4 text-accent-lime" aria-hidden="true" />
                            </span>
                          )}
                          {profileData.pronouns && (
                            <span className="text-xs font-normal text-muted-foreground">
                              · {profileData.pronouns}
                            </span>
                          )}
                        </motion.div>

                        {subtitle && (
                          <motion.p variants={itemVariants} className="mt-0.5 text-sm text-foreground/80">
                            {subtitle}
                          </motion.p>
                        )}

                        {profileData.bio && (
                          <motion.p
                            variants={itemVariants}
                            className="mt-2 line-clamp-2 text-xs leading-relaxed text-foreground/70"
                          >
                            {profileData.bio}
                          </motion.p>
                        )}

                        {profileData.location && (
                          <motion.p
                            variants={itemVariants}
                            className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"
                          >
                            <MapPin className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
                            <span className="truncate">{profileData.location}</span>
                          </motion.p>
                        )}

                        {stats.length > 0 && (
                          <motion.p variants={itemVariants} className="mt-1.5 text-xs text-accent-lime">
                            {stats.join(" · ")}
                          </motion.p>
                        )}

                        {/* View profile button */}
                        <motion.div variants={itemVariants} className="mt-4 border-t border-border/20 pt-4">
                          <a
                            href={profileData.profileUrl ?? href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group/btn relative flex items-center justify-center gap-2 overflow-hidden min-h-11 rounded-lg border border-accent-lime/50 bg-accent-lime/10 px-4 py-2.5 text-sm font-medium text-accent-lime transition-[color,transform] duration-300 ease-out hover:text-background focus-visible:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-lime focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97]"
                          >
                            {/* Gradient slides across on hover/focus */}
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 -translate-x-full bg-gradient-to-r from-accent-lime via-[hsl(68_91%_72%)] to-accent-lime transition-transform duration-500 ease-smooth group-hover/btn:translate-x-0 group-focus-visible/btn:translate-x-0"
                            />
                            <span className="relative">View {label} Profile</span>
                            <ExternalLink
                              aria-hidden="true"
                              className="relative h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5 group-focus-visible/btn:-translate-y-0.5 group-focus-visible/btn:translate-x-0.5"
                            />
                          </a>
                        </motion.div>
                      </>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </span>
  );
};

export default SocialLinkPreview;

