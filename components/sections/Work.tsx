"use client";

import { useEffect, useRef, ViewTransition } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { projects } from "@/lib/content";
import { Arrow } from "../ui/Nav";

export function Work({ gallery = false }: { gallery?: boolean }) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!gallery) return;
    const media = gsap.matchMedia();
    media.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const strip = rail.current!;
      const movement = gsap.to(strip, {
        x: () => -(strip.scrollWidth - strip.clientWidth),
        ease: "none",
        scrollTrigger: {
          trigger: "#work",
          start: "top top",
          end: () => "+=" + strip.scrollWidth * 0.64,
          scrub: 0.5,
          pin: true,
          invalidateOnRefresh: true,
        },
      });
      const reveal = (e: FocusEvent) => {
        const card = e.target as HTMLElement;
        const pin = movement.scrollTrigger;
        if (!pin || !card.matches(":focus-visible")) return;
        const offset = card.offsetLeft - strip.offsetLeft;
        const progress = Math.min(1, offset / (strip.scrollWidth - strip.clientWidth));
        window.scrollTo(0, pin.start + (pin.end - pin.start) * progress);
      };
      strip.addEventListener("focusin", reveal);
      return () => strip.removeEventListener("focusin", reveal);
    });
    return () => media.revert();
  }, [gallery]);
  return (
    <section className={gallery ? "gallery" : "catalogue"} id="work">
      <div className="work-heading">
        <div>
          <p className="eyebrow">Concept portfolio</p>
          {gallery ? <h2>Selected projects</h2> : <h1>Projects</h1>}
        </div>
        {gallery && (
          <Link className="text-link" href="/projects">
            View all <Arrow />
          </Link>
        )}
      </div>
      <div className="rail" ref={rail}>
        {projects.map((item) => (
          <Link
            href={"/projects/" + item.slug}
            key={item.slug}
            className="project"
            data-cursor="View"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty(
                "--tilt",
                ((e.clientX - r.left) / r.width - 0.5) * 6 + "deg",
              );
            }}
          >
            <div className="photo">
              <ViewTransition name={"project-" + item.slug} share="morph" default="none">
                <img src={"/projects/" + item.slug + ".webp"} alt={item.alt} loading="lazy" />
              </ViewTransition>
            </div>
            <h3>
              {item.name}
              <Arrow turn={-45} />
            </h3>
            <p>
              {item.scope} · {item.city}, {item.year}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
