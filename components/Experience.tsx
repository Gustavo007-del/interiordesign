"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { useMotion } from "@/hooks/useMotion";
import { useSmoothScroll } from "@/lib/lenis/useSmoothScroll";
import { useExperience } from "@/lib/store/experience";
import { Cursor } from "./ui/Cursor";
import { Preloader } from "./ui/Preloader";
import { usePathname } from "next/navigation";

const Stage = dynamic(() => import("./canvas/Stage"), { ssr: false });

class CanvasBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useExperience.setState({ phase: "poster" });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Experience() {
  const motion = useMotion();
  const path = usePathname();
  const [visitedHome, setVisitedHome] = useState(path === "/");
  useEffect(() => {
    if (path === "/") setVisitedHome(true);
  }, [path]);
  const [supported, setSupported] = useState(false);
  const phase = useExperience((s) => s.phase);
  useSmoothScroll(motion === true);
  useEffect(() => {
    if (motion === null || !visitedHome) return;
    const probe = document.createElement("canvas");
    const context = motion && probe.getContext("webgl2");
    if (context) context.getExtension("WEBGL_lose_context")?.loseContext();
    setSupported(!!context);
    useExperience.setState({ phase: context ? "loading" : "poster", progress: 0 });
  }, [motion, visitedHome]);

  return (
    <>
      <div aria-hidden="true" className="backdrop fixed inset-0" data-phase={phase}>
        {motion && supported && phase !== "poster" && (
          <CanvasBoundary>
            <Stage />
          </CanvasBoundary>
        )}
      </div>
      {path === "/" && motion !== false && <Preloader />}
      {motion && <Cursor />}
    </>
  );
}
