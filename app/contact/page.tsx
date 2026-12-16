import { Enquiry } from "@/components/sections/Enquiry";
export const metadata = { title: "Contact — Maison Aurelle" };
export default function Contact() {
  return (
    <main id="main">
      <h1 className="sr-only">Contact Maison Aurelle</h1>
      <Enquiry />
    </main>
  );
}
