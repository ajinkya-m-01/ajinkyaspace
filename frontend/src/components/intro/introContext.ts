import { createContext, useContext } from "react";

/** True once the page may play its entrance (intro wipe started, skipped, or never shown). */
export const IntroRevealContext = createContext(true);
export const useIntroRevealed = () => useContext(IntroRevealContext);
