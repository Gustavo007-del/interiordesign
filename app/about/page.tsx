import Link from "next/link";
import { Arrow } from "@/components/ui/Nav";
export const metadata = { title: "Studio — Maison Aurelle" };
export default function Studio() {
  return (
    <main id="main" className="feature">
      <img src="/projects/study.webp" alt="A quiet workspace with a wall of shelving" />
      <article>
        <p className="eyebrow">The studio</p>
        <h1>Maison Aurelle</h1>
        <p>
          We design offices and shared spaces in commercial buildings. Our first drawing is often a map
          of an ordinary working day.
        </p>
        <p>
          We trace the walk from the lift to the first meeting, the quick conversation by the café and
          the search for a quiet desk. These routines tell us where a partition belongs and where an open
          view matters more.
        </p>
        <p>
          We carry those decisions through to samples, site reviews and the final walk with your team.
        </p>
        <Link className="pill fill" href="/services">
          Explore services <Arrow />
        </Link>
      </article>
    </main>
  );
}
