import { notes } from "@/lib/content";
import Link from "next/link";
export const metadata = { title: "Journal — Maison Aurelle" };
export default function Journal() {
  return (
    <main id="main" className="editorial">
      <p className="eyebrow">Studio notes</p>
      <h1>Journal</h1>
      {notes.map(([title, text, slug]) => (
        <article key={slug}>
          <img src={"/projects/" + slug + ".webp"} alt="" />
          <h2>{title}</h2>
          <div>
            <p>{text}</p>
            <Link className="text-link" href={"/projects/" + slug}>
              Related project ↗
            </Link>
          </div>
        </article>
      ))}
    </main>
  );
}
