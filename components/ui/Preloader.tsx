import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useExperience } from "@/lib/store/experience";

export function Preloader() {
  const veil = useRef<HTMLDivElement>(null);
  const phase = useExperience((s) => s.phase);
  const progress = useExperience((s) => s.progress);
  const [done, setDone] = useState(phase === "ready");
  useEffect(() => {
    if (done || phase === "poster" || !veil.current) return;
    const element = veil.current;
    const reveal = () => {
      gsap.to(element, {
        yPercent: -101,
        duration: 0.85,
        ease: "power3.inOut",
        onComplete: () => setDone(true),
      });
    };
    // The lobby artwork can open while the 3D lounge finishes streaming.
    const timer = window.setTimeout(reveal, phase === "loading" ? 900 : 0);
    return () => {
      clearTimeout(timer);
      gsap.killTweensOf(element);
    };
  }, [phase, done]);
  if (done || phase === "poster") return null;
  return (
    <div
      className="curtain fixed inset-0 z-30 grid place-content-center justify-items-center gap-5"
      ref={veil}
    >
      <svg
        viewBox="0 0 100 76"
        width="88"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <path pathLength="1" d="M4 68H24M14 68V8L48 63L80 8V68M68 68H94M28 68L55 17L83 68M39 48H72" />
      </svg>
      <span
        role="progressbar"
        aria-label="Loading lounge"
        aria-valuenow={progress}
        className="text-xs tracking-widest tabular-nums"
      >
        {progress}%
      </span>
    </div>
  );
}
