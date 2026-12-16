"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function Arrow({ turn = 0 }: { turn?: number }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ transform: "rotate(" + turn + "deg)" }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
    >
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  );
}
export function Brand() {
  return (
    <Link href="/" className="wordmark" aria-label="Maison Aurelle home">
      <svg
        width="54"
        height="48"
        viewBox="0 0 60 48"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path d="M1 44h12M7 44V4l22 38L51 4v40m-6 0h14M12 44 32 6l21 38M20 29h24" strokeWidth="1.45" />
        <path d="M7 4h4l20 35M51 4h-3v40" strokeWidth="1.2" />
      </svg>
      <span>Maison Aurelle</span>
    </Link>
  );
}
export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [path]);
  return (
    <header
      className={"mast " + (path === "/" ? "overlay " : "") + (open ? "expanded" : "")}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setOpen(false);
      }}
    >
      <Brand />
      <nav id="navigation" aria-label="Main">
        {Object.entries({
          "/": "Home",
          "/projects": "Projects",
          "/services": "Services",
          "/about": "Studio",
          "/journal": "Journal",
        }).map(([url, label]) => (
          <Link
            key={url}
            href={url}
            aria-current={(url === "/" ? path === "/" : path.startsWith(url)) ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Link href="/contact" className="pill line" data-cursor="Enquire">
        Start a project <Arrow turn={-45} />
      </Link>
      <button
        className="menu"
        aria-controls="navigation"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen(!open)}
      >
        <i />
        <i />
      </button>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <Brand />
      <Link href="/projects">Projects</Link>
      <Link href="/services">Services</Link>
      <Link href="/about">Studio</Link>
      <Link href="/journal">Journal</Link>
      <Link href="/contact">Contact</Link>
      <a href="#top" aria-label="Back to top" className="round">
        <Arrow turn={-90} />
      </a>
    </footer>
  );
}
