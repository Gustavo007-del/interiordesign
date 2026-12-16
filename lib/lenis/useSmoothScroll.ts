import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useExperience } from "@/lib/store/experience";

export function useSmoothScroll(active: boolean) {
  const instance = useRef<Lenis | null>(null);
  const path = usePathname();
  const phase = useExperience(s => s.phase);

  useEffect(() => {
    if (!active) return;
    const lenis = new Lenis({ lerp: 0.09, autoRaf: false, anchors:true });
    instance.current = lenis;
    const sync = () => {
      useExperience.setState({ scroll: lenis.limit > 0 ? lenis.progress : 0, velocity: lenis.velocity });
      ScrollTrigger.update();
    };
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", sync);
    gsap.ticker.add(tick, false, true);
    return () => {
      gsap.ticker.remove(tick);
      lenis.off("scroll", sync);
      lenis.destroy();
      instance.current = null;
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const refresh = () => {
      instance.current?.resize();
      ScrollTrigger.refresh();
    };
    refresh();
    window.addEventListener("resize", refresh);
    return () => window.removeEventListener("resize", refresh);
  }, [path, phase, active]);
}
