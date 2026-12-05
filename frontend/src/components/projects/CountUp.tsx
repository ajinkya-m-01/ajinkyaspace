import { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { EASE } from "@/lib/motion";

interface CountUpProps {
  value: number;
  duration?: number;
}

/** Number that counts up once when scrolled into view. */
const CountUp = ({ value, duration = 1.4 }: CountUpProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const text = useTransform(count, (v) => Math.round(v).toString());

  useEffect(() => {
    if (!inView) return;
    if (reduceMotion) {
      count.set(value);
      return;
    }
    const controls = animate(count, value, { duration, ease: EASE });
    return () => controls.stop();
  }, [inView, value, duration, reduceMotion, count]);

  return (
    <motion.span ref={ref} className="tabular-nums text-foreground">
      {text}
    </motion.span>
  );
};

export default CountUp;
