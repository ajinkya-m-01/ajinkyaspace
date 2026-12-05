/**
 * Hero portrait sources. Files live in /public so their URLs are stable and
 * index.html can <link rel="preload"> the exact same candidates the <picture> picks.
 */
const DIR = "/images/hero";

export const HERO_IMAGES = {
  desktop: {
    media: "(min-width: 768px)",
    sizes: "55vw",
    webp: [
      { src: `${DIR}/portrait-nobg-640.webp`, w: 640 },
      { src: `${DIR}/portrait-nobg-1024.webp`, w: 1024 },
    ],
  },
  mobile: {
    media: "(max-width: 767px)",
    sizes: "100vw",
    webp: [
      { src: `${DIR}/about-photo-480.webp`, w: 480 },
      { src: `${DIR}/about-photo-853.webp`, w: 853 },
    ],
  },
} as const;

export const toSrcSet = (list: readonly { src: string; w: number }[]) =>
  list.map(({ src, w }) => `${src} ${w}w`).join(", ");

/** Marker used to find the real, visible hero <img> in the DOM. */
export const HERO_IMG_ATTR = "data-hero-image";

/**
 * Resolves once the visible hero <img> has loaded and is decoded.
 * Never rejects. Reuses the element the page already renders, so no second download.
 */
export async function decodeHeroImage(): Promise<void> {
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      let tries = 0;
      const find = () => {
        const el = document.querySelector<HTMLImageElement>(`img[${HERO_IMG_ATTR}]`);
        if (el) return resolve(el);
        if (++tries > 120) return resolve(null); // ~2 s of frames
        requestAnimationFrame(find);
      };
      find();
    });
    if (!img) return;
    if (!img.complete) {
      await new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    }
    if (img.decode) await img.decode();
  } catch {
    /* decode can reject for broken/cross-origin images; treat as done */
  }
}

/** Resolves once the Ubuntu faces the intro and hero use are loaded. */
export async function loadFonts(): Promise<void> {
  try {
    if (!("fonts" in document)) return;
    // The font stylesheet is attached asynchronously (preload → stylesheet swap),
    // so document.fonts.ready alone can resolve before any face is registered.
    const hasUbuntu = () => Array.from(document.fonts).some((f) => f.family.replace(/["']/g, "") === "Ubuntu");
    await new Promise<void>((resolve) => {
      const started = performance.now();
      const poll = () => (hasUbuntu() || performance.now() - started > 900 ? resolve() : setTimeout(poll, 40));
      poll();
    });
    await Promise.all([document.fonts.load("300 1em Ubuntu"), document.fonts.load("400 1em Ubuntu")]);
    await document.fonts.ready;
  } catch {
    /* ignore */
  }
}
