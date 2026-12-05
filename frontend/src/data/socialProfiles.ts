// Social profile data - Update this file to change profile information
// This keeps profile data separate from UI components

export interface SocialProfile {
  name: string;
  username: string;
  bio: string;
  avatar: string;
  /** Optional wide header image (shown ~4:1). Platforms without one fall back to a gradient. */
  banner?: string;
  /** Shown under the name; falls back to `username` when omitted. */
  headline?: string;
  pronouns?: string;
  verified?: boolean;
  location?: string;
  followers?: string;
  connections?: string;
  /** Overrides the link the card's button points to. */
  profileUrl?: string;
  extraInfo?: string;
}

export type SocialPlatform = "linkedin" | "github" | "whatsapp" | "twitter" | "instagram";

// Profile data keyed by the username/identifier in the URL
export const socialProfiles: Record<string, Partial<Record<SocialPlatform, SocialProfile>>> = {
  // LinkedIn profiles (keyed by linkedin username)
  "ajinkya-mhetre01": {
    linkedin: {
      name: "Ajinkya Mhetre",
      username: "linkedin.com/in/ajinkya-mhetre01",
      headline: "Full Stack Developer",
      pronouns: "He/Him",
      verified: true,
      bio: "",
      avatar: "/images/linkedin-photo.png",
      banner: "/images/linkedin-banner.jpeg",
      location: "Pune, India",
      followers: "2,277 followers",
      connections: "500+ connections",
      profileUrl: "https://www.linkedin.com/in/ajinkya-mhetre01/",
    },
  },
  
  // GitHub profiles (keyed by github username) - fetched dynamically via API
  "ajinkya-m-01": {
    github: undefined, // Will be fetched from GitHub API
  },
  
  // WhatsApp profiles (keyed by phone number)
  "919665248981": {
    whatsapp: {
      name: "Ajinkya Mhetre",
      username: "+91 9665248981",
      bio: "Send a message to start a conversation",
      avatar: "",
      location: "Pune, India",
    },
  },
};

// Function to get profile by URL identifier and platform
export const getStoredProfile = (
  identifier: string,
  platform: SocialPlatform
): SocialProfile | undefined => {
  const profileSet = socialProfiles[identifier];
  if (profileSet) {
    return profileSet[platform];
  }
  return undefined;
};
