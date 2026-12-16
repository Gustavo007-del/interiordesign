"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useExperience, type SceneName } from "@/lib/store/experience";
import { materials, services, steps } from "@/lib/content";
import { RoomControls } from "../ui/RoomControls";
import { Arrow } from "../ui/Nav";

const tour = [
  [
    "Arrival",
    "The reception desk comes into view as the doors open. A band of light traces the stone counter and marks where to check in.",
  ],
  [
    "Conversation",
    "The centre of the floor belongs to the meeting table. Timber fins let light through and screen the desks beyond.",
  ],
  [
    "Focus",
    "Beyond the meeting room, daylight reaches both rows of desks. The main path runs behind them, clear of the screens.",
  ],
];
const philosophy =
  "Follow the route of a visitor, then walk it again as someone who works here. Where those two paths meet, the design begins.";
const bands: SceneName[] = ["hero", "lab", "office", "maquette"];
function Capabilities() {
  const [open, setOpen] = useState(1);
  return (
    <section className="capabilities" aria-labelledby="capabilities-title">
      <div>
        <p className="eyebrow">Commercial interiors</p>
        <h2 id="capabilities-title">What we design</h2>
        <Link className="text-link" href="/services">
          All services <Arrow turn={-45} />
        </Link>
      </div>
      <div>
        {services.map(([name, body], i) => (
          <div className="capability" key={name}>
            <h3>
              <button
                aria-expanded={i === open}
                aria-controls={"scope-" + i}
                onClick={() => setOpen(i === open ? -1 : i)}
              >
                {name}
                <span aria-hidden="true">{i === open ? "−" : "+"}</span>
              </button>
            </h3>
            <p id={"scope-" + i} hidden={i !== open} className="fade-in">
              {body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
export function Journey() {
  const root = useRef<HTMLDivElement>(null);
  const selected = useExperience((s) => s.sample);
  const live = useExperience((s) => s.loaded);
  const phase = useExperience((s) => s.phase);
  const [point, setPoint] = useState(0);
  const [step, setStep] = useState(0);
  const poster = phase === "poster";
  const turn = useExperience((s) => s.turn);
  const choose = (sample: number) => useExperience.setState({ sample, turn: 0 });
  const rotate = (delta: number) => useExperience.setState((s) => ({ turn: s.turn + delta }));
  useEffect(() => {
    if (poster) return;
    const media = gsap.matchMedia();
    const layout = new ResizeObserver(() => ScrollTrigger.refresh());
    layout.observe(root.current!);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (!root.current) return;
      const panels = Array.from(root.current.querySelectorAll<HTMLElement>(".track"));
      const copy = root.current.querySelectorAll(".philosophy span");
      const update = () => {
        const middle = innerHeight / 2;
        for (const [index, panel] of panels.entries()) {
          const rect = panel.getBoundingClientRect();
          if (rect.top > middle || rect.bottom <= middle) continue;
          const chapter = gsap.utils.clamp(0, 1, (middle - rect.top) / rect.height);
          useExperience.setState({ live: true, scene: bands[index], chapter });
          if (index === 2) setPoint(Math.min(2, Math.floor(chapter * 3)));
          if (index === 3) setStep(Math.min(3, Math.floor(chapter * 4)));
          return;
        }
        useExperience.setState({ live: false });
      };
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: update,
        onRefresh: update,
        onLeave: update,
        onLeaveBack: update,
      });
      update();
      gsap.fromTo(
        copy,
        { opacity: 0.32 },
        {
          opacity: 1,
          stagger: 0.12,
          ease: "none",
          scrollTrigger: { trigger: panels[0], start: "top 60%", end: "bottom 85%", scrub: 0.45 },
        },
      );
      gsap.to(".slides", {
        yPercent: 22,
        ease: "none",
        scrollTrigger: { trigger: ".opening", start: "top top", end: "bottom top", scrub: true },
      });
      const figures = root.current.querySelectorAll<HTMLElement>(".schedule dd span");
      figures.forEach((el) =>
        gsap.from(el, {
          textContent: 0,
          snap: { textContent: 1 },
          duration: 1.35,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 95%", once: true },
        }),
      );
    });
    return () => {
      layout.disconnect();
      media.revert();
      useExperience.setState({ live: false });
    };
  }, [poster]);
  const fallback = (key: string) => (phase !== "ready" || live !== key ? " still" : "");
  return (
    <div className={"journey" + (poster ? " static-story" : "")} ref={root}>
      <section className="track thought" id="philosophy">
        <div className={"pin" + fallback("hero")}>
          <div className="story-text">
            <p className="eyebrow">Our philosophy</p>
            <h2 className="philosophy">
              {philosophy.split(" ").map((w, i) => (
                <span key={i}>{w} </span>
              ))}
            </h2>
            <Link href="/about" className="text-link">
              Meet the studio <Arrow turn={-45} />
            </Link>
          </div>
          <div className="room-controls">
            <RoomControls />
          </div>
        </div>
      </section>
      <Capabilities />
      <section className="track lab" id="materials">
        <div className={"pin" + fallback("lab")}>
          <div className="story-text">
            <p className="eyebrow">Material library</p>
            <h2 aria-live="polite">{materials[selected][0]}</h2>
            <p>{materials[selected][1]}</p>
            <div className="samples">
              {materials.map(([name], i) => (
                <button
                  key={name}
                  aria-pressed={selected === i}
                  onClick={() => choose(i)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") choose(i);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <a
              className="source"
              href={"https://polyhaven.com/a/" + materials[selected][2]}
              target="_blank"
              rel="noreferrer"
            >
              Base texture · Poly Haven ↗
            </a>
          </div>
          <div
            className="inspect"
            data-cursor="Drag"
            role="slider"
            aria-label="Rotate sample"
            aria-hidden={!!fallback("lab")}
            tabIndex={fallback("lab") ? -1 : 0}
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(((((turn * 180) / Math.PI) % 360) + 360) % 360)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                rotate(e.key === "ArrowLeft" ? -0.35 : 0.35);
              }
            }}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) rotate(e.movementX * 0.017);
            }}
          >
            <div
              className="sample-still"
              style={{ backgroundImage: "url(/projects/" + materials[selected][2] + ".webp)" }}
            />
            <p>↔ &nbsp; Drag to rotate</p>
          </div>
        </div>
      </section>
      <section className="track tour" id="walkthrough">
        <div
          className={"pin" + fallback("office")}
          style={
            {
              "--still": "url(/projects/" + ["arrival", "board", "work"][point] + ".webp)",
            } as React.CSSProperties
          }
        >
          <div className="story-text">
            <p className="eyebrow">A walk through the office</p>
            <div key={point} className="fade-in">
              <h2>{tour[point][0]}</h2>
              <p>{tour[point][1]}</p>
            </div>
            <div className="choices">
              {tour.map(([name], i) => (
                <button
                  key={name}
                  aria-pressed={point === i}
                  onClick={() => jump("walkthrough", i, 3, setPoint)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="track process" id="process">
        <div className={"pin" + fallback("maquette")}>
          <div className="story-text">
            <p className="eyebrow">Our process</p>
            <div className="choices">
              {steps.map(([name], i) => (
                <button
                  key={name}
                  aria-label={name}
                  aria-pressed={step === i}
                  onClick={() => jump("process", i, 4, setStep)}
                >
                  0{i + 1}
                </button>
              ))}
            </div>
            <div className="fade-in" key={step}>
              <h2>{steps[step][0]}</h2>
              <p>{steps[step][1]}</p>
            </div>
            <Link href="/services" className="text-link">
              Our services <Arrow turn={-45} />
            </Link>
          </div>
        </div>
      </section>
      <section className="schedule" aria-label="Office concept in numbers">
        <div>
          <p className="eyebrow">The office concept</p>
          <h2>One floor, three spaces.</h2>
        </div>
        <dl>
          <div>
            <dt>Floor area</dt>
            <dd>
              <span>139</span> m²
            </dd>
          </div>
          <div>
            <dt>Meeting seats</dt>
            <dd>
              <span>8</span>
            </dd>
          </div>
          <div>
            <dt>Workstations</dt>
            <dd>
              <span>6</span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
function jump(id: string, index: number, count: number, select: (i: number) => void) {
  const panel = document.getElementById(id)!;
  select(index);
  if (!panel.closest(".static-story") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const offset = gsap.utils.clamp(
      0,
      panel.offsetHeight - innerHeight,
      ((index + 0.5) * panel.offsetHeight) / count - innerHeight / 2,
    );
    window.scrollTo({ top: scrollY + panel.getBoundingClientRect().top + offset, behavior: "instant" });
  }
}
