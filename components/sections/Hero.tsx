"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { Arrow } from "../ui/Nav";

const slides = [
  ["arrival", "Stone reception desk in a walnut lobby", "Reception"],
  ["board", "A long meeting table beneath a brass light", "Boardroom"],
  ["work", "A sunlit open office with indoor trees", "Work floor"],
];

export function Hero() {
  const [index, select] = useState(0);
  const lobby = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const hero = lobby.current!;
      const layer = hero.querySelector(".slides")!;
      const pan = gsap.quickTo(layer, "xPercent", { duration: 1.35, ease: "power3.out" });
      const tilt = gsap.quickTo(layer, "y", { duration: 1.35, ease: "power3.out" });
      const move = (event: PointerEvent) => {
        pan((0.5 - event.clientX / innerWidth) * 1.8);
        tilt((0.5 - event.clientY / innerHeight) * 12);
      };
      const reset = () => { pan(0); tilt(0); };
      hero.addEventListener("pointermove", move);
      hero.addEventListener("pointerleave", reset);
      return () => {
        hero.removeEventListener("pointermove", move);
        hero.removeEventListener("pointerleave", reset);
      };
    });
    return () => media.revert();
  }, []);
  const change = (direction: number) => select((i) => (i + direction + slides.length) % slides.length);
  return (
    <section ref={lobby} className="opening" aria-label="Commercial interiors">
      <div className="slides">
        {slides.map(([src, alt], i) => (
          <img
            key={src}
            src={"/projects/" + src + ".webp"}
            alt={alt}
            fetchPriority={i === 0 ? "high" : "low"}
            aria-hidden={i !== index}
            className={i === index ? "current" : ""}
          />
        ))}
      </div>
      <div className="opening-copy">
        <p className="eyebrow">Commercial interior design</p>
        <h1>
          <span>Spaces that shape</span>
          <span>
            how we <em>work.</em>
          </span>
        </h1>
        <p className="intro">We design offices and commercial spaces around the people who use them.</p>
        <Link className="pill fill" href="#work" data-cursor="View">
          Explore projects <Arrow turn={-45} />
        </Link>
      </div>
      <div className="hero-bottom">
        <a href="#philosophy" className="scroll-link">
          <Arrow turn={90} />
          Scroll to explore
        </a>
        <div className="slide-controls">
          <span aria-live="polite">
            <span className="sr-only">{slides[index][2]}</span>0{index + 1}
          </span>
          <span className="meter">
            <i style={{ transform: "translateX(" + index * 100 + "%)" }} />
          </span>
          <span>03</span>
          <button
            className="round"
            aria-label="Previous interior"
            data-cursor="Prev"
            onClick={() => change(-1)}
          >
            <Arrow turn={180} />
          </button>
          <button
            className="round"
            aria-label="Next interior"
            data-cursor="Next"
            onClick={() => change(1)}
          >
            <Arrow />
          </button>
        </div>
      </div>
    </section>
  );
}
