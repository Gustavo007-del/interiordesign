import { services } from "@/lib/content";
import Link from "next/link";
import { Arrow } from "@/components/ui/Nav";
export const metadata = { title: "Services — Maison Aurelle" };
export default function Services() {
  return (
    <main id="main" className="editorial">
      <p className="eyebrow">Commercial interiors</p>
      <h1>Our services</h1>
      {services.map(([name, text], i) => (
        <article key={name}>
          <img src={"/projects/" + ["canopy", "study", "atrium", "council"][i] + ".webp"} alt="" />
          <h2>{name}</h2>
          <p>{text}</p>
        </article>
      ))}
      <Link href="/contact" className="pill fill">
        Discuss a project <Arrow turn={-45} />
      </Link>
    </main>
  );
}
