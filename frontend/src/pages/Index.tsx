import HelloIntro from "@/components/HelloIntro";
import { IntroRevealContext } from "@/components/intro/introContext";
import { useIntroGate } from "@/hooks/useIntroGate";
import Home from "./Home";

/**
 * Home is always mounted, so its code, fonts and hero image load while the intro plays.
 * The intro is a fixed overlay on top; it never gates rendering.
 */
const Index = () => {
  const { phase, reveal, finish, contentRef } = useIntroGate();

  return (
    <IntroRevealContext.Provider value={phase !== "playing"}>
      <div ref={contentRef}>
        <Home />
      </div>
      {phase !== "done" && <HelloIntro onReveal={reveal} onDone={finish} />}
    </IntroRevealContext.Provider>
  );
};

export default Index;
