/**
 * Single source of truth for the owner's identity.
 * Imported by the app AND by vite.config.ts (which injects it into index.html),
 * so keep this file dependency-free.
 */
export const SITE = {
  name: "Ajinkya Mhetre",
  firstName: "Ajinkya",
  lastName: "Mhetre",
  initials: "AM",
  /** Short role shown in the intro. */
  role: "Full Stack Developer",
  location: "Pune, India",
  url: "https://ajinkyaspace.online",
  title: "Ajinkya Mhetre — Full-Stack Developer & UI Designer | Pune, India",
  description:
    "Ajinkya Mhetre is a Full-Stack Developer and UI Designer based in Pune, India. Specializing in React, Node.js, TypeScript and building clean, scalable digital experiences with the MERN stack.",
  /** Visible, crawlable intro paragraph baked into index.html. */
  summary:
    "I build fast, scalable and immersive web applications with React, Node.js and TypeScript, merging creativity with engineering precision.",
} as const;
