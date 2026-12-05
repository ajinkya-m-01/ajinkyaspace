/**
 * Projects data layer: fetches from the existing API and normalises it.
 * Nothing is hardcoded here — every project, category and count comes from the API.
 */

export const API_URL = import.meta.env.VITE_API_URL || "https://portfolio-master-l7rq.onrender.com";

export interface Project {
  id: string;
  title: string;
  category: string;
  url: string;
  image: string;
  isMobileApp: boolean;
  /** Optional API flag. When absent, the first projects are featured instead. */
  featured: boolean;
}

interface ApiProject {
  _id?: string;
  id?: string | number;
  title?: unknown;
  category?: unknown;
  url?: unknown;
  image?: unknown;
  isMobileApp?: unknown;
  status?: unknown;
  featured?: unknown;
  order?: unknown;
}

/** Display order preference for known categories; anything else follows in first-seen order. */
const CATEGORY_ORDER = [
  "Corporate & Business",
  "E-commerce & Products",
  "Education & Learning",
  "AI Data & Tech",
  "Gaming & Entertainment",
  "Travel & Lifestyle",
  "CMS & Demo Sites",
];

const tidy = (value: string) => value.replace(/\s+/g, " ").trim();
const categoryKey = (name: string) => tidy(name).replace(/[^\w\s&]/g, "").toLowerCase();

export async function fetchActiveProjects(signal?: AbortSignal): Promise<Project[]> {
  const response = await fetch(`${API_URL}/api/projects?status=active`, { signal });
  if (!response.ok) throw new Error("Failed to fetch projects");

  const payload: { data?: ApiProject[] } = await response.json();
  const raw = Array.isArray(payload.data) ? payload.data : [];

  // Canonical display name per category (case/emoji-insensitive match, first spelling wins).
  const names = new Map<string, string>();

  const items = raw
    // Only "active" projects are ever shown, even if the API returns others.
    .filter((p) => p && p.status === "active" && typeof p.title === "string" && typeof p.image === "string")
    .map((p, index) => {
      const title = tidy(p.title as string);
      const category = tidy(typeof p.category === "string" && p.category ? p.category : "Other");
      const key = categoryKey(category);
      if (!names.has(key)) names.set(key, category);
      return {
        project: {
          id: String(p._id ?? p.id ?? `${title}-${index}`),
          title,
          category: names.get(key) as string,
          url: typeof p.url === "string" ? p.url : "",
          image: p.image as string,
          isMobileApp: p.isMobileApp === true,
          featured: p.featured === true,
        } satisfies Project,
        order: typeof p.order === "number" ? p.order : index,
        index,
      };
    })
    .filter(({ project }) => project.title && project.image);

  return items.sort((a, b) => a.order - b.order || a.index - b.index).map(({ project }) => project);
}

/** Category names ordered by preference, then first appearance. */
export function orderedCategories(projects: Project[]): string[] {
  const seen = [...new Set(projects.map((p) => p.category))];
  const rank = (name: string) => {
    const i = CATEGORY_ORDER.findIndex((c) => categoryKey(c) === categoryKey(name));
    return i === -1 ? CATEGORY_ORDER.length + seen.indexOf(name) : i;
  };
  return seen.sort((a, b) => rank(a) - rank(b));
}

/** Returns the URL only if it is a plain http(s) link (blocks javascript:, data:, etc.). */
export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function hostOf(value: string): string {
  const safe = safeHttpUrl(value);
  return safe ? new URL(safe).hostname.replace(/^www\./, "") : "";
}

/** Cloudinary delivers right-sized, modern-format images through URL transforms. */
function optimizeImage(url: string, width: number): string {
  const match = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+)$/);
  return match ? `${match[1]}f_auto,q_auto,c_limit,w_${width}/${match[2]}` : url;
}

export function imageSources(url: string, widths: number[]): { src: string; srcSet?: string } {
  const variants = widths.map((w) => [optimizeImage(url, w), w] as const);
  if (variants.every(([u]) => u === url)) return { src: url };
  return {
    src: variants[Math.floor(variants.length / 2)][0],
    srcSet: variants.map(([u, w]) => `${u} ${w}w`).join(", "),
  };
}
