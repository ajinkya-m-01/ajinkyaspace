import { useEffect, useState } from "react";

const QUERY = "(hover: hover) and (pointer: fine)";

/** True on devices with a real hovering pointer (mouse/trackpad); false on touch. */
export function useCanHover() {
  const [canHover, setCanHover] = useState(
    () => typeof window !== "undefined" && window.matchMedia(QUERY).matches,
  );

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return canHover;
}
