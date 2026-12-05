// Single source of truth for the social links shown in the floating social menu.
export type SocialKey = "linkedin" | "whatsapp" | "github";

export interface SocialLink {
  key: SocialKey;
  /** Platform name, used in aria labels. */
  label: string;
  /** Short call to action shown next to the icon. */
  cta: string;
  href: string;
}

export const socialLinks: SocialLink[] = [
  {
    key: "linkedin",
    label: "LinkedIn",
    cta: "Connect on LinkedIn",
    href: "https://www.linkedin.com/in/ajinkya-mhetre01",
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    cta: "Chat on WhatsApp",
    href: "https://wa.me/919665248981?text=Hello,",
  },
  {
    key: "github",
    label: "GitHub",
    cta: "View my GitHub",
    href: "https://github.com/ajinkya-m-01",
  },
];
