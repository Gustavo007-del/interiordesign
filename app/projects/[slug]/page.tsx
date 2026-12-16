import { projects } from "@/lib/content";
import { ViewTransition } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/ui/Nav";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: projects.find((p) => p.slug === slug)?.name + " — Maison Aurelle" };
}
export default async function Project({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  return (
    <main id="main" className="feature">
      <ViewTransition name={"project-" + slug} share="morph" default="none">
        <img src={"/projects/" + slug + ".webp"} alt={project.alt} />
      </ViewTransition>
      <article>
        <Link href="/projects" className="text-link">
          <Arrow turn={180} /> All projects
        </Link>
        <p className="eyebrow">
          Concept · {project.city} · {project.year}
        </p>
        <h1>{project.name}</h1>
        <p>{project.scope}</p>
        <p>{project.story}</p>
        <Link className="pill fill" href={"/projects/" + next.slug}>
          Next project <Arrow />
        </Link>
      </article>
    </main>
  );
}
