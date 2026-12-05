export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  description: string;
}

// Newest first.
export const experiences: ExperienceItem[] = [
  {
    role: "Software Developer & Cybersecurity",
    company: "Rivedix",
    period: "2026 — Present",
    description:
      "Building software with a focus on cybersecurity, applying secure development practices to the products I work on.",
  },
  {
    role: "MERN Stack Developer",
    company: "Abhi Group of Companies",
    period: "April — June 2026",
    description:
      "MERN stack development: building web application features across the React front end and the Node.js, Express and MongoDB back end.",
  },
  {
    role: "Junior Product Developer Intern",
    company: "Vulnuris Security Solutions LLP",
    period: "Nov 2025 — Jan 2026",
    description: "Developed security-focused products and gained hands-on experience with full-stack development practices.",
  },
];
