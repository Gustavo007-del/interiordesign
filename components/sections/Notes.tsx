"use client";
import { useState } from "react";
import { notes } from "@/lib/content";
import { Arrow } from "@/components/ui/Nav";
import Link from "next/link";

export function Notes() {
  const [index, set] = useState(0);
  const [title, body, slug] = notes[index];
  return (
    <section className="notes">
      <img key={slug} className="fade-in" loading="lazy" src={"/projects/" + slug + ".webp"} alt="" />
      <div>
        <p className="eyebrow">Studio journal</p>
        <article className="fade-in" key={index}>
          <h2>{title}</h2>
          <p>{body}</p>
        </article>
        <div className="note-controls">
          <Link className="text-link" href="/journal">
            Read the journal <Arrow turn={-45} />
          </Link>
          <button
            className="round"
            aria-label="Next journal entry"
            onClick={() => set((index + 1) % notes.length)}
          >
            <Arrow />
          </button>
        </div>
      </div>
    </section>
  );
}
