/**
 * TECH STACK DATA — the only file you need to edit to change the section.
 *
 * Add / remove / reorder skills in `skills` below. Each skill has:
 *   name         label shown on the chip
 *   category     one of the CategoryId values
 *   icon         brand("#officialHex", ReactIcon) -> real logo, grey until hover
 *                line(LucideIcon)                 -> clean lime line icon (concepts)
 *   description  short text shown in the hover / focus / tap tooltip
 */
import type { IconType } from "react-icons";
import type { LucideIcon } from "lucide-react";
import {
  SiReact,
  SiNodedotjs,
  SiExpress,
  SiPython,
  SiJavascript,
  SiMongodb,
  SiMysql,
  SiGit,
  SiGithub,
  SiNginx,
  SiLinux,
  SiLaravel,
  SiN8N,
} from "react-icons/si";
import { FaJava } from "react-icons/fa";
import {
  Code2,
  ShieldCheck,
  Terminal,
  Plug,
  Wrench,
  Database,
  Palette,
  UserCheck,
  KeyRound,
  Users,
  Lock,
  Smartphone,
  FileSearch,
  Globe,
  Network,
  Server,
  SquareTerminal,
  TerminalSquare,
  Webhook,
  FlaskConical,
  Puzzle,
  ArrowLeftRight,
  Sparkles,
  Workflow,
  Bug,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type CategoryId = "development" | "security" | "linux" | "apis" | "tools";

export type SkillIcon =
  | { kind: "brand"; Icon: IconType; color: string }
  | { kind: "line"; Icon: LucideIcon };

export interface Skill {
  name: string;
  category: CategoryId;
  icon: SkillIcon;
  description: string;
}

export interface Category {
  id: CategoryId;
  /** Card title */
  title: string;
  /** Short label used on the filter tabs */
  tabLabel: string;
  icon: LucideIcon;
  /** Featured card is rendered larger (full width on desktop) */
  featured?: boolean;
}

/* Icon helpers */
const brand = (color: string, Icon: IconType): SkillIcon => ({ kind: "brand", Icon, color });
const line = (Icon: LucideIcon): SkillIcon => ({ kind: "line", Icon });

/* ------------------------------------------------------------------ */
/* Section copy                                                        */
/* ------------------------------------------------------------------ */

export const techStackContent = {
  label: "Skills & Expertise",
  title: "Tech Stack",
  subtitle: "Full-stack development with a strong focus on security, Linux and API integrations.",
  softSkillsLabel: "Soft Skills",
};

/* ------------------------------------------------------------------ */
/* Categories (order = order of cards and filter tabs)                  */
/* ------------------------------------------------------------------ */

export const categories: Category[] = [
  { id: "development", title: "Development", tabLabel: "Development", icon: Code2, featured: true },
  { id: "security", title: "Security & Web Security", tabLabel: "Security", icon: ShieldCheck },
  { id: "linux", title: "Linux & Networking", tabLabel: "Linux & Networking", icon: Terminal },
  { id: "apis", title: "APIs & Integrations", tabLabel: "APIs", icon: Plug },
  { id: "tools", title: "Tools & Databases", tabLabel: "Tools", icon: Wrench },
];

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export const skills: Skill[] = [
  /* Development */
  { name: "Python", category: "development", icon: brand("#3776AB", SiPython), description: "Scripting, automation & backend logic" },
  { name: "JavaScript", category: "development", icon: brand("#F7DF1E", SiJavascript), description: "Modern ES6+ for web and server" },
  { name: "Java", category: "development", icon: brand("#E76F00", FaJava), description: "Object-oriented, strongly typed apps" },
  { name: "SQL", category: "development", icon: line(Database), description: "Querying and modelling relational data" },
  { name: "React.js", category: "development", icon: brand("#61DAFB", SiReact), description: "Component-driven user interfaces" },
  { name: "Node.js", category: "development", icon: brand("#5FA04E", SiNodedotjs), description: "JavaScript runtime for scalable backends" },
  { name: "Express.js", category: "development", icon: brand("#E5E5E5", SiExpress), description: "Minimal, fast web framework for Node" },
  { name: "Laravel", category: "development", icon: brand("#FF2D20", SiLaravel), description: "Elegant PHP framework for web apps" },
  { name: "UI/UX Improvements", category: "development", icon: line(Palette), description: "Cleaner, more usable interfaces" },

  /* Security & Web Security */
  { name: "Authentication & Authorization", category: "security", icon: line(UserCheck), description: "Verifying who users are and what they can do" },
  { name: "JWT", category: "security", icon: line(KeyRound), description: "Token-based auth" },
  { name: "Role-Based Access Control", category: "security", icon: line(Users), description: "Permissions managed through user roles" },
  { name: "SSL/TLS", category: "security", icon: line(Lock), description: "Encrypted connections over HTTPS" },
  { name: "OTP Verification", category: "security", icon: line(Smartphone), description: "One-time codes for identity checks" },
  { name: "Secure API Design", category: "security", icon: line(ShieldCheck), description: "Validated, protected endpoints" },

  /* Linux & Networking */
  { name: "Linux", category: "linux", icon: brand("#FCC624", SiLinux), description: "Day-to-day work on Linux servers" },
  { name: "Command Line (CLI)", category: "linux", icon: line(SquareTerminal), description: "Fast, scriptable workflows in the shell" },
  { name: "SSH", category: "linux", icon: line(TerminalSquare), description: "Secure remote access to servers" },
  { name: "Log Analysis", category: "linux", icon: line(FileSearch), description: "Tracing issues through server logs" },
  { name: "Nginx", category: "linux", icon: brand("#009639", SiNginx), description: "Reverse proxy and web server setup" },
  { name: "DNS & Subdomain Configuration", category: "linux", icon: line(Globe), description: "Records, domains and subdomain routing" },
  { name: "Networking Basics", category: "linux", icon: line(Network), description: "Ports, protocols and how traffic flows" },
  { name: "VPS", category: "linux", icon: line(Server), description: "Provisioning and running virtual servers" },

  /* APIs & Integrations */
  { name: "REST API Development", category: "apis", icon: line(Webhook), description: "Clean, well-structured HTTP APIs" },
  { name: "API Testing", category: "apis", icon: line(FlaskConical), description: "Verifying endpoints, responses and edge cases" },
  { name: "Third-Party Integrations", category: "apis", icon: line(Puzzle), description: "Connecting external services reliably" },
  { name: "WebSockets", category: "apis", icon: line(ArrowLeftRight), description: "Real-time, two-way communication" },
  { name: "n8n", category: "apis", icon: brand("#EA4B71", SiN8N), description: "Workflow automation between services" },
  { name: "LLM APIs", category: "apis", icon: line(Sparkles), description: "Building features on top of language models" },

  /* Tools & Databases */
  { name: "Git", category: "tools", icon: brand("#F05032", SiGit), description: "Version control and branching workflows" },
  { name: "GitHub", category: "tools", icon: brand("#FFFFFF", SiGithub), description: "Code hosting, reviews and collaboration" },
  { name: "CI/CD", category: "tools", icon: line(Workflow), description: "Automated build, test and deploy pipelines" },
  { name: "MySQL", category: "tools", icon: brand("#4479A1", SiMysql), description: "Relational database design and queries" },
  { name: "MongoDB", category: "tools", icon: brand("#47A248", SiMongodb), description: "Flexible document-based NoSQL storage" },
  { name: "Debugging & Troubleshooting", category: "tools", icon: line(Bug), description: "Finding root causes quickly" },
];

/* ------------------------------------------------------------------ */
/* Soft skills (shown as small pill tags)                              */
/* ------------------------------------------------------------------ */

export const softSkills: string[] = [
  "Problem Solving",
  "Self-Driven Learning",
  "Research",
  "Documentation",
  "Teamwork",
];
