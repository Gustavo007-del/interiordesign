import { Hero } from "@/components/sections/Hero";
import { Journey } from "@/components/sections/Journey";
import { Work } from "@/components/sections/Work";
import { Enquiry } from "@/components/sections/Enquiry";
import { Notes } from "@/components/sections/Notes";

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <Journey />
      <Work gallery />
      <Notes />
      <Enquiry />
    </main>
  );
}
