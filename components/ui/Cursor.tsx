import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useExperience } from "@/lib/store/experience";

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useExperience((s) => s.cursorLabel);
  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const root = document.documentElement;
    let x = 0,
      y = 0,
      rx = 0,
      ry = 0,
      visible = false;
    let magnet: HTMLElement | null = null;
    function target(element: Element | null) {
      const button = element?.closest<HTMLElement>("[data-cursor],button,a");
      const label = button?.dataset.cursor || "";
      if (useExperience.getState().cursorLabel !== label) useExperience.setState({ cursorLabel: label });
      const current = button?.matches(".mast nav a,.pill,.round") ? button : null;
      if (magnet !== current) {
        if (magnet) gsap.to(magnet, { x: 0, y: 0, duration: 0.45, overwrite: "auto" });
        magnet = current;
      }
      if (!magnet) return;
      const r = magnet.getBoundingClientRect();
      gsap.to(magnet, {
        x: (x - r.left - r.width / 2) * 0.085,
        y: (y - r.top - r.height / 2) * 0.14,
        duration: 0.4,
        overwrite: "auto",
      });
    }
    function scroll() {
      if (visible) target(document.elementFromPoint(x, y));
    }
    function hide() {
      root.classList.remove("custom-pointer");
      visible = false;
      target(null);
      useExperience.setState({ pointer: { x: 0, y: 0 }, cursorLabel: "" });
    }
    function move(event: PointerEvent) {
      if (!fine.matches || event.pointerType === "touch") return hide();
      x = event.clientX;
      y = event.clientY;
      if (!visible) {
        rx = x;
        ry = y;
        visible = true;
      }
      root.classList.add("custom-pointer");
      target(event.target as Element);
      useExperience.setState({
        pointer: { x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 },
      });
    }
    function tick() {
      if (!visible) return;
      const amount = 1 - Math.pow(0.82, gsap.ticker.deltaRatio(60));
      rx += (x - rx) * amount;
      ry += (y - ry) * amount;
      dot.current!.style.transform = `translate3d(${x}px,${y}px,0)`;
      ring.current!.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    }
    gsap.ticker.add(tick);
    window.addEventListener("pointermove", move);
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    fine.addEventListener("change", hide);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      fine.removeEventListener("change", hide);
      hide();
    };
  }, []);
  return (
    <div aria-hidden="true" className="cursor-layer fixed inset-0 z-40 pointer-events-none">
      <div className="dot" ref={dot} />
      <div className="ring" data-active={!!label} ref={ring}>
        <span>{label}</span>
      </div>
    </div>
  );
}
